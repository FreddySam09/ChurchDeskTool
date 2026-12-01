
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Church,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";

import { useAuth } from "./AuthContext";
import { supabase } from "../../lib/supabase";
import { useTheme } from "../../context/ThemeContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { mode, toggleMode } = useTheme();

  const isDark = mode === "dark";

  const {
    user,
    loading: authLoading,
    signIn,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [forgotMode, setForgotMode] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      await signIn(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.message || "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!email.trim()) {
      setError("Enter your registered email address.");
      return;
    }

    setLoading(true);

    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/reset-password`,
          },
        );

      if (resetError) throw resetError;

      setNotice(
        "If an account exists for this email address, a password reset link will be sent.",
      );
    } catch (err) {
      setError(
        err.message || "Unable to send the reset email.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[var(--border-strong)] border-t-[var(--accent)]" />
          <p className="text-[13px] text-[var(--text-muted)]">
            Checking your session...
          </p>
        </div>
      </main>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--background)] px-5 py-10 text-[var(--text-primary)] transition-colors duration-300 sm:px-8">

      {/* Theme toggle */}
      <button
        type="button"
        onClick={toggleMode}
        aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
        title={`Switch to ${isDark ? "light" : "dark"} mode`}
        className="
          absolute right-5 top-5 z-50
          flex h-9 w-9 items-center justify-center
          rounded-xl border border-[var(--border)]
          bg-[var(--surface)] text-[var(--text-secondary)]
          shadow-sm transition-all duration-200
          hover:bg-[var(--surface-muted)]
          hover:text-[var(--text-primary)]
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-[var(--accent)]
          sm:right-7 sm:top-7
        "
      >
        {isDark ? (
          <Sun size={16} strokeWidth={1.8} />
        ) : (
          <Moon size={16} strokeWidth={1.8} />
        )}
      </button>

      {/* Subtle background details */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full border border-[var(--border-soft)] opacity-60"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-64 -left-40 h-[600px] w-[600px] rounded-full border border-[var(--border-soft)] opacity-50"
      />

      <div className="relative z-10 grid w-full max-w-[1000px] overflow-hidden rounded-[26px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_12px_45px_rgba(0,0,0,0.055)] lg:min-h-[610px] lg:grid-cols-[1fr_0.95fr]">

        {/* Brand panel */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-[#202124] p-10 text-white lg:flex xl:p-12">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 -top-28 h-[400px] w-[400px] rounded-full border border-white/[0.08]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-40 -left-32 h-[460px] w-[460px] rounded-full border border-white/[0.07]"
          />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/[0.09] ring-1 ring-white/10">
              <img
                src="/favicon.svg"
                alt="Church Desk"
                className="h-8 w-8 object-contain"
              />
            </div>

            <div>
              <p className="text-[16px] font-semibold tracking-tight">
                Church Desk
              </p>

              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[1.8px] text-white/45">
                Church Management
              </p>
            </div>
          </div>

          <div className="relative z-10 max-w-[390px] py-12">
            

            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[2.2px] text-[var(--accent)]">
              ECI ST. STEPHEN'S CHURCH
            </p>

            <h1 className="!text-white text-[38px] font-semibold leading-[1.16] tracking-[-1.5px] xl:text-[44px]">
              A Smart Way to
              <br />
              Manage your Church.
            </h1>

            <p className="mt-5 max-w-[340px] text-[14px] leading-7 text-white/55">
              One place to manage memberships, keep records,
              coordinate activities and stay connected with
              your church community.
            </p>

            <div className="mt-10 h-px w-16 bg-[var(--accent)]" />
          </div>

          <div className="relative z-10 flex items-center justify-between gap-4 text-[11px] text-white/40">
            <span>ECI St. Stephen's Church</span>
            <span>Church Desk</span>
          </div>
        </section>

        {/* Login panel */}
        <section className="flex min-w-0 flex-col justify-center px-6 py-10 sm:px-10 lg:px-12 xl:px-14">

          {/* Mobile branding */}
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#202124]">
              <img
                src="/favicon.svg"
                alt="Church Desk"
                className="h-8 w-8 object-contain"
              />
            </div>

            <div>
              <p className="text-[16px] font-semibold tracking-tight text-[var(--text-primary)]">
                Church Desk
              </p>

              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                ECI St. Stephen's Church
              </p>
            </div>
          </div>

          <div className="mb-8">
            {forgotMode ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setError("");
                    setNotice("");
                  }}
                  className="mb-7 inline-flex items-center gap-2 text-[12px] font-medium text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                >
                  <ArrowLeft size={14} />
                  Back to sign in
                </button>

                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--surface-muted)] text-[var(--text-secondary)]">
                  <LockKeyhole size={19} />
                </div>

                <h2 className="text-[25px] font-semibold tracking-[-0.7px] text-[var(--text-primary)]">
                  Reset your password
                </h2>

                <p className="mt-2 max-w-[340px] text-[13px] leading-6 text-[var(--text-muted)]">
                  Enter your registered email address and we'll
                  send you a link to reset your password.
                </p>
              </>
            ) : (
              <>
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--surface-muted)] text-[var(--text-secondary)]">
                  <ShieldCheck size={20} />
                </div>

                <h2 className="text-[27px] font-semibold tracking-[-0.9px] text-[var(--text-primary)]">
                  Welcome back.
                </h2>

                <p className="mt-2 text-[13px] leading-6 text-[var(--text-muted)]">
                  Sign in to access your church workspace.
                </p>
              </>
            )}
          </div>

          <form
            onSubmit={
              forgotMode
                ? handleForgotPassword
                : handleSubmit
            }
            className="space-y-5"
          >
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-[12px] font-semibold text-[var(--text-secondary)]"
              >
                Email address
              </label>

              <div className="group relative">
                <Mail
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] transition-colors group-focus-within:text-[var(--accent)]"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] py-[13px] pl-11 pr-4 text-[13px] text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10"
                />
              </div>
            </div>

            {/* Password */}
            {!forgotMode && (
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-[12px] font-semibold text-[var(--text-secondary)]"
                >
                  Password
                </label>

                <div className="group relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] transition-colors group-focus-within:text-[var(--accent)]"
                  />

                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] py-[13px] pl-11 pr-4 text-[13px] text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10"
                  />
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setError("");
                      setNotice("");
                    }}
                    className="text-[12px] font-semibold text-[var(--accent-dark)] transition hover:underline dark:text-[var(--accent)]"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>
            )}

            {/* Feedback */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-3 text-[12px] leading-5 text-[var(--danger)]"
              >
                {error}
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="rounded-xl border border-[var(--success-border)] bg-[var(--success-bg)] px-3.5 py-3 text-[12px] leading-5 text-[var(--success)]"
              >
                {notice}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-[13px] text-[13px] font-semibold text-[var(--text-inverse)] transition hover:brightness-[0.96] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                  Please wait...
                </span>
              ) : (
                <>
                  {forgotMode ? "Send reset link" : "Sign in"}

                  <ArrowRight
                    size={16}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </>
              )}
            </button>
          </form>

          <div className="mt-9 border-t border-[var(--border-soft)] pt-5">
            <div className="flex items-center justify-center gap-2 text-[11px] text-[var(--text-muted)]">
              <LockKeyhole size={12} />
              <span>Authorised church personnel only</span>
            </div>
          </div>
        </section>
      </div>

      <p className="absolute bottom-4 left-0 right-0 text-center text-[10px] text-[var(--text-muted)]">
        Church Desk · ECI St. Stephen's Church
      </p>
    </main>
  );
}
