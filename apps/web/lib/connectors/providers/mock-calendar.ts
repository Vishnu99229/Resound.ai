import type { CalendarConnector } from '../interfaces/calendar';
import type {
  BookingDetails,
  BookingResult,
  ConnectorConfig,
  TestResult,
  TimeSlot,
} from '../interfaces/types';

const SLOT_HOURS_IST = [10, 11, 14, 15, 16] as const;
const SLOT_DAY_INDEX = [0, 0, 1, 1, 2] as const;

function nextBusinessDay(from: Date, offset: number): Date {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  let found = 0;
  while (found <= offset) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      if (found === offset) return d;
      found++;
    }
    d.setDate(d.getDate() + 1);
  }
  return d;
}

function istSlot(date: Date, hour: number): TimeSlot {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const da = String(date.getDate()).padStart(2, '0');
  const h = String(hour).padStart(2, '0');
  const start = new Date(`${y}-${mo}-${da}T${h}:00:00+05:30`);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  return { start, end };
}

function buildMockSlots(): TimeSlot[] {
  const today = new Date();
  return SLOT_HOURS_IST.map((hour, i) =>
    istSlot(nextBusinessDay(today, SLOT_DAY_INDEX[i]!), hour),
  );
}

export class MockCalendarConnector implements CalendarConnector {
  readonly provider = 'mock-calendar';
  readonly type = 'calendar' as const;
  readonly capabilities = [
    'get_availability' as const,
    'book_slot' as const,
    'cancel_booking' as const,
  ];
  private config: ConnectorConfig | null = null;

  init(config: ConnectorConfig): void {
    this.config = config;
  }

  async testConnection(): Promise<TestResult> {
    if (!this.config?.credentials.apiKey?.trim()) {
      return { success: false, message: 'API key is required' };
    }
    return {
      success: true,
      message: 'Mock Calendar connected successfully',
    };
  }

  async getAvailability(start: Date, end: Date): Promise<TimeSlot[]> {
    const slots = buildMockSlots().filter(
      (slot) => slot.start >= start && slot.start <= end,
    );
    return slots.length > 0 ? slots : buildMockSlots();
  }

  async bookSlot(slot: TimeSlot, details: BookingDetails): Promise<BookingResult> {
    const eventId = `mock-event-${Date.now()}`;
    const email = encodeURIComponent(details.attendeeEmail);
    return {
      eventId,
      link: `https://cal.mock/meeting/${eventId}?attendee=${email}`,
      meetingUrl: `https://cal.mock/meeting/${eventId}?attendee=${email}`,
      start: slot.start,
      end: slot.end,
    };
  }

  async cancelBooking(eventId: string): Promise<{ success: boolean }> {
    return { success: eventId.length > 0 };
  }
}
