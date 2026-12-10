import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createFakeTelemetry, renderDriver } from '@/test/renderDriver';
import { DriverError } from '../errors';
import * as speedAlert from '../lib/speedAlert';
import { createMockDriverService } from '../services/mockDriverService';

const ITEMS = [
  'Exterior condition of the vehicle',
  'Tires and pressure',
  'Oil and coolant levels',
  'Lights and signals',
  'Brakes and steering',
  'Trailer / cargo condition',
  'Valid documentation',
];

const groupOf = (name: string) => screen.getByRole('group', { name });
const chip = () => screen.getByRole('status', { name: 'Unit status' });
const startButton = () => screen.getByRole('button', { name: 'START TRIP' });
const mainOrderButton = () => screen.getByRole('button', { name: 'OPEN SERVICE ORDER' });
const operationalState = () => screen.getByRole('status', { name: 'Operational state' });

type User = ReturnType<typeof userEvent.setup>;

async function load(options: Parameters<typeof renderDriver>[0] = {}) {
  const user = userEvent.setup();
  renderDriver(options);
  await screen.findByRole('heading', { level: 2, name: 'Unit data' });
  return user;
}

async function answer(user: User, item: string, result: 'Conforming' | 'Observation') {
  await user.click(within(groupOf(item)).getByRole('radio', { name: result }));
}

async function completeInspection(user: User) {
  for (const item of ITEMS) await answer(user, item, 'Conforming');
  await user.click(screen.getByRole('button', { name: 'Complete inspection' }));
  await screen.findByText(/Inspection completed on/);
}

/** Fills the Service Order form that is open in the dialog and sends it. */
async function reportProblem(user: User, description = 'Engine noise') {
  const dialog = screen.getByRole('dialog', { name: 'Open Service Order' });
  await user.selectOptions(within(dialog).getByLabelText('Affected unit'), 'Tractor unit');
  await user.selectOptions(within(dialog).getByLabelText('Problem type'), 'Mechanical failure');
  await user.type(within(dialog).getByLabelText('Description of the problem'), description);
  await user.click(within(dialog).getByRole('button', { name: 'Open Service Order' }));
  return dialog;
}

describe('Driver module: unit and header', () => {
  it('shows the state, the driver and the data of the unit', async () => {
    await load();

    expect(operationalState()).toHaveTextContent('Off Route');
    expect(within(screen.getAllByRole('banner')[0]).getByText('Driver Urea')).toBeInTheDocument();
    expect(screen.getByText('Volvo FH-540')).toBeInTheDocument();
    expect(screen.getByText('WMA-8422')).toBeInTheDocument();
    expect(screen.getByText('CQA-1021')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Driver Cab' })).toBeInTheDocument();
  });

  it('starts blocked: pending inspection, banner and the reason under the button', async () => {
    await load();

    expect(chip()).toHaveTextContent('BLOCKED');
    expect(screen.getByText('UNIT BLOCKED')).toBeInTheDocument();
    expect(startButton()).toBeDisabled();
    const reasons = screen.getByRole('list', { name: 'Reasons why you cannot start' });
    expect(within(reasons).getAllByRole('listitem')).toHaveLength(1);
    expect(within(reasons).getByText('Complete the inspection before leaving')).toBeInTheDocument();
    expect(mainOrderButton()).toBeEnabled();
  });

  it('shows the loading state, then an error with a retry when the trip cannot load', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    vi.spyOn(service, 'getTrip').mockRejectedValueOnce(new DriverError('network'));
    const user = userEvent.setup();
    renderDriver({ service });

    expect(screen.getByRole('status')).toHaveTextContent('Loading your trip');
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not load your trip data.');

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Unit data' })).toBeInTheDocument();
  });
});

