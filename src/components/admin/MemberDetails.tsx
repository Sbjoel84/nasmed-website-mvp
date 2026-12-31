import { useEffect, useState } from "react";
import Avatar from "@/components/admin/Avatar";
import applicationService, { Application } from "@/services/applicationService";
import transactionService from "@/services/transactionService";
import userService, { Profile } from "@/services/userService";

interface Payment {
  id: string;
  created_at?: string;
  payment_ref?: string;
  amount?: string;
  payment_method?: string;
  status?: string;
  receipt_url?: string;
}

const date = (value?: string) => (value ? new Date(value).toLocaleDateString("en-GB") : "");

function Item({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex flex-col gap-1 p-3 border border-nasmed-gray-light rounded-lg bg-nasmed-off-white/40 min-w-0">
      <span className="text-[10px] font-bold tracking-[1.5px] uppercase text-nasmed-text-muted">{label}</span>
      <span className="text-[13px] font-medium text-nasmed-navy break-words">{value || "—"}</span>
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-bold tracking-[2px] uppercase text-nasmed-mid-blue mt-6 mb-3">{children}</p>;
}

function FileLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-nasmed-mid-blue hover:underline">{children} ↗</a>;
}

/** Read-only view of everything on record for one member. */
export default function MemberDetails({ memberId, hasLogin, onClose }: { memberId: string; hasLogin: boolean; onClose: () => void }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [application, setApplication] = useState<Application | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const found = await userService.getById(memberId);
      if (!found) throw new Error("not found");
      const email = found.email.toLowerCase();
      const [applications, transactions] = await Promise.all([applicationService.getAll(), transactionService.getAll()]);
      if (cancelled) return;
      const mine = applications.filter(a => a.email.trim().toLowerCase() === email);
      setProfile(found);
      // Newest approved application, otherwise the newest one.
      setApplication(mine.find(a => a.status === "approved") || mine[0] || null);
      setPayments((transactions as unknown as (Payment & { email?: string })[]).filter(t => t.email?.toLowerCase() === email));
      setState("ready");
    })().catch(() => { if (!cancelled) setState("failed"); });
    return () => { cancelled = true; };
  }, [memberId]);

  return (
    <div className="fixed inset-0 bg-black/60 z-[3000] flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="Member details" className="bg-white rounded-2xl w-full max-w-[680px] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-nasmed-gray-light">
          <h2 className="font-heading text-nasmed-navy text-lg font-bold">Member Details</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full border border-nasmed-gray-light bg-white text-nasmed-text-muted flex items-center justify-center cursor-pointer hover:bg-nasmed-off-white">✕</button>
        </div>
        <div className="p-6 overflow-y-auto">
          {state === "loading" && <p className="text-sm text-nasmed-text-muted">Loading...</p>}
          {state === "failed" && <p className="text-sm text-red-600">Couldn't load this member. Close and try again.</p>}
          {state === "ready" && profile && (
            <>
              <div className="flex items-center gap-4 mb-5">
                <Avatar url={profile.avatar_url} name={profile.full_name} className="w-16 h-16 text-xl" />
                <div>
                  <p className="text-base font-bold text-nasmed-navy">{profile.full_name}</p>
                  <p className="text-[13px] text-nasmed-text-muted">{profile.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Item label="Member No" value={profile.member_number} />
                <Item label="Username" value={profile.username} />
                <Item label="Tier" value={profile.membership_type} />
                <Item label="Position" value={profile.position} />
                <Item label="Profession" value={profile.profession || application?.profession} />
                <Item label="Phone" value={profile.phone || application?.phone} />
                <Item label="State" value={profile.state || application?.state} />
                <Item label="Status" value={profile.status} />
                <Item label="Joined" value={date(profile.created_at)} />
                <Item label="Login account" value={hasLogin ? "Yes" : "Not created yet"} />
              </div>

              <Heading>Membership application</Heading>
              {application ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Item label="Submitted" value={date(application.created_at)} />
                    <Item label="Application status" value={application.status} />
                    <Item label="Qualifications" value={application.qualifications} />
                    <Item label="Workplace" value={application.workplace} />
                    <Item label="Referee 1" value={[application.referee1_name, application.referee1_email, application.referee1_phone].filter(Boolean).join(", ")} />
                    <Item label="Referee 2" value={[application.referee2_name, application.referee2_email, application.referee2_phone].filter(Boolean).join(", ")} />
                  </div>
                  <div className="mt-3"><Item label="Statement" value={application.statement} /></div>
                  <div className="flex flex-wrap gap-4 mt-3">
                    {application.payment_receipt_url && <FileLink href={application.payment_receipt_url}>Payment receipt</FileLink>}
                    {application.admission_letter_url && <FileLink href={application.admission_letter_url}>Admission letter</FileLink>}
                  </div>
                </>
              ) : (
                <p className="text-[13px] text-nasmed-text-muted">No application on file.</p>
              )}

              <Heading>Payments</Heading>
              {payments.length === 0 ? (
                <p className="text-[13px] text-nasmed-text-muted">No payments recorded.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {payments.map(p => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-3 border border-nasmed-gray-light rounded-lg text-[13px]">
                      <span>{[date(p.created_at), p.amount, p.payment_method, p.payment_ref, p.status?.replace(/_/g, " ")].filter(Boolean).join(" · ")}</span>
                      {p.receipt_url && <FileLink href={p.receipt_url}>Receipt</FileLink>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
