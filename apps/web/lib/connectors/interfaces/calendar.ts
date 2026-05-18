import type { BaseConnector } from './base';
import type { BookingDetails, BookingResult, TimeSlot } from './types';

export interface CalendarConnector extends BaseConnector {
  readonly type: 'calendar';
  readonly capabilities: ('get_availability' | 'book_slot' | 'cancel_booking')[];

  getAvailability(start: Date, end: Date): Promise<TimeSlot[]>;
  bookSlot(slot: TimeSlot, details: BookingDetails): Promise<BookingResult>;
  cancelBooking(eventId: string): Promise<{ success: boolean }>;
}
