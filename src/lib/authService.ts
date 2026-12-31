import db from './neonClient';
import { uploadFile } from './storage';

function toUsernameBase(fullName: string): string {
  const cleaned = fullName
    .replace(/^(Dr\.|Prof\.|Mrs\.|Mr\.|Ms\.|PT\.|Pharm\.|Engr\.)\s*/gi, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] || 'member';
  return `${parts[0]}.${parts[parts.length - 1]}`;
}

export interface AuthUser {
  id: string;
  email: string;
  role: 'admin' | 'member';
  status?: string;
  full_name?: string;
  membership_type?: string;
  username?: string;
  must_change_password?: boolean;
  member_number?: string;
  position?: string;
  avatar_url?: string;
}

/** Minimal session info the app needs. Neon Auth keeps the real session in a cookie. */
export interface Session {
  userId: string;
  email: string;
}

// Neon Auth (Better Auth) needs the current password to change it. Members who must
// change a temporary password right after signing in aren't asked for it again, so the
// password used for this tab's sign-in is kept in memory only (never persisted).
let currentSignInPassword: string | null = null;

/** Better Auth reports "User already exists"; callers check for "already registered". */
function normalizeAuthError(message: string | undefined): string {
  if (!message) return 'An unexpected error occurred';
  if (/already exists/i.test(message)) return 'User already registered';
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return "Couldn't reach the sign-in service. Check your internet connection, disable ad blockers for this site, and try again.";
  }
  return message;
}

const errorMessage = (err: unknown) => normalizeAuthError(err instanceof Error ? err.message : undefined);

/**
 * Right after sign-in/sign-up, browsers that block third-party cookies (Neon Auth runs on
 * its own domain) can briefly return no session, so database calls would go out as an
 * anonymous visitor and the profile would look empty (role falls back to "member").
 * Wait until the session is active before reading anything that needs it.
 */
async function waitForSession(userId: string, attempts = 10): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    try {
      const { data } = await db.auth.getSession({ query: {} });
      if (data?.user?.id === userId && data.session) return true;
    } catch { /* retry */ }
    await new Promise(resolve => setTimeout(resolve, 300 * (i + 1)));
  }
  return false;
}

async function fetchProfileRow(userId: string, attempts = 5) {
  // Every signed-in user has a profile, so an empty result means the request went out
  // before the session token was ready. Retry rather than treat an admin as a member.
  for (let i = 0; i < attempts; i++) {
    const { data } = await db.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (data) return data;
    if (i < attempts - 1) await new Promise(resolve => setTimeout(resolve, 400 * (i + 1)));
  }
  return null;
}

async function loadProfile(userId: string, email: string): Promise<AuthUser> {
  const profileData = await fetchProfileRow(userId);

  return {
    id: userId,
    email,
    role: profileData?.role || 'member',
    status: profileData?.status,
    full_name: profileData?.full_name,
    membership_type: profileData?.membership_type,
    username: profileData?.username,
    must_change_password: profileData?.must_change_password ?? false,
    member_number: profileData?.member_number,
    position: profileData?.position,
    avatar_url: profileData?.avatar_url,
  };
}

