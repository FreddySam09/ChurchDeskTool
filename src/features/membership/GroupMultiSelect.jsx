
import { useEffect, useMemo, useState } from "react";
import { Check, Users, LoaderCircle } from "lucide-react";
import { getChurchGroups } from "../../services/membershipService";

export default function GroupMultiSelect({
  selectedIds = [],
  onChange,
  disabled = false,
}) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadGroups() {
      setLoading(true);
      setError("");

      try {
        const result = await getChurchGroups({ activeOnly: true });

        if (!cancelled) {
          const activeGroups = (Array.isArray(result) ? result : []).filter(
            (group) => group.group_status === "Active",
          );

          setGroups(activeGroups);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load fellowships and groups.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadGroups();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedGroups = useMemo(
    () => groups.filter((group) => selectedIds.includes(group.id)),
    [groups, selectedIds],
  );

  function toggleGroup(groupId) {
    if (disabled) return;

    const selected = selectedIds.includes(groupId);

    onChange?.(
      selected
        ? selectedIds.filter((id) => id !== groupId)
        : [...selectedIds, groupId],
    );
  }

  return (
    <section className="min-w-0 rounded-[15px] border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#1C1C1C] p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent-dark)]">
          <Users size={16} strokeWidth={1.7} />
        </span>

        <div className="min-w-0 flex-1">
          <h3 className="text-[13px] font-semibold text-[#292A26] dark:text-[#F1F1EC]">
            Fellowships & Groups
          </h3>
          <p className="mt-1 text-[11.5px] leading-5 text-[#85857E] dark:text-[#A5A59D]">
            Select every active fellowship or group this member belongs to.
          </p>
        </div>

        {!loading && !error && (
          <span className="shrink-0 rounded-full border border-[#E7E6E0] dark:border-transparent bg-[#F7F6F2] dark:bg-[#292929] px-2.5 py-1 text-[10px] font-medium tabular-nums text-[#777773] dark:text-[#C5C5BB]">
            {selectedGroups.length} selected
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#ECEBE5] dark:border-transparent bg-[#F8F7F4] dark:bg-[#292929] px-4 py-5 text-[12px] text-[#85857E] dark:text-[#A5A59D]">
          <LoaderCircle size={15} className="animate-spin" />
          Loading fellowships and groups...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-[12px] leading-5 text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5E4DE] dark:border-transparent bg-[#F8F7F4] dark:bg-[#292929] px-4 py-7 text-center">
          <Users
            size={21}
            strokeWidth={1.5}
            className="mx-auto mb-2 text-[#A5A49B] dark:text-[#85857E]"
          />
          <p className="text-[12px] font-medium text-[#55564F] dark:text-[#D0D0C7]">
            No active groups available
          </p>
          <p className="mt-1 text-[11px] text-[#929189] dark:text-[#92928A]">
            There are currently no active fellowships or groups to assign.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {groups.map((group) => {
              const selected = selectedIds.includes(group.id);

              return (
                <button
                  key={group.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() => toggleGroup(group.id)}
                  className={`group flex min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition duration-150 ${
                    selected
                      ? "border-[var(--accent-border)] bg-[var(--accent-light)] dark:border-transparent dark:bg-[#303030]"
                      : "border-[#E8E7E1] dark:border-transparent bg-white dark:bg-[#242424] hover:border-[#D7D6CF] dark:hover:border-transparent hover:bg-[#FAF9F6] dark:hover:bg-[#303030]"
                  } ${
                    disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-[5px] border transition ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white dark:border-[#A5A5A5] dark:bg-[#A5A5A5] dark:text-[#1C1C1C]"
                        : "border-[#D8D7D0] dark:border-transparent bg-white dark:bg-[#353535] text-transparent group-hover:border-[#B8B7AE] dark:group-hover:border-transparent"
                    }`}
                  >
                    {selected && <Check size={12} strokeWidth={2.5} />}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block break-words text-[12px] font-semibold ${
                        selected
                          ? "text-[var(--accent-dark)] dark:text-[#E5E5E5]"
                          : "text-[#383933] dark:text-[#E2E2DA]"
                      }`}
                    >
                      {group.name}
                    </span>

                    {group.description && (
                      <span className="mt-1 block break-words text-[11px] leading-[1.5] text-[#85857E] dark:text-[#A5A59D]">
                        {group.description}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-[#EFEEE9] dark:border-transparent pt-3">
            {selectedGroups.length > 0 ? (
              <>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#929189] dark:text-[#92928A]">
                  Selected groups
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {selectedGroups.map((group) => (
                    <span
                      key={group.id}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--accent-border)] dark:border-transparent bg-[var(--accent-light)] dark:bg-[#303030] px-2.5 py-1.5 text-[10.5px] font-medium text-[var(--accent-dark)] dark:text-[#E5E5E5]"
                    >
                      <Check size={11} strokeWidth={2.5} />
                      <span className="break-words">{group.name}</span>
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-[11px] text-[#929189] dark:text-[#92928A]">
                No fellowships or groups selected.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}