export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'deposit_paid' | 'paid' | 'refunded';
export type GiftCardStatus = 'active' | 'redeemed' | 'expired' | 'void';

export interface RentalTier {
  id: number;
  slug: string;
  label: string;
  duration_minutes: number;
  price_nzd: number;
  max_riders: number;
  is_best_value: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface Extra {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  price_nzd: number;
  price_unit: 'hire' | 'hour';
  is_active: boolean;
  sort_order: number;
}

export interface BookingExtraLine {
  slug: string;
  name: string;
  quantity: number;
  unit_price_nzd: number;
  line_total_nzd: number;
  price_unit: 'hire' | 'hour';
}

export interface BusinessSettings {
  bond_per_ski_nzd: number;
  online_cutoff_days: number;
  operating_hours_start: string;
  operating_hours_end: string;
  slot_interval_minutes: number;
  active_fleet_count: number;
  timezone: string;
  currency: string;
  phone: string;
  email: string;
}

export interface TimeSlot {
  start_time: string;
  end_time: string;
  available_skis: number;
}

export const TIMEZONE = 'Pacific/Auckland';
export const CURRENCY = 'NZD';
