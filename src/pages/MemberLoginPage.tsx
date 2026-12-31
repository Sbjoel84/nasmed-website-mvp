import { useState, useEffect } from "react";
import PasswordInput from "@/components/PasswordInput";
import { toast } from "sonner";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import logo from "@/assets/nasmed-logo.png";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { LoadingScreen } from "@/components/ui/loading-spinner";
import { publicationService, Publication } from "@/services/publicationService";
import authService from "@/lib/authService";
import applicationService from "@/services/applicationService";

export default function MemberLoginPage() {
  const { user, signIn, signUp, loading: authLoading, isAdmin, updatePassword, markPasswordChanged, mustChangePassword, signOut } = useAuth();
  const navigate = useNavigate();
  // The membership form links here with ?mode=forgot or ?mode=signup and the email.
  const [params] = useSearchParams();
  const linkMode = params.get("mode");
  const linkEmail = params.get("email") || "";

  const [credential, setCredential] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [forgotMode, setForgotMode] = useState(linkMode === "forgot");
  const [forgotEmail, setForgotEmail] = useState(linkMode === "forgot" ? linkEmail : "");
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotErr, setForgotErr] = useState("");
  const [forgotSubmitting, setForgotSubmitting] = useState(false);

  // Create-account mode
  const [signupMode, setSignupMode] = useState(linkMode === "signup");
  const [suName, setSuName] = useState("");
  const [suEmail, setSuEmail] = useState(linkMode === "signup" ? linkEmail : "");
  const [suPass, setSuPass] = useState("");
  const [suConf, setSuConf] = useState("");
  const [suErr, setSuErr] = useState("");
  const [suSubmitting, setSuSubmitting] = useState(false);

  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confPass, setConfPass] = useState("");
  const [passErr, setPassErr] = useState("");
  const [passChanging, setPassChanging] = useState(false);
  const [passChanged, setPassChanged] = useState(false);

  // Forced first-login password change state
  const [forcedNewPass, setForcedNewPass] = useState("");
  const [forcedConfPass, setForcedConfPass] = useState("");
  const [forcedErr, setForcedErr] = useState("");
  const [forcedSubmitting, setForcedSubmitting] = useState(false);

  const [publications, setPublications] = useState<Publication[]>([]);
  const [loadingPubs, setLoadingPubs] = useState(false);

  // Redirect once the user is confirmed logged in (and doesn't need to change password)
  useEffect(() => {
    if (user && !isAdmin && !authLoading && !mustChangePassword) {
      navigate("/member-dashboard");
    }
  }, [user, authLoading, mustChangePassword, isAdmin]);

  useEffect(() => {
    if (user && !authLoading && !mustChangePassword) {
      loadPublications();
    }
  }, [user, authLoading, mustChangePassword]);

  const loadPublications = async () => {
    try {
      setLoadingPubs(true);
      const data = await publicationService.getPublished();
      setPublications(data.slice(0, 4));
    } catch (error) {
      console.error("Error loading publications:", error);
    } finally {
      setLoadingPubs(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuErr("");
    if (!suName.trim()) { setSuErr("Please enter your full name."); return; }
    if (suPass.length < 8) { setSuErr("Password must be at least 8 characters."); return; }
    if (suPass !== suConf) { setSuErr("Passwords do not match."); return; }
    setSuSubmitting(true);
    const { error } = await signUp(suEmail.trim(), suPass, suName.trim(), "Professional Member");
    setSuSubmitting(false);
    if (error) {
      setSuErr(/already registered/i.test(error) ? "You are already a registered member. Sign in instead, or use Forgot password on the sign-in form." : error);
      return;
    }
    authService.setInitialUsername(suEmail.trim(), suName.trim()).catch(() => {});
    // A new (not yet approved) account needs an application, or admins can't see it.
    // Existing members claiming their record are already active and are skipped.
    authService.getCurrentUser()
      .then(account => account?.status === "pending" && applicationService.create({
        full_name: suName.trim(), email: suEmail.trim().toLowerCase(), phone: "",
        profession: "", membership_type: "Professional Member", state: "",
        qualifications: "", workplace: "",
        referee1_name: "", referee1_email: "", referee1_phone: "",
        referee2_name: "", referee2_email: "", referee2_phone: "",
        statement: "Account created on the login page. The membership form has not been filled in.",
      }))
      .catch(err => console.error("Could not file the application:", err));
    toast.success("Account created! Welcome to NASMED.");
    // The redirect effect above sends the new user to their dashboard.
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr("");
    setIsSubmitting(true);

    const { error } = await signIn(credential, password);

    if (error) {
      setLoginErr(error);
      setIsSubmitting(false);
    } else {
      toast.success("Login successful!");
      navigate("/member-dashboard");
      // If must_change_password, the modal will show automatically — no redirect yet
      // The redirect happens after forced password change
    }
    setIsSubmitting(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotErr("");
    if (!forgotEmail) { setForgotErr("Please enter your email address."); return; }
    setForgotSubmitting(true);
    const { error } = await authService.resetPasswordForEmail(forgotEmail);
    setForgotSubmitting(false);
    if (error) {
      setForgotErr(error);
    } else {
      setForgotSent(true);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPass) { setPassErr("Current password is required."); return; }
    if (newPass.length < 8) { setPassErr("New password must be at least 8 characters."); return; }
    if (newPass !== confPass) { setPassErr("Passwords do not match."); return; }
    if (newPass === oldPass) { setPassErr("New password must be different from current password."); return; }
    setPassErr("");
    setPassChanging(true);
    // Neon Auth checks the current password itself (returns "Current password is incorrect.").
    const { error } = await updatePassword(newPass, oldPass);
    setPassChanging(false);
    if (error) {
      setPassErr(error);
    } else {
      setPassChanged(true);
      setOldPass(""); setNewPass(""); setConfPass("");
      toast.success("Password updated successfully!");
      setTimeout(() => setPassChanged(false), 5000);
    }
  };

  const handleForcedPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setForcedErr("");
    if (forcedNewPass.length < 8) { setForcedErr("Password must be at least 8 characters."); return; }
    if (forcedNewPass !== forcedConfPass) { setForcedErr("Passwords do not match."); return; }

    setForcedSubmitting(true);
    const { error: pwErr } = await updatePassword(forcedNewPass);
    if (pwErr) {
      setForcedErr(pwErr);
      setForcedSubmitting(false);
      return;
    }

    const { error: markErr } = await markPasswordChanged();
    if (markErr) {
      setForcedErr(markErr);
      setForcedSubmitting(false);
      return;
    }

    toast.success("Password changed successfully! Welcome to NASMED.");
    navigate("/member-dashboard");
  };

  if (authLoading) {
    return <LoadingScreen message="Checking your session..." size="medium" />;
  }

  // ── FORCED PASSWORD CHANGE MODAL ──
  if (user && mustChangePassword) {
    return (
      <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-nasmed-navy/90 backdrop-blur-sm px-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[440px] overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-br from-nasmed-navy to-nasmed-mid-blue p-7 text-center">
            <div className="text-4xl mb-3">🔐</div>
            <h2 className="font-heading text-white text-[22px] mb-1">Set Your New Password</h2>
            <p className="text-white/65 text-[13px]">
              Welcome, <strong className="text-white">{user.full_name || user.username}</strong>.<br />
              For security, you must set a personal password before continuing.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleForcedPasswordChange} className="p-8 flex flex-col gap-5">
            {forcedErr && (
              <div className="bg-red-500/10 text-red-600 py-2.5 px-3.5 rounded-lg text-[13px]">{forcedErr}</div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-nasmed-navy">New Password</label>
              <PasswordInput
                value={forcedNewPass}
                onChange={e => setForcedNewPass(e.target.value)}
                placeholder="At least 8 characters"
                className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-nasmed-navy">Confirm New Password</label>
              <PasswordInput
                value={forcedConfPass}
                onChange={e => setForcedConfPass(e.target.value)}
                placeholder="Repeat your new password"
                className={`py-2.5 px-3.5 border-[1.5px] rounded-lg text-sm outline-none transition-colors ${
                  forcedConfPass && forcedNewPass !== forcedConfPass
                    ? "border-red-400 focus:border-red-500"
                    : "border-nasmed-gray-light focus:border-nasmed-mid-blue"
                }`}
                required
              />
              {forcedConfPass && forcedNewPass !== forcedConfPass && (
                <p className="text-[11px] text-red-500">Passwords do not match</p>
              )}
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-[12px] text-amber-800 leading-relaxed">
              Choose a strong password you haven't used before. You won't be able to access your dashboard until this is done.
            </div>

            <button
              type="submit"
              disabled={forcedSubmitting}
              className="bg-nasmed-green text-white border-none py-3 rounded-lg text-[15px] font-semibold cursor-pointer hover:bg-nasmed-green-light transition-all w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {forcedSubmitting ? "Saving..." : "Set Password & Continue →"}
            </button>

            <button
              type="button"
              onClick={() => signOut()}
              className="text-nasmed-text-muted text-sm hover:text-nasmed-navy bg-transparent border-none cursor-pointer text-center"
            >
              Sign out instead
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (user && !isAdmin) {
    return (
      <div>
        <PageHeader breadcrumb="HOME / MEMBER PORTAL" title="Member Portal" subtitle="Your NASMED member dashboard" />

        <div className="max-w-[1000px] mx-auto py-12 px-6">
          {/* Welcome bar */}
          <div className="bg-gradient-to-br from-nasmed-navy to-nasmed-mid-blue rounded-2xl p-8 flex flex-wrap items-center justify-between gap-5 mb-8">
            <div>
              <p className="text-white/60 text-[13px] mb-1">Welcome back,</p>
              <h2 className="text-white font-heading text-[26px] mb-1">{user.full_name || user.email}</h2>
              <p className="text-nasmed-green-light text-[13px] font-semibold">{user.position || user.membership_type || "Member"}</p>
              {user.member_number && (
                <p className="text-white/50 text-[12px] mt-0.5">{user.member_number}</p>
              )}
            </div>
            {isAdmin && (
              <Link to="/admin" className="bg-nasmed-green text-white py-2.5 px-5 rounded-lg text-[13px] font-semibold hover:bg-nasmed-green-light">
                Go to Admin Panel →
              </Link>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
            <div className="bg-white rounded-xl p-6 shadow-sm border-t-4 border-nasmed-green">
              <div className="text-2xl mb-2">📚</div>
              <div className="font-heading text-2xl font-bold text-nasmed-navy">{publications.length}</div>
              <div className="text-sm text-nasmed-text-muted">Publications Available</div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border-t-4 border-nasmed-mid-blue">
              <div className="text-2xl mb-2">👥</div>
              <div className="font-heading text-2xl font-bold text-nasmed-navy">Active</div>
              <div className="text-sm text-nasmed-text-muted">Membership Status</div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border-t-4 border-amber-500">
              <div className="text-2xl mb-2">🎓</div>
              <div className="font-heading text-2xl font-bold text-nasmed-navy">CPD</div>
              <div className="text-sm text-nasmed-text-muted">Credits Available</div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
            <div className="bg-white rounded-[14px] p-6 shadow-sm">
              <h3 className="font-heading text-lg text-nasmed-navy mb-4">Quick Links</h3>
              <div className="flex flex-col gap-2.5">
                {[
                  { to: "/publications", icon: "📰", label: "Access NASMED Publications" },
                  { to: "/store", icon: "🛒", label: "Visit Member Store" },
                  { to: "/membership", icon: "👥", label: "Membership Benefits" },
                  { to: "/news", icon: "📅", label: "Upcoming Events" },
                ].map(l => (
                  <Link key={l.to} to={l.to} className="flex items-center gap-2.5 py-2.5 px-3.5 bg-nasmed-off-white rounded-lg no-underline text-nasmed-navy text-[13px] font-medium hover:bg-nasmed-gray-light">
                    {l.icon} <span>{l.label}</span>
                  </Link>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-[14px] p-6 shadow-sm">
              <h3 className="font-heading text-lg text-nasmed-navy mb-4">Recent Publications</h3>
              {loadingPubs ? (
                <div className="flex justify-center py-4">
                  <div className="w-6 h-6 border-3 border-nasmed-green border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : publications.length > 0 ? (
                <div className="space-y-3">
                  {publications.map(pub => (
                    <div key={pub.id} className="flex items-center justify-between py-2 border-b border-nasmed-gray-light/50">
                      <div>
                        <div className="text-sm font-medium text-nasmed-navy">{pub.title}</div>
                        <div className="text-xs text-nasmed-text-muted">{pub.type}</div>
                      </div>
                      <span className="text-xs text-nasmed-text-muted">{pub.downloads} ↓</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-nasmed-text-muted text-sm">No publications available.</p>
              )}
            </div>
          </div>

          {/* Change Password */}
          <div className="bg-white rounded-[14px] p-8 shadow-sm border border-nasmed-gray-light">
            <div className="flex items-center gap-3 mb-1.5">
              <h3 className="font-heading text-xl text-nasmed-navy">Change Password</h3>
              {passChanged && (
                <span className="text-[12px] font-semibold text-nasmed-green bg-nasmed-green/10 px-3 py-1 rounded-full">
                  ✓ Password updated
                </span>
              )}
            </div>
            <p className="text-nasmed-text-muted text-[13px] mb-6">
              Enter your current password to set a new one. Must be at least 8 characters.
            </p>

            <div className="flex flex-col gap-4 max-w-[520px]">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-nasmed-navy">Current Password</label>
                <PasswordInput
                  value={oldPass}
                  onChange={e => { setOldPass(e.target.value); setPassErr(""); }}
                  placeholder="Your current password"
                  disabled={passChanging}
                  className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue disabled:opacity-50"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-nasmed-navy">New Password</label>
                <PasswordInput
                  value={newPass}
                  onChange={e => { setNewPass(e.target.value); setPassErr(""); }}
                  placeholder="Min 8 characters"
                  disabled={passChanging}
                  className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue disabled:opacity-50"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-nasmed-navy">Confirm New Password</label>
                <PasswordInput
                  value={confPass}
                  onChange={e => { setConfPass(e.target.value); setPassErr(""); }}
                  placeholder="Repeat new password"
                  disabled={passChanging}
                  className={`py-2.5 px-3.5 border-[1.5px] rounded-lg text-sm outline-none transition-colors disabled:opacity-50 ${
                    confPass && newPass !== confPass
                      ? "border-red-400 focus:border-red-500"
                      : "border-nasmed-gray-light focus:border-nasmed-mid-blue"
                  }`}
                />
                {confPass && newPass !== confPass && (
                  <p className="text-[11px] text-red-500">Passwords do not match</p>
                )}
              </div>
            </div>

            {passErr && (
              <div className="bg-red-500/10 text-red-600 text-[13px] py-2.5 px-3.5 rounded-lg mt-4 max-w-[520px]">
                {passErr}
              </div>
            )}

            <button
              onClick={handleChangePassword}
              disabled={passChanging || !oldPass || newPass.length < 8 || newPass !== confPass}
              className="bg-nasmed-green text-white border-none py-3 px-8 rounded-lg text-[15px] font-semibold cursor-pointer hover:bg-nasmed-green-light mt-5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {passChanging ? "Verifying & Updating…" : "Update Password"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader breadcrumb="HOME / MEMBER PORTAL" title="Member Portal" subtitle="Sign in to access your NASMED member dashboard" />

      <div className="flex items-start justify-center py-16 px-6 gap-8 flex-wrap max-w-[900px] mx-auto">
        {/* Login card */}
        <div className="bg-white rounded-2xl p-10 w-full max-w-[440px] shadow-xl flex-shrink-0">
          <div className="text-center mb-8">
            <img src={logo} alt="NASMED" className="w-20 h-20 rounded-full object-cover border-[3px] border-nasmed-green-light mx-auto mb-4" />
            <h2 className="font-heading text-nasmed-navy text-[26px] mb-1.5">
              {signupMode ? "Create Account" : forgotMode ? "Reset Password" : "Member Login"}
            </h2>
            <p className="text-nasmed-text-muted text-sm">
              {signupMode
                ? "Create your NASMED member portal account"
                : forgotMode ? "Enter your registered email to receive a reset link" : "Enter your NASMED credentials to access your portal"}
            </p>
          </div>

          {/* ── CREATE ACCOUNT MODE ── */}
          {signupMode ? (
            <form onSubmit={handleSignUp} className="flex flex-col gap-4">
              {suErr && (
                <div className="bg-red-500/10 text-red-600 py-2.5 px-3.5 rounded-lg text-[13px]">{suErr}</div>
              )}
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-nasmed-navy">Full Name</label>
                <input
                  type="text"
                  value={suName}
                  onChange={e => setSuName(e.target.value)}
                  placeholder="e.g. Dr. Ada Okafor"
                  autoComplete="name"
                  className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-nasmed-navy">Email</label>
                <input
                  type="email"
                  value={suEmail}
                  onChange={e => setSuEmail(e.target.value)}
                  placeholder="your@email.com"
                  autoComplete="email"
                  className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-nasmed-navy">Password</label>
                <PasswordInput
                  value={suPass}
                  onChange={e => setSuPass(e.target.value)}
                  placeholder="Min 8 characters"
                  autoComplete="new-password"
                  className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-nasmed-navy">Confirm Password</label>
                <PasswordInput
                  value={suConf}
                  onChange={e => setSuConf(e.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={suSubmitting}
                className="bg-nasmed-green text-white border-none py-3 rounded-lg text-[15px] font-semibold cursor-pointer hover:bg-nasmed-green-light transition-all w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {suSubmitting ? "Creating account..." : "Create Account →"}
              </button>
              <p className="text-center text-sm text-nasmed-text-muted">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => { setSignupMode(false); setSuErr(""); }}
                  className="text-nasmed-mid-blue font-semibold hover:underline bg-transparent border-none cursor-pointer text-sm"
                >
                  Sign in
                </button>
              </p>
            </form>
          ) : forgotMode ? (
            forgotSent ? (
              <div className="text-center">
                <div className="text-5xl mb-4">📧</div>
                <h3 className="font-heading text-nasmed-navy text-lg mb-2">Check your inbox</h3>
                <p className="text-nasmed-text-muted text-[13px] leading-relaxed mb-6">
                  We've sent a password reset link to <strong>{forgotEmail}</strong>. Click the link in the email to set a new password.
                </p>
                <p className="text-[12px] text-nasmed-text-muted mb-5">Didn't receive it? Check your spam folder or try again.</p>
                <button
                  onClick={() => { setForgotMode(false); setForgotSent(false); setForgotEmail(""); setForgotErr(""); }}
                  className="text-nasmed-mid-blue text-sm font-semibold hover:underline bg-transparent border-none cursor-pointer"
                >
                  ← Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="flex flex-col gap-4">
                {forgotErr && (
                  <div className="bg-red-500/10 text-red-600 py-2.5 px-3.5 rounded-lg text-[13px]">{forgotErr}</div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-semibold text-nasmed-navy">Registered Email</label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotSubmitting}
                  className="bg-nasmed-green text-white border-none py-3 rounded-lg text-[15px] font-semibold cursor-pointer hover:bg-nasmed-green-light transition-all w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {forgotSubmitting ? "Sending..." : "Send Reset Link →"}
                </button>
                <button
                  type="button"
                  onClick={() => { setForgotMode(false); setForgotErr(""); }}
                  className="text-nasmed-text-muted text-sm hover:text-nasmed-navy bg-transparent border-none cursor-pointer text-center"
                >
                  ← Back to Sign In
                </button>
              </form>
            )
          ) : (
            /* ── LOGIN MODE ── */
            <>
              {loginErr && (
                <div className="bg-red-500/10 text-red-600 py-2.5 px-3.5 rounded-lg text-[13px] mb-4">
                  {loginErr}
                </div>
              )}
              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-semibold text-nasmed-navy">Username or Email</label>
                  <input
                    type="text"
                    value={credential}
                    onChange={e => setCredential(e.target.value)}
                    placeholder="firstname.lastname or your@email.com"
                    className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue"
                    required
                  />
                  <p className="text-[11px] text-nasmed-text-muted">e.g. <span className="font-mono">olatunde.makanju</span> or your registered email</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-semibold text-nasmed-navy">Password</label>
                    <button
                      type="button"
                      onClick={() => { setForgotMode(true); setForgotEmail(""); setLoginErr(""); }}
                      className="text-[12px] text-nasmed-mid-blue hover:underline bg-transparent border-none cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <PasswordInput
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="py-2.5 px-3.5 border-[1.5px] border-nasmed-gray-light rounded-lg text-sm outline-none focus:border-nasmed-mid-blue"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-nasmed-green text-white border-none py-3 rounded-lg text-[15px] font-semibold cursor-pointer hover:bg-nasmed-green-light transition-all w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? "Signing in..." : "Sign In →"}
                </button>
              </form>
              <p className="text-center text-sm text-nasmed-text-muted mt-5">
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => { setSignupMode(true); setLoginErr(""); setSuEmail(credential.includes("@") ? credential : ""); }}
                  className="text-nasmed-mid-blue font-semibold hover:underline bg-transparent border-none cursor-pointer text-sm"
                >
                  Create account
                </button>
              </p>
              <p className="text-center text-xs text-nasmed-text-muted mt-3">
                If you do not have your login details, please use the forgot password option or contact the NASMED secretariat.
              </p>
            </>
          )}
        </div>

        {/* Info card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 flex-1 min-w-[320px]">
          <h3 className="font-heading text-nasmed-navy text-lg mb-4">Member Benefits</h3>
          <div className="space-y-4">
            {[
              { icon: "📚", title: "Publications", desc: "Access exclusive research journals and guidelines" },
              { icon: "🎓", title: "CPD Credits", desc: "Earn continuing professional development credits" },
              { icon: "👥", title: "Networking", desc: "Connect with sports medicine professionals" },
              { icon: "🏆", title: "Events", desc: "Attend conferences, workshops and seminars" },
            ].map(item => (
              <div key={item.title} className="flex items-start gap-4 p-3 bg-nasmed-off-white rounded-lg">
                <span className="text-2xl">{item.icon}</span>
                <div>
                  <div className="font-semibold text-nasmed-navy text-sm">{item.title}</div>
                  <div className="text-xs text-nasmed-text-muted">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