describe('Driver module: dispatch sheet and map', () => {
  it('shows the dispatch sheet with its signature', async () => {
    await load();
    const sheet = screen.getByRole('region', { name: 'Dispatch sheet' });

    expect(within(sheet).getByText('HD-2026-04921')).toBeInTheDocument();
    expect(within(sheet).getByText('Planta White Martins, Campinas')).toBeInTheDocument();
    expect(within(sheet).getByText(/Complejo Hospitalario Metropolitano/)).toBeInTheDocument();
    expect(within(sheet).getByText(/Oxígeno líquido/)).toBeInTheDocument();
    expect(within(sheet).getByText('Issue date and time')).toBeInTheDocument();
    expect(within(sheet).getByText('Digitally signed by Patricia Almeida')).toBeInTheDocument();
    expect(within(sheet).getByText('Verification code WM-7F3A21')).toBeInTheDocument();
  });

  it('shows the destination of the administrator and the vehicle on the map', async () => {
    await load();
    const map = screen.getByRole('group', { name: 'Map of the assigned route' });

    expect(within(map).getByText('Av. das Nações 4500, São Paulo')).toBeInTheDocument();
    expect(
      within(map).getByRole('img', { name: 'Destination: Complejo Hospitalario Metropolitano' }),
    ).toBeInTheDocument();
    expect(within(map).getByRole('img', { name: 'Current position of the vehicle' })).toBeVisible();
  });
});

describe('Driver module: check-in inspection', () => {
  it('lists the seven items, each conforming or with an observation, and the free notes', async () => {
    await load();

    for (const item of ITEMS) {
      const group = groupOf(item);
      expect(within(group).getByRole('radio', { name: 'Conforming' })).not.toBeChecked();
      expect(within(group).getByRole('radio', { name: 'Observation' })).not.toBeChecked();
    }
    expect(screen.getByLabelText('Additional observations')).toBeInTheDocument();
  });

  it('asks for an answer on every unanswered item and saves nothing', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const submit = vi.spyOn(service, 'submitInspection');
    const user = await load({ service });

    await answer(user, 'Tires and pressure', 'Conforming');
    await user.click(screen.getByRole('button', { name: 'Complete inspection' }));

    expect(await screen.findAllByText('Choose Conforming or Observation.')).toHaveLength(6);
    expect(submit).not.toHaveBeenCalled();
    expect(chip()).toHaveTextContent('BLOCKED');
  });

  it('completes with everything conforming: the unit is cleared and the trip can start', async () => {
    const user = await load();
    await completeInspection(user);

    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Complete inspection' })).not.toBeInTheDocument();
    expect(chip()).toHaveTextContent('CLEARED TO DEPART');
    expect(screen.queryByText('UNIT BLOCKED')).not.toBeInTheDocument();
    expect(startButton()).toBeEnabled();
    expect(screen.queryByRole('list', { name: 'Reasons why you cannot start' })).toBeNull();
  });

  it('shows the error and keeps the form when saving fails', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    vi.spyOn(service, 'submitInspection').mockRejectedValue(new DriverError('network'));
    const user = await load({ service });

    for (const item of ITEMS) await answer(user, item, 'Conforming');
    await user.click(screen.getByRole('button', { name: 'Complete inspection' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('We could not connect.');
    expect(screen.getByRole('button', { name: 'Complete inspection' })).toBeEnabled();
  });

  it('with an observation, the order button waits for the description', async () => {
    const user = await load();
    await answer(user, 'Tires and pressure', 'Observation');

    expect(screen.queryByRole('button', { name: 'Complete inspection' })).not.toBeInTheDocument();
    const open = screen.getByRole('button', { name: 'Open Service Order' });
    expect(open).toBeDisabled();
    expect(screen.getByText(/Describe the problem in the additional observations/)).toBeVisible();

    await user.type(screen.getByLabelText('Additional observations'), 'Front tire is flat');
    expect(open).toBeEnabled();
  });

  it('opens the Service Order with what the inspection found and blocks the unit', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const user = await load({ service });

    await answer(user, 'Tires and pressure', 'Observation');
    await user.type(screen.getByLabelText('Additional observations'), 'Front tire is flat');
    await user.click(screen.getByRole('button', { name: 'Open Service Order' }));

    const dialog = screen.getByRole('dialog', { name: 'Open Service Order' });
    expect(within(dialog).getByLabelText('Affected unit')).toHaveValue('both');
    expect(within(dialog).getByLabelText('Problem type')).toHaveValue('mechanical');
    expect(within(dialog).getByLabelText('Description of the problem')).toHaveValue(
      'Front tire is flat',
    );
    expect(within(dialog).getByText('Reported by: Driver Urea')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Open Service Order' }));
    expect(await within(dialog).findByRole('status')).toHaveTextContent(/Order OS-4922 opened/);
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip()).toHaveTextContent('BLOCKED');
    expect((await service.getTrip('white-martins', 'driver-user')).serviceOrders).toHaveLength(1);
  });
});

