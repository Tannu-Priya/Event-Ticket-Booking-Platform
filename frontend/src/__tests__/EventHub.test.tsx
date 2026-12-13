import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { AuthContext, AuthContextValue } from '../context/AuthContext';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import { LandingPage } from '../pages/LandingPage';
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

function renderWithAuth(
  ui: React.ReactElement,
  authOverrides: Partial<AuthContextValue> = {},
  initialEntries: string[] = ['/']
) {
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
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('LandingPage', () => {
  it('renders EVENTRA 3D hero headline, subtitle, and primary CTAs', () => {
    renderWithAuth(<LandingPage />, { user: null, token: null });

    expect(screen.getByText(/experience events/i)).toBeInTheDocument();
    expect(screen.getByText(/beyond imagination\./i)).toBeInTheDocument();
    expect(
      screen.getByText(/discover extraordinary events\. book unforgettable experiences\./i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /explore events/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /how it works/i })).toBeInTheDocument();
  });
});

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

  it('displays event details, View Details link, and enables Book button for upcoming events', async () => {
    const onBook = vi.fn();
    render(
      <MemoryRouter>
        <EventCard event={baseEvent} onBook={onBook} />
      </MemoryRouter>
    );

    expect(screen.getByText('Indie Music Fest')).toBeInTheDocument();
    expect(screen.getByText('Sunset Park')).toBeInTheDocument();
    expect(screen.getByText('CON-01')).toBeInTheDocument();
    expect(screen.getByText('$45.00')).toBeInTheDocument();
    expect(screen.getByText(/20 seats left/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view details/i })).toHaveAttribute('href', '/events/1');

    const bookBtn = screen.getByRole('button', { name: /book tickets/i });
    expect(bookBtn).toBeEnabled();
    await userEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(
      <MemoryRouter>
        <EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBook={vi.fn()} />
      </MemoryRouter>
    );
    const bookBtn = screen.getByRole('button', { name: /sold out/i });
    expect(bookBtn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(
      <MemoryRouter>
        <EventCard event={{ ...baseEvent, dateTime: pastIso(1) }} onBook={vi.fn()} />
      </MemoryRouter>
    );
    const bookBtn = screen.getByRole('button', { name: /event started/i });
    expect(bookBtn).toBeDisabled();
  });
});

describe('EventDetailsPage', () => {
  it('renders event details and dynamically updates total price as quantity changes', async () => {
    const sampleEvent: EventItem = {
      id: 7,
      eventCode: 'TECH-07',
      name: 'AI Craft Summit',
      venue: 'Quantum Hall',
      category: 'conference',
      dateTime: futureIso(12),
      ticketPrice: 75,
      seatsAvailable: 40,
    };

    const getSpy = vi.spyOn(api, 'getEvents').mockResolvedValue([sampleEvent]);

    renderWithAuth(
      <Routes>
        <Route path="/events/:id" element={<EventDetailsPage />} />
      </Routes>,
      {},
      ['/events/7']
    );

    expect(await screen.findByText('AI Craft Summit')).toBeInTheDocument();
    expect(screen.getByText('Quantum Hall')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(screen.getAllByText('$150.00').length).toBeGreaterThan(0);

    getSpy.mockRestore();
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
  it('supports password visibility toggle, calls login, and renders API errors', async () => {
    const loginMock = vi.fn().mockRejectedValue(new Error('Invalid email or password'));
    renderWithAuth(<LoginPage />, { user: null, token: null, login: loginMock });

    const pwdInput = screen.getByLabelText(/^password$/i);
    expect(pwdInput).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(pwdInput).toHaveAttribute('type', 'text');

    await userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
    await userEvent.type(pwdInput, 'wrongpass');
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
    expect((await screen.findAllByText('Admin Gala')).length).toBeGreaterThan(0);

    listSpy.mockRestore();
    createSpy.mockRestore();
  });
});
