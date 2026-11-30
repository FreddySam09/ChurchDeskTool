
import {
  Activity,
  CalendarClock,
  FilePlus2,
  CheckCircle2,
  ShieldCheck,
  ListOrdered,
  Split,
  RefreshCw,
  ArrowRight,
  RotateCcw,
  CircleDot,
} from "lucide-react";

const EVENT_CONFIG = {
  DRAFT_CREATED: ["Draft created", FilePlus2],
  REGISTER_READY: ["Register prepared", CheckCircle2],
  SNAPSHOT_CREATED: ["Membership snapshot created", CalendarClock],
  STATUS_CHANGED: ["Register status changed", ShieldCheck],
  ENTRIES_REORDERED: ["Entries reordered", ListOrdered],
  BRANCH_SPLIT_IN_DRAFT: ["Branch marked for independent split", Split],
  DRAFT_RESYNCED: ["Draft resynced", RefreshCw],
  PROPOSED_NUMBER_CHANGED: ["Membership number changed", ArrowRight],
  BRANCH_SPLIT_UNDONE: ["Branch restored", RotateCcw],
};

export default function RegisterHistory({ history = [], loading = false }) {
  return (
    <section className="overflow-hidden rounded-[26px] border border-[#e7e5e9] bg-white shadow-sm dark:border-[#303036] dark:bg-[#1c1c20]">
      <div className="relative overflow-hidden border-b border-[#eeecf0] p-5 dark:border-[#35343b] sm:p-7">
        <div className="pointer-events-none absolute -right-8 -top-14 h-36 w-36 rounded-full border-[20px] border-[var(--accent)]/[0.06]" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-light)] text-[var(--accent-dark)]">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--accent)]">
              Register log
            </p>
            <h2 className="mt-0.5 font-display text-xl font-extrabold tracking-[-0.045em] text-[#171719] dark:text-[#f2f0f5] sm:text-2xl">
              Activity history
            </h2>
            <p className="mt-1 text-xs text-[#929098] dark:text-[#aaa8b2]">
              Recent recorded changes to this register.
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-7">
        {loading ? (
          <p className="text-sm text-[#77777f] dark:text-[#aaa8b2]">Loading activity...</p>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#e5e1e9] bg-[#fbfafc] px-5 py-10 text-center dark:border-[#393740] dark:bg-[#222127]">
            <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-[var(--accent-light)] text-[var(--accent-dark)]">
              <Activity size={23} />
            </div>
            <h3 className="mt-4 font-display text-lg font-extrabold text-[#242228] dark:text-[#f0edf4]">
              Nothing here just yet
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-[#929098] dark:text-[#aaa8b2]">
              Changes made to this register will appear here as a chronological activity log.
            </p>
          </div>
        ) : (
          <ol className="relative">
            {history.map((event, index) => {
              const [label, Icon] = EVENT_CONFIG[event.event_type] || [
                event.event_type || "Register activity",
                CircleDot,
              ];

              return (
                <li key={event.id} className="relative flex gap-4 pb-7 last:pb-0 sm:gap-5">
                  {index !== history.length - 1 && (
                    <span className="absolute bottom-0 left-5 top-11 w-px bg-[var(--accent-border)]" />
                  )}

                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-[15px] bg-[var(--accent-light)] text-[var(--accent-dark)]">
                    <Icon size={17} />
                  </div>

                  <div className="min-w-0 flex-1 rounded-2xl border border-[#eeecf0] bg-[#fdfcfd] p-4 transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-light)]/30 dark:border-[#35343b] dark:bg-[#222127] dark:hover:bg-[#292630]">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                      <h3 className="text-sm font-bold text-[#27252b] dark:text-[#eeeaf3]">
                        {label}
                      </h3>
                      <time className="shrink-0 text-[10px] text-[#a09da6] dark:text-[#96939f]">
                        {event.created_at
                          ? new Date(event.created_at).toLocaleString()
                          : "Time unavailable"}
                      </time>
                    </div>

                    {event.details && Object.keys(event.details).length > 0 && (
                      <details className="group mt-3 border-t border-[#eeecf0] pt-3 dark:border-[#393740]">
                        <summary className="cursor-pointer text-xs font-semibold text-[var(--accent-dark)]">
                          View event details
                        </summary>
                        <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#eae7ed] bg-[#f6f4f8] p-3 font-mono text-[11px] leading-5 text-[#5d5866] dark:border-[#393740] dark:bg-[#19181e] dark:text-[#c8c3d0]">
                          {JSON.stringify(event.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