export const authService = {
  /** Admin-only: give a member a temporary password they must change at next sign-in. */
  async adminSetPassword(userId: string, newPassword: string): Promise<{ error: string | null }> {
    try {
      const { error } = await db.auth.admin.setUserPassword({ userId, newPassword });
      if (error) return { error: normalizeAuthError(error.message) };
      // Sign the member out everywhere the old password was used.
      await db.auth.admin.revokeUserSessions({ userId });
      const { error: flagError } = await db.from('profiles').update({ must_change_password: true }).eq('id', userId);
      if (flagError) return { error: 'Password set, but the member will not be asked to change it.' };
      return { error: null };
    } catch (err) {
      return { error: errorMessage(err) };
    }
  },

  async emailRegistration(email: string): Promise<'account' | 'record' | null> {
    const { data } = await db.rpc('email_registration', { candidate: email });
    return data === 'account' || data === 'record' ? data : null;
  },

  /**
   * Whether database requests from this tab are still made as an admin. Signing in as
   * someone else in another tab replaces the session, and admin data then reads as empty.
   */
  async hasAdminAccess(): Promise<boolean> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const { data, error } = await db.rpc('is_admin');
      // A failed request isn't a lost session; the data loads report their own errors.
      if (error || data === true) return true;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    return false;
  },

  async signIn(credential: string, password: string): Promise<{ user: AuthUser | null; session: Session | null; error: string | null }> {
    try {
      let emailToUse = credential.trim();
      // The "NASMED ID" (name@nasmed.com) is not a mailbox: treat it as the username.
      const nasmedId = emailToUse.match(/^([^@]+)@nasmed\.com$/i);
      if (nasmedId) emailToUse = nasmedId[1];

      if (!emailToUse.includes('@')) {
        // Username / firstname.lastname / email-prefix lookup runs in Postgres
        // (resolve_login_email) because visitors can't read the profiles table.
        const { data: resolved } = await db.rpc('resolve_login_email', { credential: emailToUse });
        if (!resolved) {
          return { user: null, session: null, error: 'Username or email not found' };
        }
        emailToUse = resolved as string;
      }

      // Switching accounts: end the other session first, or the client keeps using its
      // cached copy of it.
      const previous = await authService.getSession();
      if (previous && previous.email.toLowerCase() !== emailToUse.toLowerCase()) {
        await db.auth.signOut({});
      }

      const { data, error } = await db.auth.signIn.email({ email: emailToUse, password });
      if (error || !data?.user) {
        return { user: null, session: null, error: error?.message
          ? normalizeAuthError(error.message)
          // A wrong password always comes with a message; none means no real answer.
          : "The sign-in service didn't respond correctly. Your password may be fine; please contact the site administrator." };
      }

      currentSignInPassword = password;
      const email = data.user.email || emailToUse;
      if (!(await waitForSession(data.user.id))) {
        return {
          user: null,
          session: null,
          error: "Signed in, but your browser didn't keep the session. Allow cookies for this site (or disable strict tracking protection) and try again.",
        };
      }
      const user = await loadProfile(data.user.id, email);
      return { user, session: { userId: data.user.id, email }, error: null };
    } catch (err) {
      return { user: null, session: null, error: errorMessage(err) };
    }
  },

  async signUp(email: string, password: string, fullName: string, membershipType: string): Promise<{ user: AuthUser | null; error: string | null }> {
    try {
      const { data, error } = await db.auth.signUp.email({ email, password, name: fullName });
      if (error || !data?.user) {
        return { user: null, error: normalizeAuthError(error?.message) };
      }

      currentSignInPassword = password;

      // The database creates the profile on sign-up, or links the user to their existing
      // roster record with the same email (trigger on neon_auth.user, db/rls.sql), so
      // nothing more is written here. Membership type is set by admins on approval.
      void membershipType;

      return {
        user: {
          id: data.user.id,
          email: data.user.email || email,
          role: 'member',
          status: 'pending',
          full_name: fullName,
          membership_type: membershipType,
        },
        error: null,
      };
    } catch (err) {
      return { user: null, error: errorMessage(err) };
    }
  },

  /** Admin-only: creates a member account without signing the admin out. */
  async signUpMember(
    email: string,
    password: string,
    fullName: string,
    membershipType: string,
    username: string,
    memberNumber: string,
    position: string,
  ): Promise<{ user: AuthUser | null; error: string | null }> {
    try {
      const { data, error } = await db.auth.admin.createUser({ email, password, name: fullName, role: 'user' });
      if (error || !data?.user) return { user: null, error: normalizeAuthError(error?.message) };

      const { error: profileError } = await db.from('profiles').upsert({
        id: data.user.id,
        email,
        full_name: fullName,
        membership_type: membershipType,
        role: 'member',
        username,
        member_number: memberNumber,
        position,
        must_change_password: true,
        status: 'active',
      });
      if (profileError) return { user: null, error: profileError.message };

      return {
        user: {
          id: data.user.id,
          email,
          role: 'member',
          full_name: fullName,
          membership_type: membershipType,
          username,
          must_change_password: true,
          member_number: memberNumber,
          position,
        },
        error: null,
      };
    } catch {
      return { user: null, error: 'An unexpected error occurred' };
    }
  },

  async signOut(): Promise<{ error: string | null }> {
    try {
      currentSignInPassword = null;
      const { error } = await db.auth.signOut({});
      return { error: error?.message || null };
    } catch {
      return { error: 'An unexpected error occurred' };
    }
  },

  async getSession(): Promise<Session | null> {
    try {
      const { data } = await db.auth.getSession({ query: {} });
      if (!data?.user) return null;
      return { userId: data.user.id, email: data.user.email || '' };
    } catch {
      return null;
    }
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const session = await authService.getSession();
      if (!session) return null;
      return await loadProfile(session.userId, session.email);
    } catch {
      return null;
    }
  },

  /**
   * Change the signed-in user's password. Neon Auth requires the current password;
   * when it isn't passed, the password used to sign in on this tab is used.
   */
  async updatePassword(newPassword: string, currentPassword?: string): Promise<{ error: string | null }> {
    const current = currentPassword ?? currentSignInPassword;
    if (!current) {
      return { error: 'Please enter your current password (or sign out and sign in again).' };
    }
    try {
      const { error } = await db.auth.changePassword({
        currentPassword: current,
        newPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        if (/invalid (email or )?password/i.test(error.message || '')) return { error: 'Current password is incorrect.' };
        return { error: error.message || 'Could not change password' };
      }
      currentSignInPassword = newPassword;
      return { error: null };
    } catch (err) {
      // The client throws on some failures instead of returning them.
      const message = errorMessage(err);
      return { error: /invalid (email or )?password/i.test(message) ? 'Current password is incorrect.' : message };
    }
  },

  async markPasswordChanged(): Promise<{ error: string | null }> {
    try {
      const session = await authService.getSession();
      if (!session) return { error: 'Not authenticated' };
      const { error } = await db
        .from('profiles')
        .update({ must_change_password: false })
        .eq('id', session.userId);
      if (error) return { error: error.message };
      return { error: null };
    } catch {
      return { error: 'An unexpected error occurred' };
    }
  },

  /** Emails a reset link that lands on /reset-password?token=... */
  async resetPasswordForEmail(email: string): Promise<{ error: string | null }> {
    try {
      const { error } = await db.auth.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) return { error: error.message || 'Could not send reset email' };
      return { error: null };
    } catch {
      return { error: 'An unexpected error occurred' };
    }
  },

  /** Completes a reset using the token from the emailed link. */
  async resetPasswordWithToken(token: string, newPassword: string): Promise<{ error: string | null }> {
    try {
      const { error } = await db.auth.resetPassword({ newPassword, token });
      if (error) return { error: error.message || 'Reset link is invalid or has expired' };
      return { error: null };
    } catch {
      return { error: 'An unexpected error occurred' };
    }
  },

  async generateUniqueUsername(fullName: string): Promise<string> {
    const base = toUsernameBase(fullName);
    const taken = async (candidate: string) => {
      const { data } = await db.rpc('username_taken', { candidate });
      return data === true;
    };
    if (!(await taken(base))) return base;
    for (let i = 2; i <= 99; i++) {
      const candidate = `${base}${i}`;
      if (!(await taken(candidate))) return candidate;
    }
    return `${base}${Date.now()}`;
  },

  async activateMember(
    email: string,
    username: string,
    memberNumber: string,
    position: string,
    membershipType: string,
  ): Promise<{ error: string | null }> {
    try {
      const fields = { username, member_number: memberNumber, position, membership_type: membershipType, must_change_password: false, status: 'active' };
      const address = email.trim().toLowerCase();
      let { data, error } = await db.from('profiles').update(fields).eq('email', address).select('id');
      // No account yet (sign-up failed): create the record; it is claimed when they sign up.
      if (!error && !data?.length) {
        ({ error } = await db.from('profiles').insert({ ...fields, email: address, role: 'member' }));
      }
      if (error) return { error: error.message };
      return { error: null };
    } catch {
      return { error: 'An unexpected error occurred' };
    }
  },

  async updateProfile(userId: string, updates: { full_name?: string }): Promise<{ error: string | null }> {
    try {
      const { error } = await db.from('profiles').update(updates).eq('id', userId);
      if (error) return { error: error.message };
      return { error: null };
    } catch {
      return { error: 'An unexpected error occurred' };
    }
  },

  async uploadAvatar(userId: string, file: File): Promise<{ url: string | null; error: string | null }> {
    try {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const url = await uploadFile('avatars', `${userId}.${ext}`, file);
      return { url, error: null };
    } catch (err) {
      return { url: null, error: err instanceof Error ? err.message : 'Upload failed' };
    }
  },

  async setInitialUsername(email: string, fullName: string): Promise<void> {
    try {
      const username = await authService.generateUniqueUsername(fullName);
      await db.from('profiles').update({ username }).eq('email', email);
    } catch { /* best-effort */ }
  },
};

export default authService;
