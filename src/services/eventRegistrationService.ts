import db from '../lib/neonClient';
import { poll } from '../lib/poll';

export interface EventRegistration {
  id: string;
  created_at: string;
  event_id?: string;
  event_title: string;
  full_name: string;
  email: string;
  organisation?: string;
  dues_status: 'member' | 'non-member';
  registration_fee: number;
  payment_status: 'free' | 'pending' | 'paid';
  payment_ref?: string;
  payment_method?: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  notes?: string;
}

export const eventRegistrationService = {
  async getAll(): Promise<EventRegistration[]> {
    const { data, error } = await db
      .from('event_registrations')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(reg: Omit<EventRegistration, 'id' | 'created_at'>): Promise<EventRegistration> {
    // Registrants may be anonymous and can't read registrations back (RLS),
    // so generate the id here and insert without RETURNING.
    const row = { ...reg, id: crypto.randomUUID() };
    const { error } = await db.from('event_registrations').insert(row);
    if (error) throw error;
    return { ...row, created_at: new Date().toISOString() } as EventRegistration;
  },

  async updateStatus(id: string, status: EventRegistration['status']): Promise<void> {
    const { error } = await db
      .from('event_registrations')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
  },

  subscribeToChanges(callback: (payload: unknown) => void) {
    return poll(callback);
  },
};

export default eventRegistrationService;
