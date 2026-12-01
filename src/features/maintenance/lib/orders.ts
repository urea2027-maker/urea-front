import { isOrderActive, type Driver, type ServiceOrder } from '@/features/fleet';

/** An open order with the driver (and so the units and position) it belongs to. */
export interface OpenOrder {
  order: ServiceOrder;
  driver: Driver;
}

/** Open orders, newest first. An order whose driver is unknown cannot be placed or searched, so it is left out. */
export function openOrders(
  orders: readonly ServiceOrder[],
  drivers: readonly Driver[],
): OpenOrder[] {
  return orders
    .filter(isOrderActive)
    .flatMap((order) => {
      const driver = drivers.find((d) => d.id === order.driverId);
      return driver ? [{ order, driver }] : [];
    })
    .sort((a, b) => b.order.reportedAt.localeCompare(a.order.reportedAt));
}

/** Lowercase without accents, so "andre" finds "André". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Whether the driver name, the tractor number or the trailer number contain the text; an empty text matches all. */
export function matchesQuery({ driver }: OpenOrder, query: string): boolean {
  const needle = normalize(query.trim());
  if (!needle) return true;
  return [driver.name, driver.tractorPlate, driver.trailerPlate].some((field) =>
    normalize(field).includes(needle),
  );
}
