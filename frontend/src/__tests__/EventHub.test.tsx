import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { AuthContext, AuthContextValue } from '../context/AuthContext';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { api } from '../services/api';
import { EventItem } from '../types';

function futureIso(days = 5): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(days = 2): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function renderWithAuth(ui: React.ReactElement, authOverrides: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    user: { id: 1, name: 'Alice', email: 'alice@test.com', role: 'user' },
    token: 'fake-jwt',
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...authOverrides,
  };
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter>{ui}</MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('EventCard', () => {
  const baseEvent: EventItem = {
    id: 1,
    eventCode: 'CON-01',
    name: 'Indie Music Fest',
    venue: 'Sunset Park',
    category: 'concert',
    dateTime: futureIso(10),
    ticketPrice: 45,
    seatsAvailable: 20,
  };

  it('displays event details and enables Book button for available upcoming events', async () => {
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} onBook={onBook} />);

    expect(screen.getByText('Indie Music Fest')).toBeInTheDocument();
    expect(screen.getByText('Sunset Park')).toBeInTheDocument();
    expect(screen.getByText('CON-01')).toBeInTheDocument();
    expect(screen.getByText('$45.00')).toBeInTheDocument();
    expect(screen.getByText(/20 seats left/i)).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /book tickets/i });
    expect(bookBtn).toBeEnabled();
    await userEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBook={vi.fn()} />);
    const bookBtn = screen.getByRole('button', { name: /sold out/i });
    expect(bookBtn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(<EventCard event={{ ...baseEvent, dateTime: pastIso(1) }} onBook={vi.fn()} />);
    const bookBtn = screen.getByRole('button', { name: /event started/i });
    expect(bookBtn).toBeDisabled();
  });
});

describe('BookingModal', () => {
  it('updates total price as ticket count changes and submits booking', async () => {
    const event: EventItem = {
      id: 10,
      eventCode: 'TECH-10',
      name: 'React Summit',
      venue: 'Tech Hub',
      category: 'conference',
      dateTime: futureIso(5),
      ticketPrice: 50,
      seatsAvailable: 8,
    };
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    render(<BookingModal event={event} onClose={vi.fn()} onConfirm={onConfirm} />);

    const input = screen.getByLabelText(/number of tickets/i);
    await userEvent.clear(input);
    await userEvent.type(input, '3');

    expect(screen.getByText('$150.00')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(event.id, 3);
  });
});

describe('MyBookingsPage', () => {
  it('shows Cancel button only for confirmed upcoming bookings and handles cancellation', async () => {
    const bookings = [
      {
        id: 101,
        userId: 1,
        eventId: 1,
        tickets: 2,
        totalPrice: 90,
        bookingDateTime: new Date().toISOString(),
        status: 'confirmed' as const,
        eventCode: 'CON-01',
        eventName: 'Upcoming Concert',
        venue: 'Arena',
        category: 'concert',
        eventDateTime: futureIso(4),
        ticketPrice: 45,
      },
      {
        id: 102,
        userId: 1,
        eventId: 2,
        tickets: 1,
        totalPrice: 30,
        bookingDateTime: new Date().toISOString(),
        status: 'cancelled' as const,
        eventCode: 'THR-02',
        eventName: 'Cancelled Play',
        venue: 'Opera',
        category: 'theatre',
        eventDateTime: futureIso(8),
        ticketPrice: 30,
      },
    ];

    const getSpy = vi.spyOn(api, 'getMyBookings').mockResolvedValue(bookings);
    const cancelSpy = vi.spyOn(api, 'cancelBooking').mockResolvedValue({
      ...bookings[0],
      status: 'cancelled',
    });

    renderWithAuth(<MyBookingsPage />);

    expect(await screen.findByText('Upcoming Concert')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Play')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await userEvent.click(cancelButtons[0]);
    await waitFor(() => expect(cancelSpy).toHaveBeenCalledWith(101));

    getSpy.mockRestore();
    cancelSpy.mockRestore();
  });
});

describe('LoginPage', () => {
  it('calls login with credentials and renders API errors', async () => {
    const loginMock = vi.fn().mockRejectedValue(new Error('Invalid email or password'));
    renderWithAuth(<LoginPage />, { user: null, token: null, login: loginMock });

    await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrongpass');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(loginMock).toHaveBeenCalledWith('test@example.com', 'wrongpass');
    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
  });
});

describe('AdminDashboardPage', () => {
  it('renders admin events list and creates a new event', async () => {
    const listSpy = vi.spyOn(api, 'getEvents').mockResolvedValue([]);
    const createSpy = vi.spyOn(api, 'createEvent').mockResolvedValue({
      id: 99,
      eventCode: 'ADM-99',
      name: 'Admin Gala',
      venue: 'Grand Hall',
      category: 'conference',
      dateTime: futureIso(10),
      ticketPrice: 100,
      seatsAvailable: 50,
    });

    renderWithAuth(<AdminDashboardPage />, {
      user: { id: 9, name: 'Admin', email: 'admin@test.com', role: 'admin' },
    });

    expect(await screen.findByText(/admin event management/i)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/event code/i), 'ADM-99');
    await userEvent.type(screen.getByLabelText(/event name/i), 'Admin Gala');
    await userEvent.type(screen.getByLabelText(/venue/i), 'Grand Hall');
    await userEvent.type(screen.getByLabelText(/date & time/i), '2027-05-10T18:00');
    await userEvent.clear(screen.getByLabelText(/ticket price/i));
    await userEvent.type(screen.getByLabelText(/ticket price/i), '100');
    await userEvent.clear(screen.getByLabelText(/available seats/i));
    await userEvent.type(screen.getByLabelText(/available seats/i), '50');

    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Admin Gala')).toBeInTheDocument();

    listSpy.mockRestore();
    createSpy.mockRestore();
  });
});
