import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type OrderStatus = 'pending' | 'confirmed' | 'in_progress' | 'ready' | 'delivered' | 'cancelled';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  created_at: string;
}

export interface Order {
  id: string;
  customer_id: string | null;
  order_number: string;
  status: OrderStatus;
  cake_flavor: string;
  cake_size: string;
  frosting_type: string;
  filling: string;
  design_notes: string;
  inscription: string;
  servings: number;
  price: number;
  deposit_paid: number;
  due_date: string | null;
  pickup_or_delivery: 'pickup' | 'delivery';
  delivery_address: string;
  internal_notes: string;
  cake_photo_url: string;
  created_at: string;
  updated_at: string;
  customers?: Customer | null;
}
