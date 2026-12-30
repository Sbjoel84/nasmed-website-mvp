import db from '../lib/neonClient';
import { poll } from '../lib/poll';

export interface Application {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  phone: string;
  profession: string;
  membership_type: string;
  state: string;
  qualifications: string;
  workplace: string;
  referee1_name: string;
  referee1_email: string;
  referee1_phone: string;
  referee2_name: string;
  referee2_email: string;
  referee2_phone: string;
  statement: string;
  status: 'pending' | 'approved' | 'rejected';
  payment_status: 'pending' | 'paid';
  payment_receipt_url?: string;
  admission_letter_url?: string;
}

export const applicationService = {
  async getAll(): Promise<Application[]> {
    const { data, error } = await db
      .from('applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async checkTableExists(): Promise<{ exists: boolean; error?: string }> {
    try {
      const { error } = await db
        .from('applications')
        .select('id', { count: 'exact' })
        .limit(1);

      if (error) {
        console.error('Table check error:', error.message, error.code, error.hint);
        return { exists: false, error: error.message };
      }
      return { exists: true };
    } catch (err) {
      console.error('Table check failed:', err);
      return { exists: false, error: String(err) };
    }
  },

  async getById(id: string): Promise<Application | null> {
    const { data, error } = await db
      .from('applications')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return null;
    return data;
  },

  async getPending(): Promise<Application[]> {
    const { data, error } = await db
      .from('applications')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async create(application: Omit<Application, 'id' | 'created_at' | 'status' | 'payment_status'>): Promise<Application> {
    // Do NOT include status/payment_status in the insert body — rely on column
    // DEFAULT ('pending') so PostgREST never has to look them up in its schema
    // cache.  This avoids PGRST204 when the cache is stale after schema changes.
    // Applicants are anonymous and RLS doesn't let them read applications back, so
    // generate the id here and insert without RETURNING.
    const row = {
        id: crypto.randomUUID(),
        full_name: application.full_name,
        email: application.email,
        phone: application.phone,
        profession: application.profession,
        membership_type: application.membership_type,
        state: application.state,
        qualifications: application.qualifications,
        workplace: application.workplace,
        referee1_name: application.referee1_name,
        referee1_email: application.referee1_email,
        referee1_phone: application.referee1_phone,
        referee2_name: application.referee2_name,
        referee2_email: application.referee2_email,
        referee2_phone: application.referee2_phone,
        statement: application.statement,
        admission_letter_url: application.admission_letter_url || null,
    };
    const { error } = await db.from('applications').insert(row);

    if (error) {
      console.error('❌ applicationService.create error:', JSON.stringify({ code: error.code, message: error.message, details: error.details, hint: error.hint }));
      throw error;
    }
    return { ...row, created_at: new Date().toISOString(), status: 'pending', payment_status: 'pending' } as Application;
  },

  async updateStatus(id: string, status: 'pending' | 'approved' | 'rejected'): Promise<void> {
    const { error } = await db
      .from('applications')
      .update({ status })
      .eq('id', id);

    if (error) throw error;
  },

  async updatePayment(id: string, paymentRef: string, paymentMethod: string): Promise<void> {
    // Applicants can't update applications directly (RLS); this function only sets payment fields.
    const { error } = await db.rpc('record_application_payment', {
      app_id: id, ref: paymentRef, method: paymentMethod,
    });

    if (error) throw error;
  },

  async attachReceipt(id: string, paymentRef: string, receiptUrl: string): Promise<void> {
    const { error } = await db.rpc('record_application_receipt', {
      app_id: id, ref: paymentRef, url: receiptUrl,
    });

    if (error) throw error;
  },

  async delete(id: string): Promise<void> {
    const { error } = await db
      .from('applications')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  subscribeToChanges(callback: (payload: any) => void) {
    return poll(callback);
  },
};

export default applicationService;