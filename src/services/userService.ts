import db from '../lib/neonClient';
import { poll } from '../lib/poll';

export interface Profile {
  id: string;
  created_at: string;
  email: string;
  full_name: string;
  phone?: string;
  profession?: string;
  membership_type: string;
  state?: string;
  position?: string;
  role: 'admin' | 'member';
  status: 'active' | 'inactive' | 'suspended' | 'pending' | 'rejected';
  joined_date?: string;
  username?: string;
  must_change_password?: boolean;
  member_number?: string;
  avatar_url?: string;
}

export const userService = {
  async getAll(): Promise<Profile[]> {
    const { data, error } = await db
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Profile | null> {
    const { data, error } = await db
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return null;
    return data;
  },

  async getMembers(): Promise<Profile[]> {
    const { data, error } = await db
      .from('profiles')
      .select('*')
      .eq('role', 'member')
      .eq('status', 'active')
      .order('full_name', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async create(profile: Omit<Profile, 'id' | 'created_at'>): Promise<Profile> {
    const { data, error } = await db
      .from('profiles')
      .insert(profile)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Profile>): Promise<void> {
    const { error } = await db
      .from('profiles')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  async delete(id: string): Promise<void> {
    const { error } = await db
      .from('profiles')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async updateStatus(id: string, status: 'active' | 'inactive' | 'suspended'): Promise<void> {
    const { error } = await db
      .from('profiles')
      .update({ status })
      .eq('id', id);

    if (error) throw error;
  },

  async rejectPending(email: string): Promise<void> {
    const { error } = await db
      .from('profiles')
      .update({ status: 'rejected' })
      .eq('email', email)
      .eq('status', 'pending');

    if (error) throw error;
  },

  /** Admin-only: ids of profiles that have a login (others are unclaimed roster records). */
  async getLoginIds(): Promise<string[]> {
    const { data, error } = await db.rpc('profile_ids_with_login');
    if (error) throw error;
    return (data as string[] | null) ?? [];
  },

  subscribeToChanges(callback: (payload: any) => void) {
    return poll(callback);
  },
};

export default userService;