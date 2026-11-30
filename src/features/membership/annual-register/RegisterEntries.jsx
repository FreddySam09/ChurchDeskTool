
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  GripVertical,
  RotateCcw,
  Search,
  Split,
  Users,
  X,
  RefreshCw,
} from "lucide-react";

import {
  getIncludedEntries,
  getRemovedEntries,
  getEntryLabel,
  getEntryReviewIssues,
} from "./annualRegisterUtils";

function isBranchEntry(entry) {
  return Boolean(entry.branch_id) && entry.entry_type === "Branch";
}

function isSplitEntry(entry) {
  return entry.entry_type === "Independent Split";
}

function makeGroups(entries) {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const groups = [];
  const groupByRoot = new Map();
  const assigned = new Set();

  for (const entry of entries) {
    if (assigned.has(entry.id)) continue;

    if (isBranchEntry(entry) && entry.parent_entry_id) {
      const parent = byId.get(entry.parent_entry_id);

      if (parent) {
        let group = groupByRoot.get(parent.id);

        if (!group) {
          group = { key: parent.id, entries: [parent] };
          groupByRoot.set(parent.id, group);
          groups.push(group);
          assigned.add(parent.id);
        }

        if (!group.entries.some((item) => item.id === entry.id)) {
          group.entries.push(entry);
        }

        assigned.add(entry.id);
        continue;
      }
    }

    const group = { key: entry.id, entries: [entry] };
    groupByRoot.set(entry.id, group);
    groups.push(group);
    assigned.add(entry.id);
  }

  for (const group of groups) {
    const root = group.entries.find((item) => item.id === group.key);

    group.entries = [
      ...(root ? [root] : []),
      ...group.entries
        .filter((item) => item.id !== group.key)
        .sort((a, b) =>
          String(a.suffix || "").localeCompare(
            String(b.suffix || ""),
            undefined,
            { numeric: true },
          ),
        ),
    ];
  }

  return groups;
}

function flattenGroups(groups) {
  return groups.flatMap((group) => group.entries);
}

