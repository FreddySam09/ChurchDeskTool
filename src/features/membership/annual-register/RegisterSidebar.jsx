
import { Trash2, Archive, Plus, ChevronRight, Check, FilePlus2 } from "lucide-react";

function StatusBadge({ status }) {
  const styles = {
    Draft: "border-[var(--accent-border)] bg-[var(--accent-light)] text-[var(--accent-dark)]",
    "Under Review": "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
    Finalised: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
  };

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${styles[status] || "border-[#e5e5e7] bg-[#f4f3f5] text-[#777] dark:border-[#393840] dark:bg-[#29282e] dark:text-[#aaa8b2]"}`}>
      <span className="mr-1.5 inline-block h-1.5 w-1.5 self-center rounded-full bg-current" />
      {status || "Unknown"}
    </span>
  );
}

export default function RegisterSidebar({
  registers = [],
  selectedRegisterId,
  onSelect,
  onCreate,
  onDelete,
  loading = false,
  working = false,
}) {
  const canCreate = typeof onCreate === "function";
  const canDeleteDrafts = typeof onDelete === "function";

  return (
    <aside className="flex min-h-[360px] flex-col overflow-hidden rounded-[26px] border border-[#e7e5e9] bg-white shadow-sm dark:border-[#303036] dark:bg-[#1c1c20]">
      <div className="relative overflow-hidden border-b border-[#eeecf0] p-5 dark:border-[#35343b] sm:p-6">
        <div className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full border-[20px] border-[var(--accent)]/[0.07]" />

        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
              Archive
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.055em] text-[#171719] dark:text-[#f2f0f5]">
              Registers
            </h2>
            <p className="mt-1.5 text-xs text-[#898790] dark:text-[#aaa8b2]">
              {canCreate ? "Manage yearly membership records" : "View yearly membership records"}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-light)] text-[var(--accent-dark)]">
            <Archive size={19} />
          </div>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={onCreate}
            disabled={working}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-transparent bg-[var(--text-primary)] px-4 text-sm font-bold text-[var(--background)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} />
            Create new register
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 sm:p-4">
        {loading && registers.length === 0 ? (
          <p className="p-4 text-sm text-[#77777f] dark:text-[#aaa8b2]">Loading registers...</p>
        ) : registers.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-[var(--accent-light)] text-[var(--accent-dark)]">
              <FilePlus2 size={23} />
            </div>
            <h3 className="mt-4 font-display text-lg font-extrabold text-[#242228] dark:text-[#f0edf4]">
              No registers yet
            </h3>
            <p className="mt-1 text-xs leading-5 text-[#929098] dark:text-[#aaa8b2]">
              {canCreate ? "Create a draft to start preparing an annual register." : "There are no annual registers available to display."}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-2 pb-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#aaa8b0]">
                All years
              </p>
              <span className="rounded-full bg-[#f3f1f5] px-2 py-0.5 text-[10px] font-bold text-[#77737f] dark:bg-[#302e36] dark:text-[#c0bdc7]">
                {registers.length}
              </span>
            </div>

            {registers.map((register) => {
              const isSelected = register.id === selectedRegisterId;
              const canDelete = canDeleteDrafts && register.status === "Draft";

              return (
                <div
                  key={register.id}
                  className={`group overflow-hidden rounded-[20px] border transition ${
                    isSelected
                      ? "border-[var(--accent-border)] bg-[var(--accent-light)]"
                      : "border-transparent bg-white hover:border-[#e9e5ee] hover:bg-[#faf9fb] dark:bg-transparent dark:hover:border-[#3a3841] dark:hover:bg-[#25242a]"
                  }`}
                >
                  <div className="flex items-stretch">
                    <button
                      type="button"
                      onClick={() => onSelect(register.id)}
                      aria-current={isSelected ? "page" : undefined}
                      className="min-w-0 flex-1 p-3.5 text-left sm:p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className={`truncate text-sm font-bold ${isSelected ? "text-[var(--accent-dark)]" : "text-[#27252b] dark:text-[#eeeaf3]"}`}>
                          {register.name}
                        </p>
                        <span className={`font-display text-[27px] font-extrabold leading-none tracking-[-0.07em] ${isSelected ? "text-[var(--accent)]" : "text-[#c2bec8] dark:text-[#77737f]"}`}>
                          {register.register_year}
                        </span>
                      </div>

                      <p className="mt-2 text-[10px] text-[#929098] dark:text-[#aaa8b2]">
                        {register.created_at ? new Date(register.created_at).toLocaleDateString() : "Date unavailable"}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <StatusBadge status={register.status} />
                        {isSelected ? (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                            <Check size={13} />
                          </span>
                        ) : (
                          <ChevronRight size={15} className="text-[#c3c0c8] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                        )}
                      </div>
                    </button>

                    {canDelete && (
                      <div className="flex items-center pr-2">
                        <button
                          type="button"
                          title={`Delete draft ${register.name}`}
                          aria-label={`Delete draft ${register.name}`}
                          disabled={working}
                          onClick={(event) => {
                            event.stopPropagation();
                            onDelete(register);
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-[#aaa6b0] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="border-t border-[#eeecf0] bg-[#fbfafc] px-5 py-4 dark:border-[#35343b] dark:bg-[#19191d]">
        <p className="text-[10px] leading-5 text-[#929098] dark:text-[#aaa8b2]">
          Finalised registers are locked against further changes.
        </p>
      </div>
    </aside>
  );
}
