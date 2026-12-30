import { useEffect, useState } from "react";
import { toast } from "sonner";
import PasswordInput from "@/components/PasswordInput";
import { useAuth } from "@/contexts/AuthContext";
import userService from "@/services/userService";

const inputClass = "py-3 px-4 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue w-full disabled:bg-nasmed-off-white disabled:text-nasmed-text-muted";
const buttonClass = "self-start bg-nasmed-green text-white border-none py-3 px-6 rounded-lg text-sm font-semibold cursor-pointer hover:bg-nasmed-green-light disabled:opacity-50 disabled:cursor-not-allowed";
const cardClass = "bg-white rounded-xl p-6 shadow-sm flex flex-col gap-4";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-nasmed-navy">{label}</span>
      {children}
    </label>
  );
}

/** The signed-in admin's own account: details and password. */
export default function AdminSettings() {
  const { user, updatePassword, refreshUser } = useAuth();

  const [name, setName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState("");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    userService.getById(user.id).then(profile => {
      if (cancelled || !profile) return;
      setName(profile.full_name || "");
      setPhone(profile.phone || "");
      setProfileLoaded(true);
    });
    return () => { cancelled = true; };
  }, [user?.id]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) { toast.error("Please enter your name."); return; }
    setSavingProfile(true);
    try {
      await userService.update(user.id, { full_name: name.trim(), phone: phone.trim() });
      await refreshUser();
      toast.success("Account details saved.");
    } catch {
      toast.error("Couldn't save your details. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    if (next.length < 8) { setPasswordError("The new password must be at least 8 characters."); return; }
    if (next !== confirm) { setPasswordError("The new passwords do not match."); return; }
    if (next === current) { setPasswordError("Choose a password different from your current one."); return; }
    setSavingPassword(true);
    const { error } = await updatePassword(next, current);
    setSavingPassword(false);
    if (error) { setPasswordError(error); return; }
    setCurrent(""); setNext(""); setConfirm("");
    toast.success("Password changed. Other devices have been signed out.");
  };

  return (
    <>
      <h2 className="font-heading text-[26px] text-nasmed-navy mb-1.5">Settings</h2>
      <p className="text-nasmed-text-muted text-sm mb-7">Manage your admin account.</p>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <form onSubmit={saveProfile} className={cardClass}>
          <h3 className="font-heading text-lg text-nasmed-navy">Account details</h3>
          <Field label="Email">
            <input type="email" value={user?.email || ""} disabled className={inputClass} />
          </Field>
          <Field label="Full name">
            <input type="text" value={name} onChange={e => setName(e.target.value)} autoComplete="name" className={inputClass} />
          </Field>
          <Field label="Phone">
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" className={inputClass} />
          </Field>
          {/* Disabled until loaded, so a blank phone can't overwrite the saved one. */}
          <button type="submit" disabled={!profileLoaded || savingProfile} className={buttonClass}>
            {savingProfile ? "Saving..." : "Save details"}
          </button>
        </form>

        <form onSubmit={changePassword} className={cardClass}>
          <h3 className="font-heading text-lg text-nasmed-navy">Change password</h3>
          {passwordError && (
            <div role="alert" className="bg-red-500/10 text-red-600 py-2.5 px-3.5 rounded-lg text-[13px]">{passwordError}</div>
          )}
          <Field label="Current password">
            <PasswordInput value={current} onChange={e => setCurrent(e.target.value)} autoComplete="current-password" required className={inputClass} />
          </Field>
          <Field label="New password">
            <PasswordInput value={next} onChange={e => setNext(e.target.value)} autoComplete="new-password" required className={inputClass} />
          </Field>
          <Field label="Confirm new password">
            <PasswordInput value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" required className={inputClass} />
          </Field>
          <button type="submit" disabled={savingPassword} className={buttonClass}>
            {savingPassword ? "Changing..." : "Change password"}
          </button>
        </form>
      </div>
    </>
  );
}
