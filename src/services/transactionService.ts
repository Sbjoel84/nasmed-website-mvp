import db from '../lib/neonClient';
import { poll } from '../lib/poll';

export interface Transaction {
  id: string;
  created_at: string;
  payment_ref: string;
  member_name: string;
  email: string;
  membership_type: string;
  amount: string;
  currency: string;
  payment_method: string;
  status: string;
  type: string;
  description: string;
  receipt_url?: string;
  receipt_name?: string;
  application_id?: string;
}

export const transactionService = {
  async getAll(): Promise<Transaction[]> {
    const { data, error } = await db
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(txn: Omit<Transaction, 'id' | 'created_at'>): Promise<Transaction> {
    // Payers may be anonymous and can't read transactions back (RLS),
    // so generate the id here and insert without RETURNING.
    const row = { ...txn, id: crypto.randomUUID() };
    const { error } = await db.from('transactions').insert(row);
    if (error) throw error;
    return { ...row, created_at: new Date().toISOString() } as Transaction;
  },

  async updateStatus(id: string, status: string): Promise<void> {
    const { error } = await db
      .from('transactions')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
  },

  async updateReceiptByRef(ref: string, receiptUrl: string, receiptName: string): Promise<void> {
    // Payers can't update transactions directly (RLS); this function only attaches the receipt.
    const { error } = await db.rpc('attach_transaction_receipt', {
      ref, url: receiptUrl, name: receiptName,
    });
    if (error) throw error;
  },

  async delete(id: string): Promise<void> {
    const { error } = await db
      .from('transactions')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  subscribeToChanges(callback: (payload: unknown) => void) {
    return poll(callback);
  },
};

export default transactionService;
