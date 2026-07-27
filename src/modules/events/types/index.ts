/**
 * @file 活动模块 — 共享类型
 */

export type EventStatus = 'upcoming' | 'ongoing' | 'ended';

export interface EventRow {
  id: string;
  month: string | null;
  date: string | null;
  title: string;
  description: string | null;
  status: string | null;
  year: string | null;
  topics: string | null;
  tags: string | null;
  is_pinned: number;
  capacity: number;
  content_markdown: string | null;
  registration_fields: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RegistrationField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  required: boolean;
  options?: string[];
}

export interface EventItem {
  id: string;
  month: string | null;
  date: string | null;
  title: string;
  description: string | null;
  status: EventStatus | null;
  year: string | null;
  topics: string[];
  tags: string[];
  isPinned: boolean;
  capacity: number;
  contentMarkdown: string | null;
  registrationFields: RegistrationField[];
  createdBy: string | null;
  registeredCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventInput {
  month?: string | null;
  date?: string | null;
  title: string;
  description?: string | null;
  status?: EventStatus | null;
  year?: string | null;
  topics?: string[];
  tags?: string[];
  isPinned?: boolean;
  capacity?: number;
  contentMarkdown?: string | null;
  registrationFields?: RegistrationField[];
}

export type RegistrationStatus = 'registered' | 'cancelled' | 'waitlisted';

export interface EventRegistration {
  id: string;
  userId: string;
  eventId: string;
  status: RegistrationStatus;
  formData: Record<string, string> | null;
  registeredAt: string;
  cancelledAt: string | null;
}

export interface EventRegistrationRow {
  id: string;
  user_id: string;
  event_id: string;
  status: string;
  form_data: string | null;
  registered_at: string;
  cancelled_at: string | null;
}

export interface PaginatedEvents {
  events: EventItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ListEventsFilters {
  status?: EventStatus | null;
  search?: string;
  tag?: string;
  page?: number;
  pageSize?: number;
}

export const EVENT_LIMITS = {
  MONTH_MAX: 8,
  DATE_MAX: 32,
  TITLE_MAX: 120,
  DESC_MAX: 500,
  YEAR_MAX: 8,
  TAG_MAX: 40,
  TAGS_MAX: 10,
  CONTENT_MAX: 10000,
} as const;

export interface EventCheckin {
  id: string;
  eventId: string;
  registrationId: string | null;
  userId: string | null;
  checkinCode: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
  createdAt: string;
}

export interface EventCheckinRow {
  id: string;
  event_id: string;
  registration_id: string | null;
  user_id: string | null;
  checkin_code: string;
  checked_in_at: string | null;
  checked_in_by: string | null;
  created_at: string;
}

export interface CheckinCode {
  code: string;
  userId: string;
  registrationId: string;
}