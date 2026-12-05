
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import {
  getCarolOfferingsForVisits,
  postCarolOffering,
  saveCarolOffering,
  verifyCarolOffering,
} from "../../services/events/carolOfferingService";

const inputClass = `
  w-full rounded-lg border border-[var(--border)]
  bg-[var(--surface)] px-4 py-3 text-sm
  text-[var(--text-primary)] outline-none transition-colors
  placeholder:text-[var(--text-muted)]
  focus:border-[var(--accent)]
  focus:ring-2 focus:ring-[var(--accent-light)]
  disabled:cursor-not-allowed
  disabled:bg-[var(--surface-muted)]
  disabled:text-[var(--text-muted)]
`;

function formatAmount(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function formatDateTime(value) {
  if (!value) return "";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function statusStyle(status) {
  if (status === "Posted") {
    return "border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--text-secondary)]";
  }

  if (status === "Verified") {
    return "border-[var(--success)]/30 bg-[var(--success)]/10 text-[var(--success)]";
  }

  return "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400";
}

export default function CarolOfferingPanel({ visit }) {
  const [offering, setOffering] = useState(null);
  const [amount, setAmount] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOffering = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const records = await getCarolOfferingsForVisits([visit.id]);
      const record = records[0] ?? null;

      setOffering(record);
      setAmount(record ? String(record.amount) : "");
    } catch (err) {
      setError(err.message || "Unable to load the offering.");
    } finally {
      setLoading(false);
    }
  }, [visit.id]);

  useEffect(() => {
    loadOffering();
  }, [loadOffering]);

  const locked = Boolean(
    offering && offering.verification_status !== "Unverified",
  );

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const saved = await saveCarolOffering(visit.id, { amount });
      setOffering(saved);
      setAmount(String(saved.amount));
      setNotice("Offering saved.");
    } catch (err) {
      setError(err.message || "Unable to save the offering.");
    } finally {
      setSaving(false);
    }
  }

  async function handleVerify() {
    if (!offering?.id) return;

    if (
      !window.confirm(
        `Verify the offering of ${formatAmount(offering.amount)}?`,
      )
    ) {
      return;
    }

    setAction("verify");
    setError("");
    setNotice("");

    try {
      setOffering(await verifyCarolOffering(offering.id));
      setNotice("Offering verified.");
    } catch (err) {
      setError(err.message || "Unable to verify the offering.");
      await loadOffering();
    } finally {
      setAction("");
    }
  }

  async function handlePost() {
    if (!offering?.id) return;

    if (
      !window.confirm(
        `Mark ${formatAmount(offering.amount)} as posted? This does not automatically create a church finance entry.`,
      )
    ) {
      return;
    }

    setAction("post");
    setError("");
    setNotice("");

    try {
      setOffering(await postCarolOffering(offering.id));
      setNotice("Offering marked as posted.");
    } catch (err) {
      setError(err.message || "Unable to post the offering.");
      await loadOffering();
    } finally {
      setAction("");
    }
  }

  const busy = loading || saving || Boolean(action);

  return (
    <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors">
      {/* Collapsible header */}
      <button
        type="button"
        onClick={() => setExpanded((current) => !current)}
        className="
          flex w-full items-center justify-between gap-3
          px-4 py-3.5 text-left transition-colors
          hover:bg-[var(--surface-subtle)] sm:px-5
        "
        aria-expanded={expanded}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="
            flex size-10 shrink-0 items-center justify-center
            rounded-lg border border-[var(--border)]
            bg-[var(--surface-subtle)] text-[var(--text-secondary)]
          ">
            <CircleDollarSign size={19} strokeWidth={1.8} />
          </span>

          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[var(--text-primary)]">
              Offering
            </span>

            <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
              {loading
                ? "Loading offering…"
                : offering
                  ? formatAmount(offering.amount)
                  : "No offering recorded"}
            </span>
          </span>

          {offering && (
            <span
              className={`
                hidden rounded-md border px-2.5 py-1
                text-[11px] font-medium sm:inline-flex
                ${statusStyle(offering.verification_status)}
              `}
            >
              {offering.verification_status}
            </span>
          )}
        </span>

        <span className="flex shrink-0 items-center gap-2 text-[var(--text-muted)]">
          {loading ? (
            <RefreshCw size={16} className="animate-spin" />
          ) : expanded ? (
            <ChevronUp size={18} />
          ) : (
            <ChevronDown size={18} />
          )}
        </span>
      </button>

      {/* Expanded panel */}
      {expanded && (
        <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)]/50 p-4 sm:p-5">
          {loading ? (
            <div className="flex items-center gap-2 py-3 text-sm text-[var(--text-muted)]">
              <RefreshCw size={16} className="animate-spin" />
              Loading offering details…
            </div>
          ) : (
            <>
              {offering && (
                <div className="
                  mb-5 flex flex-wrap items-center justify-between
                  gap-3 rounded-lg border border-[var(--border)]
                  bg-[var(--surface)] p-4
                ">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-muted)]">
                      Recorded amount
                    </p>

                    <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
                      {formatAmount(offering.amount)}
                    </p>
                  </div>

                  <span
                    className={`
                      inline-flex rounded-md border px-2.5 py-1.5
                      text-xs font-medium
                      ${statusStyle(offering.verification_status)}
                    `}
                  >
                    {offering.verification_status}
                  </span>
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-[var(--text-primary)]">
                    Offering amount (₹)
                  </span>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="Enter amount (use 0 if none)"
                    disabled={locked || busy}
                    className={inputClass}
                  />

                  <span className="mt-1.5 block text-xs text-[var(--text-muted)]">
                    Enter 0 if the family did not give an offering.
                  </span>
                </label>

                {offering?.verified_at && (
                  <p className="text-xs text-[var(--text-muted)]">
                    Verified {formatDateTime(offering.verified_at)}
                  </p>
                )}

                {offering?.posted_at && (
                  <p className="text-xs text-[var(--text-muted)]">
                    Posted {formatDateTime(offering.posted_at)}
                  </p>
                )}

                {error && (
                  <p
                    role="alert"
                    className="
                      rounded-lg border border-[var(--danger)]/30
                      bg-[var(--danger)]/10 px-3.5 py-3
                      text-sm text-[var(--danger)]
                    "
                  >
                    {error}
                  </p>
                )}

                {notice && (
                  <p
                    role="status"
                    className="
                      rounded-lg border border-[var(--success)]/30
                      bg-[var(--success)]/10 px-3.5 py-3
                      text-sm text-[var(--success)]
                    "
                  >
                    {notice}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {!locked && (
                    <button
                      type="submit"
                      disabled={busy}
                      className="
                        rounded-lg bg-[var(--text-primary)]
                        px-4 py-2.5 text-sm font-medium
                        text-[var(--background)] transition
                        hover:opacity-85
                        disabled:cursor-not-allowed disabled:opacity-50
                      "
                    >
                      {saving ? "Saving…" : "Save amount"}
                    </button>
                  )}

                  {offering?.verification_status === "Unverified" && (
                    <button
                      type="button"
                      onClick={handleVerify}
                      disabled={busy}
                      className="
                        inline-flex items-center gap-2 rounded-lg
                        border border-[var(--success)]/30
                        bg-[var(--success)]/10 px-4 py-2.5
                        text-sm font-medium text-[var(--success)]
                        transition hover:bg-[var(--success)]/15
                        disabled:cursor-not-allowed disabled:opacity-50
                      "
                    >
                      <ShieldCheck size={16} />
                      {action === "verify" ? "Verifying…" : "Verify"}
                    </button>
                  )}

                  {offering?.verification_status === "Verified" && (
                    <button
                      type="button"
                      onClick={handlePost}
                      disabled={busy}
                      className="
                        inline-flex items-center gap-2 rounded-lg
                        bg-[var(--text-primary)] px-4 py-2.5
                        text-sm font-medium text-[var(--background)]
                        transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white
                        disabled:cursor-not-allowed disabled:opacity-50
                      "
                    >
                      <CheckCircle2 size={16} />
                      {action === "post" ? "Posting…" : "Mark as posted"}
                    </button>
                  )}

                  {offering?.verification_status === "Posted" && (
                    <span className="
                      inline-flex items-center gap-2 rounded-lg
                      border border-[var(--border)]
                      bg-[var(--surface-muted)] px-3 py-2.5
                      text-sm font-medium text-[var(--text-secondary)]
                    ">
                      <LockKeyhole size={15} />
                      Record locked
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={loadOffering}
                    disabled={busy}
                    className="
                      inline-flex items-center gap-2 rounded-lg
                      border border-[var(--border)] bg-[var(--surface)]
                      px-3 py-2.5 text-sm font-medium
                      text-[var(--text-secondary)] transition
                      hover:bg-[var(--surface-muted)]
                      disabled:cursor-not-allowed disabled:opacity-50
                    "
                  >
                    <RefreshCw size={14} />
                    Refresh
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}
    </section>
  );
}
