import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { Button } from './Button/Button';
import { Dialog } from './Dialog/Dialog';
import { TextAreaField } from './TextAreaField/TextAreaField';
import { TextField } from './TextField/TextField';

describe('<Button />', () => {
  it('defaults to type="button" so it never submits a form by accident', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button', { name: 'Go' })).toHaveAttribute('type', 'button');
  });

  it('calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled and busy while loading', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Go
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('<TextField />', () => {
  it('links the label to the input', () => {
    render(<TextField label="Name" />);
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('exposes the error accessibly', () => {
    render(<TextField label="Name" error="Required" />);
    const input = screen.getByLabelText('Name');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Required');
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });

  it('has no error markup when valid', () => {
    render(<TextField label="Name" />);
    expect(screen.getByLabelText('Name')).toBeValid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('<TextAreaField />', () => {
  it('is labelled, and links the hint and the error to the field', () => {
    render(<TextAreaField label="Notes" hint="Describe it" error="Too long" />);
    const field = screen.getByLabelText('Notes');
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription('Too long Describe it');
    expect(screen.getByRole('alert')).toHaveTextContent('Too long');
  });

  it('is valid without an error', () => {
    render(<TextAreaField label="Notes" />);
    expect(screen.getByLabelText('Notes')).toBeValid();
  });
});

describe('<Dialog />', () => {
  it('renders its content only while open, titled and described', () => {
    const { rerender } = render(
      <Dialog open={false} onClose={vi.fn()} title="Title" description="Details">
        <p>Body</p>
      </Dialog>,
    );
    expect(screen.queryByText('Body')).not.toBeInTheDocument();

    rerender(
      <Dialog open onClose={vi.fn()} title="Title" description="Details">
        <p>Body</p>
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Title' });
    expect(dialog).toHaveTextContent('Details');
    expect(dialog).toHaveTextContent('Body');
  });

  it('tells its owner when the browser closes it (Esc or backdrop)', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Title">
        <p>Body</p>
      </Dialog>,
    );
    screen.getByRole('dialog').dispatchEvent(new Event('close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
