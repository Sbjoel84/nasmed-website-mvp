import { useState } from "react";
import { toast } from "sonner";
import authService from "@/lib/authService";

// No look-alike characters (0/O, 1/l/I), so it can be read out or retyped.
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function temporaryPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join("");
}

/** Lets an admin help a member who has forgotten their password. */
export default function MemberPasswordReset({ memberId, email, hasLogin }: { memberId: string; email: string; hasLogin: boolean }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const setTemporary = async () => {
    if (password.length < 8) { toast.error("The password must be at least 8 characters."); return; }
    setBusy(true);
    const { error } = await authService.adminSetPassword(memberId, password);
    setBusy(false);
    if (error) { toast.error(error); return; }
    setDone(true);
    toast.success("Password reset. Give the member the temporary password.");
  };

  const sendLink = async () => {
    setBusy(true);
    const { error } = await authService.resetPasswordForEmail(email);
    setBusy(false);
    if (error) toast.error(error);
    else toast.success(`Reset link sent to ${email}.`);
  };

  return (
    <div className="mt-6 pt-5 border-t border-nasmed-gray-light">
      <h3 className="text-[13px] font-bold text-nasmed-navy mb-1">Reset password</h3>
      {!hasLogin ? (
        <p className="text-[13px] text-nasmed-text-muted">
          This member has no login yet. Ask them to choose <strong>Create account</strong> on the member login page with {email}.
        </p>
      ) : (
        <>
          <p className="text-[12px] text-nasmed-text-muted mb-3">
            Email them a link, or set a temporary password that they must change when they next sign in.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text" value={password} autoComplete="off" aria-label="Temporary password"
              onChange={e => { setPassword(e.target.value); setDone(false); }}
              placeholder="Temporary password"
              className="flex-1 min-w-[180px] py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm font-mono"
            />
            <button type="button" onClick={() => { setPassword(temporaryPassword()); setDone(false); }} className="py-2.5 px-3 rounded-lg border border-nasmed-gray-light bg-white text-nasmed-navy text-[13px] font-semibold cursor-pointer">Generate</button>
            <button type="button" onClick={setTemporary} disabled={busy || !password} className="py-2.5 px-4 rounded-lg bg-nasmed-mid-blue text-white border-none text-[13px] font-semibold cursor-pointer disabled:opacity-50">Set password</button>
          </div>
          {done && (
            <p role="status" className="mt-2 text-[12px] text-nasmed-green font-semibold">
              Saved. Copy it now and send it to the member privately.{" "}
              <button type="button" onClick={() => navigator.clipboard.writeText(password).then(() => toast.success("Copied."))} className="underline bg-transparent border-none p-0 cursor-pointer text-nasmed-mid-blue font-semibold">Copy</button>
            </p>
          )}
          <button type="button" onClick={sendLink} disabled={busy} className="mt-3 p-0 bg-transparent border-none text-[13px] font-semibold text-nasmed-mid-blue underline cursor-pointer disabled:opacity-50">
            Email a reset link instead
          </button>
        </>
      )}
    </div>
  );
}
