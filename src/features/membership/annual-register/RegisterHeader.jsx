
import { useAuth } from "../../auth/AuthContext";
import { getRegisterSummary } from "./annualRegisterUtils";
import {
  AlertCircle,
  LockKeyhole,
  ClipboardList,
  Users,
  CalendarDays,
  CheckCircle2,
} from "lucide-react";

export default function RegisterHeader({
  register,
  entries = [],
  working = false,
  onStatusChange,
  onFinalise,
}) {
  const { role, permissions } = useAuth();

  if (!register) return null;

  const isFellowshipLeader = role === "Fellowship Leader";
  const canManageRegister =
    !isFellowshipLeader && permissions.canWrite("membership");

  const summary = getRegisterSummary(entries);
  const isFinalised = register.status === "Finalised";

  const statusStyles = {
    Draft: "bg-[var(--accent-light)] text-[var(--accent-dark)] border-[var(--accent-border)]",
    "Under Review":
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900",
    Finalised:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900",
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e7e5e9] bg-white dark:border-[#303036] dark:bg-[#1c1c20]">
      {/* Compact register heading */}
      <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words text-lg font-bold tracking-tight text-[#202124] dark:text-[#f1f1ec]">
              {register.name}
            </h1>

            <span className="shrink-0 rounded-md bg-[#f2f1f3] px-2 py-1 font-mono text-xs font-semibold tabular-nums text-[#55535d] dark:bg-[#302f35] dark:text-[#d0cdd6]">
              {register.register_year}
            </span>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyles[register.status] || statusStyles.Draft}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {register.status}
            </span>
          </div>

          {register.notes ? (
            <p className="mt-1.5 max-w-2xl text-xs leading-5 text-[#777984] dark:text-[#a5a59d]">
              {register.notes}
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#929098] dark:text-[#92919b]">
              Annual membership register
            </p>
          )}
        </div>

        {/* Actions */}
        {canManageRegister && !isFinalised && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {register.status === "Draft" && (
              <button
                type="button"
                disabled={working || !onStatusChange}
                onClick={() => onStatusChange?.("Under Review")}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle2 size={14} />
                Submit for review
              </button>
            )}

            {register.status === "Under Review" && (
              <>
                <button
                  type="button"
                  disabled={working || !onStatusChange}
                  onClick={() => onStatusChange?.("Draft")}
                  className="inline-flex h-9 items-center rounded-lg border border-[#e5e3e8] bg-white px-3.5 text-xs font-semibold text-[#55535d] transition hover:bg-[#f7f6f8] disabled:opacity-50 dark:border-[#393840] dark:bg-[#25242a] dark:text-[#dedbe5] dark:hover:bg-[#302e36]"
                >
                  Return to draft
                </button>

                <button
                  type="button"
                  disabled={
                    working ||
                    summary.entriesNeedingReview > 0 ||
                    !onFinalise
                  }
                  onClick={onFinalise}
                  className="inline-flex h-9 items-center rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {working ? "Finalising..." : "Finalise register"}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Compact statistics */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#eeecf0] border-t border-[#eeecf0] sm:grid-cols-4 sm:divide-y-0 dark:divide-[#35343b] dark:border-[#35343b]">
        <CompactStat
          label="Included"
          value={summary.total}
          icon={ClipboardList}
        />

        <CompactStat
          label="People"
          value={summary.people}
          icon={Users}
        />

        <CompactStat
          label="Removed"
          value={summary.removed}
          icon={CalendarDays}
        />

        <CompactStat
          label="Needs review"
          value={summary.entriesNeedingReview}
          icon={AlertCircle}
          warning={summary.entriesNeedingReview > 0}
        />
      </div>

      {/* Review warning */}
      {summary.entriesNeedingReview > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-t border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <p>
            {summary.entriesNeedingReview} included{" "}
            {summary.entriesNeedingReview === 1 ? "entry needs" : "entries need"}{" "}
            review. Check membership numbers and head designations before
            submitting or finalising.
          </p>
        </div>
      )}

      {isFinalised && (
        <div className="flex items-center gap-2 border-t border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-300">
          <LockKeyhole size={14} />
          This register is finalised and read-only.
        </div>
      )}

      {!canManageRegister && !isFinalised && (
        <div className="border-t border-[#e7e5e9] bg-[#f8f8f9] px-4 py-3 text-xs text-[#777984] dark:border-[#35343b] dark:bg-[#25242a] dark:text-[#aaa8b2]">
          You have read-only access to this annual register.
        </div>
      )}
    </section>
  );
}

function CompactStat({ label, value, icon: Icon, warning = false }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 px-4 py-3">
      <Icon
        size={15}
        className={
          warning
            ? "shrink-0 text-amber-600 dark:text-amber-400"
            : "shrink-0 text-[#99969f] dark:text-[#aaa8b2]"
        }
      />

      <div className="flex min-w-0 items-baseline gap-2">
        <span
          className={`text-base font-bold tabular-nums ${
            warning
              ? "text-amber-700 dark:text-amber-300"
              : "text-[#29272e] dark:text-[#f0edf4]"
          }`}
        >
          {value}
        </span>

        <span className="truncate text-[11px] text-[#85828c] dark:text-[#aaa8b2]">
          {label}
        </span>
      </div>
    </div>
  );
}
