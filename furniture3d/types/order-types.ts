export interface OrderItem {
  id: string;
  order_id: string;
  description: string;
  price: number;
  quantity: number;
  created_at: string;
}

export interface TimelineEvent {
  id: string;
  order_id: string;
  status: string;
  details: string;
  created_by: string;
  created_at: string;
}

export type OrderStatus = 'pending' | 'processing' | 'completed' | 'shipped' | 'cancelled';

export interface Order {
  id: string;
  user_id: string;
  customer_name: string;
  email: string;
  phone?: string;
  address?: string;
  status: OrderStatus;
  total: number;
  furniture_type: string;
  dimensions: Record<string, any>;
  materials: Record<string, any>;
  features: Record<string, any>;
  notes?: string;
  configuration_id?: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  timeline?: TimelineEvent[];
}
