import { AuthResponse, BookingItem, EventItem, EventPayload } from '../types';

const API_BASE = '/api';

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('eventhub_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  register: (name: string, email: string, password: string): Promise<AuthResponse> =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string): Promise<AuthResponse> =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getEvents: (includePast = false): Promise<EventItem[]> =>
    request<EventItem[]>(`/events${includePast ? '?includePast=true' : ''}`),

  searchEvents: (params: EventSearchParams): Promise<EventItem[]> => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== false) {
        query.set(key, String(value));
      }
    });
    const qs = query.toString();
    return request<EventItem[]>(`/events/search${qs ? `?${qs}` : ''}`);
  },

  createEvent: (payload: EventPayload): Promise<EventItem> =>
    request<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEvent: (id: number, payload: Partial<EventPayload>): Promise<EventItem> =>
    request<EventItem>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEvent: (id: number): Promise<{ message: string }> =>
    request<{ message: string }>(`/events/${id}`, {
      method: 'DELETE',
    }),

  addSeats: (id: number, seats: number): Promise<EventItem> =>
    request<EventItem>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),

  bookTickets: (eventId: number, tickets: number): Promise<BookingItem> =>
    request<BookingItem>(`/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),

  getMyBookings: (): Promise<BookingItem[]> =>
    request<BookingItem[]>('/bookings/me'),

  cancelBooking: (bookingId: number): Promise<BookingItem> =>
    request<BookingItem>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    }),
};