export default function RegisterEntries({
  entries = [],
  loading = false,
  working = false,
  readOnly = false,
  onResync,
  onToggleIncluded,
  onDesignateHead,
  onSplitBranch,
  onUndoSplit,
  onReorder,
  onNumberChange,
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Included");
  const [numberEdits, setNumberEdits] = useState({});
  const [draggedKey, setDraggedKey] = useState(null);

  const includedCount = getIncludedEntries(entries).length;
  const removedCount = getRemovedEntries(entries).length;

  useEffect(() => {
    setNumberEdits(
      Object.fromEntries(
        entries.map((entry) => [
          entry.id,
          String(entry.membership_number ?? ""),
        ]),
      ),
    );
  }, [entries]);

  const groups = useMemo(() => makeGroups(entries), [entries]);

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();

    return groups
      .map((group) => ({
        ...group,
        entries: group.entries.filter((entry) => {
          if (filter === "Included" && !entry.is_included) return false;
          if (filter === "Removed" && entry.is_included) return false;

          if (!query) return true;

          const searchable = [
            entry.membership_number,
            entry.membership?.membership_id,
            entry.head_name,
            entry.source_head_name,
            entry.suffix,
            ...(entry.assignments ?? []).map(
              (assignment) => assignment.member?.name,
            ),
            ...(entry.assignments ?? []).map(
              (assignment) => assignment.member?.person_id,
            ),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          return searchable.includes(query);
        }),
      }))
      .filter((group) => group.entries.length > 0);
  }, [groups, search, filter]);

  const reviewIssuesByEntryId = useMemo(
    () => getEntryReviewIssues(entries),
    [entries],
  );

  function moveGroup(groupKey, direction) {
    const currentIndex = groups.findIndex(
      (group) => group.key === groupKey,
    );
    const targetIndex = currentIndex + direction;

    if (
      currentIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= groups.length
    ) {
      return;
    }

    const next = [...groups];
    const [moved] = next.splice(currentIndex, 1);
    next.splice(targetIndex, 0, moved);

    onReorder?.(flattenGroups(next));
  }

  function dropOnGroup(targetKey) {
    if (!draggedKey || draggedKey === targetKey) return;

    const next = [...groups];
    const from = next.findIndex((group) => group.key === draggedKey);
    const to = next.findIndex((group) => group.key === targetKey);

    if (from < 0 || to < 0) return;

    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);

    setDraggedKey(null);
    onReorder?.(flattenGroups(next));
  }

  async function saveNumber(entry) {
    const value = String(numberEdits[entry.id] ?? "").trim();
    const current = String(entry.membership_number ?? "");

    if (!value || value === current) return;

    try {
      await onNumberChange?.(entry, value);
    } catch {
      setNumberEdits((state) => ({
        ...state,
        [entry.id]: current,
      }));
    }
  }

  const filterButton = (value, count) => (
    <button
      type="button"
      onClick={() => setFilter(value)}
      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
        filter === value
          ? "bg-[var(--accent-light)] text-[var(--accent-dark)]"
          : "text-[#77747f] hover:bg-[#f3f2f4] dark:text-[#aaa7b1] dark:hover:bg-[#29282f]"
      }`}
    >
      {value}
      <span className="rounded-md bg-black/[0.06] px-1.5 py-0.5 text-[10px] tabular-nums dark:bg-white/[0.08]">
        {count}
      </span>
    </button>
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e7e5e9] bg-white dark:border-[#34333a] dark:bg-[#1c1c20]">
      <div className="flex flex-col gap-3 border-b border-[#eeecf0] p-4 dark:border-[#35343b] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-[#27252b] dark:text-[#eeeaf3]">
            Register entries
          </h2>
          <p className="mt-1 text-xs text-[#898691] dark:text-[#aaa8b2]">
            Arrange households and review proposed membership numbers.
          </p>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={onResync}
            disabled={working}
            className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-lg border border-[#e7e5e9] px-3 text-xs font-semibold text-[#55525d] transition hover:bg-[#f7f6f8] disabled:opacity-50 dark:border-[#3b3942] dark:text-[#d0cdd6] dark:hover:bg-[#29282f] sm:self-auto"
          >
            <RefreshCw
              size={13}
              className={working ? "animate-spin" : ""}
            />
            Resync
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3 border-b border-[#eeecf0] p-3 dark:border-[#35343b] sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9995a0]"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search membership, number or person..."
            className="h-10 w-full rounded-lg border border-[#e8e5eb] bg-[#faf9fb] pl-9 pr-3 text-xs text-[#29272e] outline-none transition placeholder:text-[#aaa7b0] focus:border-[var(--accent)] dark:border-[#393740] dark:bg-[#25242a] dark:text-[#f0edf4]"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#f7f6f8] p-1 dark:bg-[#25242a]">
          {filterButton("Included", includedCount)}
          {filterButton("Removed", removedCount)}
          {filterButton("All", entries.length)}
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-40 items-center justify-center gap-2 text-xs text-[#898691]">
          <RefreshCw size={15} className="animate-spin" />
          Loading entries...
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="flex min-h-40 flex-col items-center justify-center px-5 text-center">
          <Users size={22} className="text-[#aaa6b0]" />
          <p className="mt-3 text-sm font-semibold text-[#55525d] dark:text-[#d0cdd6]">
            No entries found
          </p>
          <p className="mt-1 text-xs text-[#929098]">
            Try another search or filter.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#efedf1] dark:divide-[#34333a]">
          {filteredGroups.map((group) => {
            const groupIndex = groups.findIndex(
              (item) => item.key === group.key,
            );

            const root =
              group.entries.find((entry) => entry.id === group.key) ??
              group.entries[0];

            return (
              <div
                key={group.key}
                draggable={!readOnly && !working}
                onDragStart={() => setDraggedKey(group.key)}
                onDragEnd={() => setDraggedKey(null)}
                onDragOver={(event) => {
                  if (draggedKey && draggedKey !== group.key) {
                    event.preventDefault();
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  dropOnGroup(group.key);
                }}
                className={
                  draggedKey === group.key
                    ? "bg-[var(--accent-light)]"
                    : ""
                }
              >
                {group.entries.map((entry, index) => {
                  const isBranch = isBranchEntry(entry);
                  const isSplit = isSplitEntry(entry);
                  const isRemoved = !entry.is_included;
                  const issues =
                    reviewIssuesByEntryId.get(entry.id) ?? [];
                  const head = entry.head_name || "Head needs review";
                  const currentHead = (entry.assignments ?? []).find(
                    (assignment) => assignment.is_head,
                  );

                  return (
                    <div
                      key={entry.id}
                      className={`flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-start ${
                        isBranch ? "pl-8 sm:pl-12" : ""
                      } ${
                        isRemoved
                          ? "bg-[#faf9fa] opacity-75 dark:bg-[#202025]"
                          : "hover:bg-[#faf9fb] dark:hover:bg-[#222126]"
                      }`}
                    >
                      <div className="flex shrink-0 items-center gap-2 sm:w-28">
                        {!readOnly && !isBranch && (
                          <>
                            <span
                              className="cursor-grab text-[#aaa6b0]"
                              title="Drag to reorder household"
                            >
                              <GripVertical size={16} />
                            </span>
                            <div className="flex gap-0.5">
                              <button
                                type="button"
                                aria-label="Move household up"
                                disabled={working || groupIndex <= 0}
                                onClick={() => moveGroup(group.key, -1)}
                                className="rounded p-1 text-[#898691] hover:bg-[#f0eef2] disabled:opacity-25 dark:hover:bg-[#34313b]"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                aria-label="Move household down"
                                disabled={
                                  working ||
                                  groupIndex < 0 ||
                                  groupIndex >= groups.length - 1
                                }
                                onClick={() => moveGroup(group.key, 1)}
                                className="rounded p-1 text-[#898691] hover:bg-[#f0eef2] disabled:opacity-25 dark:hover:bg-[#34313b]"
                              >
                                <ArrowDown size={13} />
                              </button>
                            </div>
                          </>
                        )}
                        {isBranch && (
                          <span className="text-xs text-[#aaa6b0]">↳</span>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start">
                        <div className="w-24 shrink-0">
                          {readOnly ? (
                            <span className="inline-flex rounded-md bg-[#f4f3f5] px-2.5 py-1.5 text-xs font-bold tabular-nums text-[#38353e] dark:bg-[#29282f] dark:text-[#eeeaf3]">
                              {entry.membership_number || "—"}
                            </span>
                          ) : (
                            <input
                              aria-label={`Proposed number for ${head}`}
                              value={numberEdits[entry.id] ?? ""}
                              disabled={working || isRemoved}
                              onChange={(event) =>
                                setNumberEdits((state) => ({
                                  ...state,
                                  [entry.id]: event.target.value,
                                }))
                              }
                              onBlur={() => saveNumber(entry)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.currentTarget.blur();
                                }
                              }}
                              className="h-8 w-20 rounded-md border border-[#e7e5e9] bg-white px-2 text-xs font-bold tabular-nums text-[#38353e] outline-none focus:border-[var(--accent)] disabled:opacity-50 dark:border-[#3b3942] dark:bg-[#25242a] dark:text-[#eeeaf3]"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-sm font-semibold ${
                              isRemoved
                                ? "text-[#929098] line-through"
                                : "text-[#29272e] dark:text-[#eeeaf3]"
                            }`}>
                              {head}
                            </span>

                            <span className="rounded-md bg-[#f2f1f4] px-2 py-0.5 text-[10px] font-medium text-[#77747f] dark:bg-[#2b2931] dark:text-[#c0bdc7]">
                              {getEntryLabel(entry)}
                            </span>

                            {isRemoved && (
                              <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                                Removed
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-[11px] text-[#929098]">
                            {entry.membership?.membership_id ||
                              "Membership ID unavailable"}
                            {entry.suffix ? ` · Branch ${entry.suffix}` : ""}
                            {isBranch && root?.membership_number
                              ? ` · Branch of ${root.membership_number}`
                              : ""}
                            {isSplit
                              ? " · Will become independent after approval"
                              : ""}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {(entry.assignments ?? []).map((assignment) => (
                              <span
                                key={assignment.id}
                                className={`rounded-md border px-2 py-1 text-[10px] ${
                                  assignment.is_head
                                    ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                                    : "border-[#e9e7eb] bg-white text-[#77747f] dark:border-[#393740] dark:bg-[#29282f] dark:text-[#c0bdc7]"
                                }`}
                              >
                                {assignment.member?.name || "Unknown person"}
                                {assignment.is_head ? " · Head" : ""}
                              </span>
                            ))}
                          </div>

                          {issues.length > 0 && !isRemoved && (
                            <div className="mt-2 space-y-1">
                              {issues.map((issue) => (
                                <p
                                  key={issue}
                                  className="flex items-center gap-1.5 text-[10px] font-medium text-rose-600 dark:text-rose-400"
                                >
                                  <AlertCircle size={11} />
                                  {issue}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {!readOnly && (
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
                          {entry.assignments?.length > 0 && (
                            <HeadSelect
                              entry={entry}
                              currentHead={currentHead}
                              working={working}
                              onSelect={onDesignateHead}
                            />
                          )}

                          {isBranch && !isRemoved && (
                            <ActionButton
                              disabled={working}
                              onClick={() => onSplitBranch?.(entry)}
                              title="Split branch"
                            >
                              <Split size={12} />
                              Split
                            </ActionButton>
                          )}

                          {isSplit && (
                            <ActionButton
                              disabled={working}
                              onClick={() => onUndoSplit?.(entry)}
                              title="Undo branch split"
                            >
                              <RotateCcw size={12} />
                              Undo split
                            </ActionButton>
                          )}

                          <ActionButton
                            disabled={working}
                            danger={!isRemoved}
                            onClick={() =>
                              onToggleIncluded?.(entry, isRemoved)
                            }
                          >
                            {isRemoved ? (
                              <>
                                <RotateCcw size={12} />
                                Restore
                              </>
                            ) : (
                              <>
                                <X size={12} />
                                Remove
                              </>
                            )}
                          </ActionButton>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eeecf0] px-4 py-3 text-[10px] text-[#898691] dark:border-[#35343b]">
        <span>
          {includedCount} included · {removedCount} removed
        </span>
        <span>
          {working ? "Saving changes..." : "Branches move with their parent"}
        </span>
      </div>
    </section>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  danger = false,
  title,
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[10px] font-semibold transition disabled:opacity-40 ${
        danger
          ? "border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/30"
          : "border-[#e7e5e9] text-[#66636e] hover:bg-[#f7f6f8] dark:border-[#3b3942] dark:text-[#d0cdd6] dark:hover:bg-[#29282f]"
      }`}
    >
      {children}
    </button>
  );
}

function HeadSelect({ entry, currentHead, working, onSelect }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        disabled={working}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#e7e5e9] px-2.5 text-[10px] font-semibold text-[#66636e] hover:bg-[#f7f6f8] disabled:opacity-40 dark:border-[#3b3942] dark:text-[#d0cdd6] dark:hover:bg-[#29282f]"
      >
        <Users size={12} />
        {currentHead?.member?.name?.split(" ")[0] || "Set head"}
        <ChevronDown size={12} />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close head selector"
            className="fixed inset-0 z-20 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div className="absolute right-0 top-full z-30 mt-1 max-h-56 w-56 overflow-y-auto rounded-lg border border-[#e7e5e9] bg-white p-1 shadow-xl dark:border-[#403e47] dark:bg-[#242329]">
            {entry.assignments.map((assignment) => (
              <button
                key={assignment.id}
                type="button"
                disabled={working}
                onClick={async () => {
                  try {
                    await onSelect?.(entry, assignment.member_id);
                    setOpen(false);
                  } catch {
                    // The hook displays the operation error.
                  }
                }}
                className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-[#45424d] hover:bg-[var(--accent-light)] dark:text-[#dedbe5]"
              >
                <span className="truncate">
                  {assignment.member?.name || "Unknown person"}
                </span>
                {assignment.is_head && (
                  <Check size={13} className="shrink-0 text-emerald-600" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