describe('Driver module: Service Order', () => {
  it('is always available, also with the unit cleared, and validates its fields', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const open = vi.spyOn(service, 'openServiceOrder');
    const user = await load({ service });
    await completeInspection(user);

    await user.click(mainOrderButton());
    const dialog = screen.getByRole('dialog', { name: 'Open Service Order' });
    await user.click(within(dialog).getByRole('button', { name: 'Open Service Order' }));

    expect(await within(dialog).findByText('Select the affected unit.')).toBeInTheDocument();
    expect(within(dialog).getByText('Select the problem type.')).toBeInTheDocument();
    expect(within(dialog).getByText('Describe the problem.')).toBeInTheDocument();
    expect(open).not.toHaveBeenCalled();
  });

  it('blocks a cleared unit and disables the start with the reason', async () => {
    const user = await load();
    await completeInspection(user);
    expect(startButton()).toBeEnabled();

    await user.click(mainOrderButton());
    const dialog = await reportProblem(user, 'Valve leaking');
    await user.click(await within(dialog).findByRole('button', { name: 'Close' }));

    expect(chip()).toHaveTextContent('BLOCKED');
    expect(screen.getByText('UNIT BLOCKED')).toBeInTheDocument();
    expect(startButton()).toBeDisabled();
    const reasons = screen.getByRole('list', { name: 'Reasons why you cannot start' });
    expect(within(reasons).getByText(/There is an open Service Order/)).toBeInTheDocument();
    expect(within(reasons).queryByText(/Complete the inspection/)).not.toBeInTheDocument();
  });

  it('shows both reasons when the inspection is pending and an order is open', async () => {
    const user = await load();
    await user.click(mainOrderButton());
    const dialog = await reportProblem(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Close' }));

    const reasons = screen.getByRole('list', { name: 'Reasons why you cannot start' });
    expect(within(reasons).getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows the error and keeps the form when opening fails', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    vi.spyOn(service, 'openServiceOrder').mockRejectedValue(new DriverError('network'));
    const user = await load({ service });

    await user.click(mainOrderButton());
    const dialog = await reportProblem(user);

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('We could not connect.');
    expect(within(dialog).getByLabelText('Description of the problem')).toHaveValue('Engine noise');
  });

  it('offers the camera and the gallery, and the order is created without a photo', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const open = vi.spyOn(service, 'openServiceOrder');
    const user = await load({ service });

    await user.click(mainOrderButton());
    const dialog = screen.getByRole('dialog', { name: 'Open Service Order' });
    expect(within(dialog).getByRole('button', { name: 'Take photo of the failure' })).toBeEnabled();
    expect(within(dialog).getByRole('button', { name: 'Choose from gallery' })).toBeEnabled();
    expect(within(dialog).getByText('No photo attached')).toBeInTheDocument();

    await reportProblem(user);

    expect(await within(dialog).findByRole('status')).toHaveTextContent(/Order OS-\d+ opened/);
    expect(open.mock.calls[0]![2]).not.toHaveProperty('openingPhoto', expect.any(String));
    const [order] = (await service.getTrip('white-martins', 'driver-user')).serviceOrders;
    expect(order).not.toHaveProperty('openingPhoto');
  });

  it('attaches the photo to the order, with a preview the driver can remove', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const user = await load({ service });
    await user.click(mainOrderButton());
    const dialog = screen.getByRole('dialog', { name: 'Open Service Order' });
    const image = new File([new Uint8Array(4)], 'wrong.png', { type: 'image/png' });

    // A wrong pick is previewed and removed...
    await user.upload(
      within(dialog).getByLabelText('Take photo of the failure', { selector: 'input' }),
      image,
    );
    expect(
      await within(dialog).findByRole('img', { name: 'Preview of the attached photo' }),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Remove photo' }));
    expect(within(dialog).queryByRole('img')).not.toBeInTheDocument();
    expect(within(dialog).getByText('No photo attached')).toBeInTheDocument();

    // ...and the right one travels with the order.
    await user.upload(
      within(dialog).getByLabelText('Choose from gallery', { selector: 'input' }),
      image,
    );
    await within(dialog).findByRole('img', { name: 'Preview of the attached photo' });
    await reportProblem(user);
    await within(dialog).findByRole('status');

    const [order] = (await service.getTrip('white-martins', 'driver-user')).serviceOrders;
    expect(order!.openingPhoto).toMatch(/^data:image\/png;base64,/);
  });

  it('refuses a file that is not an image without blocking the order', async () => {
    const user = await load();
    await user.click(mainOrderButton());
    const dialog = screen.getByRole('dialog', { name: 'Open Service Order' });
    const upload = userEvent.setup({ applyAccept: false });

    await upload.upload(
      within(dialog).getByLabelText('Choose from gallery', { selector: 'input' }),
      new File(['x'], 'notes.txt', { type: 'text/plain' }),
    );
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The file is not an image.');

    await reportProblem(user);
    expect(await within(dialog).findByRole('status')).toHaveTextContent(/Order OS-\d+ opened/);
  });

  it('closes without creating anything when cancelled', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const open = vi.spyOn(service, 'openServiceOrder');
    const user = await load({ service });

    await user.click(mainOrderButton());
    const dialog = screen.getByRole('dialog', { name: 'Open Service Order' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(open).not.toHaveBeenCalled();
  });
});

describe('Driver module: trip and speedometer', () => {
  /** Signed in, inspection done and the trip started, with a GPS the test drives by hand. */
  async function onRoute(options: Parameters<typeof renderDriver>[0] = {}) {
    const gps = createFakeTelemetry();
    const user = await load({ telemetry: gps.service, ...options });
    await completeInspection(user);
    await user.click(startButton());
    await screen.findByText(/Trip in progress/);
    return { user, gps };
  }

  it('shows the speedometer at rest with the limit always in sight', async () => {
    await load();
    const meter = screen.getByRole('meter', { name: 'Current speed' });

    expect(meter).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText('Limit 80 km/h')).toBeInTheDocument();
    expect(screen.getByText('No trip in progress')).toBeInTheDocument();
  });

  it('starts the trip: records the departure, sets On Route and turns tracking on', async () => {
    const gps = createFakeTelemetry();
    const user = await load({ telemetry: gps.service });
    await completeInspection(user);
    expect(gps.watching).toBe(false);

    await user.click(startButton());

    expect(await screen.findByText(/Trip in progress. Departure recorded on/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'START TRIP' })).not.toBeInTheDocument();
    expect(operationalState()).toHaveTextContent('On Route');
    expect(gps.watching).toBe(true);
    expect(mainOrderButton()).toBeEnabled();
  });

  it('shows the error and stays at the start when starting fails', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    vi.spyOn(service, 'startTrip').mockRejectedValue(new DriverError('network'));
    const user = await load({ service });
    await completeInspection(user);

    await user.click(startButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('We could not connect.');
    expect(startButton()).toBeEnabled();
    expect(operationalState()).toHaveTextContent('Off Route');
  });

  it('starts a single trip when the button is pressed twice', async () => {
    const service = createMockDriverService({ delayMs: 20 });
    const start = vi.spyOn(service, 'startTrip');
    const user = await load({ service });
    await completeInspection(user);

    await user.dblClick(startButton());

    await screen.findByText(/Trip in progress/);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('shows the live speed, and the vehicle moves with the GPS', async () => {
    const { gps } = await onRoute();
    const marker = screen.getByRole('img', { name: 'Current position of the vehicle' });
    const before = marker.getAttribute('style');

    gps.emit(62.4, { lat: -23.3, lng: -46.78 });

    const meter = await screen.findByRole('meter', { name: 'Current speed' });
    expect(meter).toHaveAttribute('aria-valuenow', '62');
    expect(meter).toHaveAttribute('aria-valuetext', '62 km/h');
    expect(screen.getByText('Within the limit')).toBeInTheDocument();
    expect(marker.getAttribute('style')).not.toBe(before);
  });

  it('alerts, in text and with sound, above 80 km/h and goes back to normal below it', async () => {
    const beep = vi.spyOn(speedAlert, 'speedAlert').mockImplementation(() => {});
    const { gps } = await onRoute();
    const speedometer = () => screen.getByRole('region', { name: 'Speedometer' });

    gps.emit(80);
    expect(screen.queryByText(/Speeding/)).not.toBeInTheDocument();

    gps.emit(86);
    expect(await screen.findByRole('alert')).toHaveTextContent('Speeding! Slow down.');
    expect(screen.getByRole('meter', { name: 'Current speed' })).toHaveAttribute(
      'aria-valuenow',
      '86',
    );
    expect(speedometer()).toHaveAttribute('data-over', 'true');
    expect(screen.getByText('1 excess recorded in this trip')).toBeInTheDocument();
    expect(beep).toHaveBeenCalledTimes(1);

    gps.emit(72);
    expect(await screen.findByText('Within the limit')).toBeInTheDocument();
    expect(screen.queryByText(/Speeding/)).not.toBeInTheDocument();
    expect(speedometer()).not.toHaveAttribute('data-over');
  });

  it('records the excess in the system', async () => {
    vi.spyOn(speedAlert, 'speedAlert').mockImplementation(() => {});
    const service = createMockDriverService({ delayMs: 0 });
    const { gps } = await onRoute({ service });

    gps.emit(91);

    await vi.waitFor(() => expect(service.violations).toHaveLength(1));
    expect(service.violations[0]).toMatchObject({ speedKmh: 91, limitKmh: 80 });
  });

  it('says so when the GPS cannot be read during the trip', async () => {
    const { gps } = await onRoute();

    gps.fail();

    expect(await screen.findByText(/The GPS cannot be read/)).toBeInTheDocument();
  });

  it('stops the trip when a Service Order is opened during it', async () => {
    const { user, gps } = await onRoute();
    gps.emit(60);

    await user.click(mainOrderButton());
    const dialog = await reportProblem(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Close' }));

    expect(operationalState()).toHaveTextContent('Off Route');
    expect(gps.watching).toBe(false);
    expect(screen.getByRole('meter', { name: 'Current speed' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(chip()).toHaveTextContent('BLOCKED');
  });
});

describe('Driver module: settings', () => {
  it('has a Settings entry with the language and the theme', async () => {
    const user = await load();
    await user.click(screen.getByRole('link', { name: 'Settings' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
  });

  it('keeps the trip while moving between pages', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const getTrip = vi.spyOn(service, 'getTrip');
    const user = await load({ service });
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    await user.click(screen.getByRole('link', { name: 'Driver Module' }));

    expect(screen.getByRole('heading', { level: 2, name: 'Unit data' })).toBeInTheDocument();
    expect(getTrip).toHaveBeenCalledTimes(1);
  });

  it('sends unknown driver paths to the module', async () => {
    renderDriver({ route: '/driver/nope' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Driver Cab' }),
    ).toBeInTheDocument();
  });
});

describe('Driver module: destination and unloading', () => {
  const DESTINATION = { lat: -23.55, lng: -46.63 };
  const confirmDestination = () => screen.getByRole('button', { name: 'CONFIRM DESTINATION' });
  const confirmUnloading = () => screen.getByRole('button', { name: 'CONFIRM UNLOADING' });

  async function onRoute(options: Parameters<typeof renderDriver>[0] = {}) {
    const gps = createFakeTelemetry();
    const user = await load({ telemetry: gps.service, ...options });
    await completeInspection(user);
    await user.click(startButton());
    await screen.findByText(/Trip in progress/);
    return { user, gps };
  }

  /** Opens the destination modal and confirms it. */
  async function arriveByHand(user: User) {
    await user.click(confirmDestination());
    const dialog = screen.getByRole('dialog', { name: 'Confirm destination' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, confirm destination' }));
    await screen.findByText(/Destination confirmed on/);
  }

  it('shows both buttons, disabled, until the trip is in progress', async () => {
    await load();

    expect(confirmDestination()).toBeDisabled();
    expect(confirmUnloading()).toBeDisabled();
    expect(screen.getByText('Enabled while the trip is in progress.')).toBeInTheDocument();
    expect(screen.getByText('Enabled once the destination is confirmed.')).toBeInTheDocument();
  });

  it('enables only the destination while on route', async () => {
    await onRoute();

    expect(confirmDestination()).toBeEnabled();
    expect(confirmUnloading()).toBeDisabled();
  });

  it('asks for confirmation first, and cancelling changes nothing', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const confirm = vi.spyOn(service, 'confirmArrival');
    const { user } = await onRoute({ service });

    await user.click(confirmDestination());
    const dialog = screen.getByRole('dialog', { name: 'Confirm destination' });
    expect(dialog).toHaveTextContent(/arrived at Complejo Hospitalario Metropolitano/);
    expect(confirm).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
    expect(operationalState()).toHaveTextContent('On Route');
    expect(confirmUnloading()).toBeDisabled();
  });

  it('confirming the destination stops the tracking and enables the unloading', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const { user, gps } = await onRoute({ service });

    await arriveByHand(user);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(operationalState()).toHaveTextContent('At Destination');
    expect(gps.watching).toBe(false);
    expect(confirmDestination()).toBeDisabled();
    expect(confirmUnloading()).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'START TRIP' })).not.toBeInTheDocument();
    const trip = await service.getTrip('white-martins', 'driver-user');
    expect(trip.arrival?.source).toBe('driver');
  });

  it('treats the GPS reaching the destination as the confirmation, without the modal', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const { gps } = await onRoute({ service });

    gps.emit(30, { lat: -23.5505, lng: -46.63 });

    expect(await screen.findByText(/Arrival detected by GPS on/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(operationalState()).toHaveTextContent('At Destination');
    expect(confirmUnloading()).toBeEnabled();
    expect((await service.getTrip('white-martins', 'driver-user')).arrival?.source).toBe('gps');
  });

  it('does not confirm the arrival while the vehicle is still far from the destination', async () => {
    const { gps } = await onRoute();

    gps.emit(50, { lat: -23.4, lng: -46.7 });

    expect(await screen.findByRole('meter', { name: 'Current speed' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
    expect(operationalState()).toHaveTextContent('On Route');
    expect(confirmUnloading()).toBeDisabled();
  });

  it('closes the confirmation by itself if the GPS confirms the arrival meanwhile', async () => {
    const { user, gps } = await onRoute();
    await user.click(confirmDestination());
    expect(screen.getByRole('dialog', { name: 'Confirm destination' })).toBeInTheDocument();

    gps.emit(20, DESTINATION);

    await screen.findByText(/Arrival detected by GPS on/);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the error in the modal and keeps it open when confirming fails', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    vi.spyOn(service, 'confirmArrival').mockRejectedValue(new DriverError('network'));
    const { user } = await onRoute({ service });

    await user.click(confirmDestination());
    const dialog = screen.getByRole('dialog', { name: 'Confirm destination' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, confirm destination' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('We could not connect.');
    expect(operationalState()).toHaveTextContent('On Route');
  });

  it('confirming the unloading shows the success modal and leaves the driver waiting', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    const { user } = await onRoute({ service });
    await arriveByHand(user);

    await user.click(confirmUnloading());

    const dialog = await screen.findByRole('dialog', { name: 'Trip completed' });
    expect(dialog).toHaveTextContent(
      'Your trip and the unloading were successful. You are waiting for the next trip.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Got it' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(operationalState()).toHaveTextContent('Waiting for next trip');
    expect(screen.getByText(/Trip and unloading completed on/)).toBeInTheDocument();
    expect(confirmDestination()).toBeDisabled();
    expect(confirmUnloading()).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'START TRIP' })).not.toBeInTheDocument();
    expect(mainOrderButton()).toBeEnabled();
    expect((await service.getTrip('white-martins', 'driver-user')).status).toBe('completed');
  });

  it('shows the error and keeps the unloading available when it fails', async () => {
    const service = createMockDriverService({ delayMs: 0 });
    vi.spyOn(service, 'confirmUnload').mockRejectedValue(new DriverError('network'));
    const { user } = await onRoute({ service });
    await arriveByHand(user);

    await user.click(confirmUnloading());

    expect(await screen.findByRole('alert')).toHaveTextContent('We could not connect.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(confirmUnloading()).toBeEnabled();
  });
});
