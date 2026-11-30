
export function normalizeMembershipNumber(value) {
  return String(value ?? "").trim().toUpperCase();
}

export function compareMembershipNumbers(a, b) {
  const numberA = normalizeMembershipNumber(a?.membership_number);
  const numberB = normalizeMembershipNumber(b?.membership_number);

  if (!numberA && numberB) return 1;
  if (numberA && !numberB) return -1;
  if (!numberA && !numberB) return 0;

  return numberA.localeCompare(numberB, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export function getIncludedEntries(entries = []) {
  return entries.filter((entry) => entry.is_included);
}

export function getRemovedEntries(entries = []) {
  return entries.filter((entry) => !entry.is_included);
}

export function getEntryLabel(entry) {
  if (entry?.entry_type === "Branch") return "Branch Membership";
  if (entry?.entry_type === "Independent Split") return "Independent Split";
  return "Membership";
}

export function isBranchEntry(entry) {
  return entry?.entry_type === "Branch" && Boolean(entry?.branch_id);
}

export function isSplitEntry(entry) {
  return entry?.entry_type === "Independent Split";
}

export function isIndependentEntry(entry) {
  return (
    entry?.entry_type === "Membership" ||
    entry?.entry_type === "Independent Split"
  ) && !(
    entry?.entry_type === "Membership" && entry?.branch_id
  );
}

export function getDuplicateMembershipNumbers(entries = []) {
  const groups = new Map();

  for (const entry of entries) {
    if (!entry.is_included) continue;

    const number = normalizeMembershipNumber(entry.membership_number);
    if (!number) continue;

    const matches = groups.get(number) ?? [];
    matches.push(entry);
    groups.set(number, matches);
  }

  return new Map(
    [...groups.entries()].filter(([, matches]) => matches.length > 1),
  );
}

export function getEntryReviewIssues(entries = []) {
  const included = getIncludedEntries(entries);
  const duplicates = getDuplicateMembershipNumbers(included);
  const issuesByEntryId = new Map();

  for (const entry of included) {
    const issues = [];
    const number = normalizeMembershipNumber(entry.membership_number);

    if (!number) {
      issues.push("Missing membership number");
    } else if (!/^[A-Z0-9]+$/.test(number)) {
      issues.push("Invalid membership number");
    }

    if (number && duplicates.has(number)) {
      const conflictingEntries = duplicates.get(number);
      const otherNames = conflictingEntries
        .filter((item) => item.id !== entry.id)
        .map((item) => item.head_name || item.membership?.membership_id || "Another entry");

      issues.push(`Duplicate number: ${number} — also used by ${otherNames.join(", ")}`);
    }

    const hasHead = (entry.assignments ?? []).some(
      (assignment) => assignment.is_head,
    );

    if (!hasHead) {
      issues.push("Head designation needs review");
    }

    if (isBranchEntry(entry) && !entry.parent_entry_id) {
      issues.push("Branch has no parent membership");
    }

    if (
      isBranchEntry(entry) &&
      entry.parent_entry_id &&
      !entries.some((item) => item.id === entry.parent_entry_id)
    ) {
      issues.push("Branch parent is missing from this register");
    }

    issuesByEntryId.set(entry.id, issues);
  }

  return issuesByEntryId;
}

export function entryNeedsHeadReview(entry) {
  if (!entry?.is_included) return false;

  return !(entry.assignments ?? []).some(
    (assignment) => assignment.is_head,
  );
}

export function getRegisterSummary(entries = []) {
  const included = getIncludedEntries(entries);
  const removed = getRemovedEntries(entries);
  const issuesByEntryId = getEntryReviewIssues(entries);

  const entriesNeedingReview = included.filter(
    (entry) => (issuesByEntryId.get(entry.id) ?? []).length > 0,
  );

  return {
    total: included.length,
    removed: removed.length,
    people: included.reduce(
      (count, entry) => count + (entry.assignments?.length ?? 0),
      0,
    ),
    needsHeadReview: included.filter(entryNeedsHeadReview).length,
    entriesNeedingReview: entriesNeedingReview.length,
    duplicateNumbers: getDuplicateMembershipNumbers(included),
    issuesByEntryId,
  };
}

/**
 * Builds the visual/order structure:
 *
 * - Main membership and its branches form one inseparable group.
 * - An intentionally split branch is an independent entry.
 * - Removed entries remain in the register but follow included entries.
 */

export function makeRegisterGroups(entries = []) {
  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  const groups = [];
  const groupByRoot = new Map();
  const assigned = new Set();

  for (const entry of entries) {
    if (assigned.has(entry.id)) continue;

    if (isBranchEntry(entry) && entry.parent_entry_id) {
      const parent = entryById.get(entry.parent_entry_id);

      if (parent && !isSplitEntry(parent)) {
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
          String(
            a.suffix ?? a.branch?.suffix ?? ""
          ).localeCompare(
            String(
              b.suffix ?? b.branch?.suffix ?? ""
            ),
            undefined,
            { numeric: true, sensitivity: "base" },
          ),
        ),
    ];
  }

  return groups;
}


/**
 * The single source of truth for automatic numbering after reordering.
 * Branch numbers are derived from their parent and suffix.
 */

export function buildOrderedEntries(entries = []) {
  const groups = makeRegisterGroups(entries);

  const includedGroups = groups.filter((group) =>
    group.entries.some((entry) => entry.is_included),
  );

  const removedGroups = groups.filter((group) =>
    group.entries.every((entry) => !entry.is_included),
  );

  const orderedGroups = [...includedGroups, ...removedGroups];
  const result = [];
  let nextNumber = 0;
  let sortOrder = 1;

  for (const group of orderedGroups) {
    const root = group.entries.find((entry) => entry.id === group.key);

    if (!root) {
      throw new Error("A register group is missing its main entry.");
    }

    const rootIncluded = root.is_included;
    let rootNumber = normalizeMembershipNumber(root.membership_number);

    if (rootIncluded) {
      nextNumber += 1;
      rootNumber = String(nextNumber);
    }

    result.push({
      ...root,
      membership_number: rootNumber,
      sort_order: sortOrder++,
    });

    for (const child of group.entries) {
      if (child.id === root.id) continue;

      if (isBranchEntry(child)) {
        if (!child.parent_entry_id || child.parent_entry_id !== root.id) {
          throw new Error(
            `Branch ${child.membership_id ?? child.id} is detached from its parent.`,
          );
        }

        const suffix = String(
          child.suffix ?? child.branch?.suffix ?? ""
        ).trim().toUpperCase();

        if (!suffix) {
          throw new Error(
            `Branch ${child.membership_id ?? child.id} has no suffix. Check its branch relationship in the register data.`,
          );
        }

        result.push({
          ...child,
          membership_number: rootIncluded
            ? `${rootNumber}${suffix}`
            : normalizeMembershipNumber(child.membership_number),
          sort_order: sortOrder++,
        });

        continue;
      }

      throw new Error(
        `Unexpected entry inside the group for ${root.membership_id ?? root.id}.`,
      );
    }
  }

  return result;
}

