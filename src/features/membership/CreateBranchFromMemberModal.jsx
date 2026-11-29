
import { useMemo, useState } from "react";
import { GitBranch, X } from "lucide-react";
import { createBranchFromMember } from "../../services/membershipService";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#e5e5e7] dark:border-[#41423c] bg-white dark:bg-[#20211f] px-3 py-2.5 text-[13px] text-[#202127] dark:text-[#f1f1ec] outline-none transition placeholder:text-[#a0a1a8] dark:placeholder:text-[#85867d] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10 disabled:cursor-not-allowed disabled:bg-[#f4f4f5] dark:disabled:bg-[#292a26]";

const labelClass =
  "block text-[12px] font-semibold text-[#53555e] dark:text-[#c5c5bb]";

export default function CreateBranchFromMemberModal({
  membership,
  members = [],
  branches = [],
  onClose,
  onCreated,
}) {
  const eligibleMembers = useMemo(
    () =>
      members
        .filter(
          (member) =>
            !member.branch_id &&
            member.id !== membership?.head_member_id &&
            !member.is_head,
        )
        .sort((a, b) => (a.name || "").localeCompare(b.name || "")),
    [members, membership?.head_member_id],
  );

  const usedSuffixes = useMemo(
    () =>
      new Set(
        branches.map((branch) =>
          String(branch.suffix || "")
            .trim()
            .toUpperCase(),
        ),
      ),
    [branches],
  );

  const firstAvailableSuffix = useMemo(() => {
    for (let code = 65; code <= 90; code += 1) {
      const candidate = String.fromCharCode(code);

      if (!usedSuffixes.has(candidate)) {
        return candidate;
      }
    }

    return "";
  }, [usedSuffixes]);

  const [memberId, setMemberId] = useState("");
  const [suffix, setSuffix] = useState(firstAvailableSuffix);
  const [branchName, setBranchName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!membership?.id) {
      setError("Membership record ID is missing.");
      return;
    }

    if (!memberId) {
      setError("Select the person to move into the branch.");
      return;
    }

    if (!/^[A-Z]$/.test(suffix)) {
      setError("Choose one unused uppercase letter from A to Z.");
      return;
    }

    if (usedSuffixes.has(suffix)) {
      setError(
        `Branch suffix ${suffix} has already been used for this membership.`,
      );
      return;
    }

    const selectedMember = eligibleMembers.find(
      (member) => member.id === memberId,
    );

    if (!selectedMember) {
      setError(
        "This person is no longer eligible. Refresh the membership and try again.",
      );
      return;
    }

    setSaving(true);

    try {
      await createBranchFromMember({
        membershipRowId: membership.id,
        memberId,
        suffix,
        branchName: branchName.trim() || null,
      });

      await onCreated?.();
    } catch (err) {
      setError(err.message || "Could not create the branch.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/45 dark:bg-black/65 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-branch-title"
        className="my-auto w-full max-w-lg overflow-hidden rounded-xl border border-[#ececed] dark:border-[#41423c] bg-white dark:bg-[#20211f] shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[#ececed] dark:border-[#41423c] px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent-dark)]">
              <GitBranch size={18} />
            </span>

            <div className="min-w-0">
              <h2
                id="create-branch-title"
                className="text-[16px] font-semibold text-[#202127] dark:text-[#f1f1ec]"
              >
                Create branch
              </h2>

              <p className="mt-1 text-[12px] leading-5 text-[#777984] dark:text-[#a5a59d]">
                Move one existing person from the main membership into a new
                branch. Their permanent Person ID and family relationships
                will be retained.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg border border-[#ececed] dark:border-[#41423c] p-2 text-[#53555e] dark:text-[#c5c5bb] hover:bg-[#f4f4f5] dark:hover:bg-[#363731] disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="rounded-xl border border-[#ececed] dark:border-[#41423c] bg-[#fafafa] dark:bg-[#292a26] p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#92939b] dark:text-[#a5a59d]">
              Parent membership
            </p>

            <p className="mt-1 text-[15px] font-bold text-[#202127] dark:text-[#f1f1ec]">
              {membership?.membership_number || "Number not assigned"}
            </p>

            <p className="mt-1 text-[11px] text-[#777984] dark:text-[#a5a59d]">
              New branch number: {membership?.membership_number || "—"}
              {suffix || "?"}
            </p>
          </div>

          <label className={labelClass}>
            Person to move into the branch *

            <select
              required
              value={memberId}
              onChange={(event) => setMemberId(event.target.value)}
              disabled={saving || eligibleMembers.length === 0}
              className={inputClass}
            >
              <option value="">Select a main-membership person</option>

              {eligibleMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} · {member.person_id || "No Person ID"}
                  {member.relationship_to_head
                    ? ` · ${member.relationship_to_head}`
                    : ""}
                </option>
              ))}
            </select>

            {eligibleMembers.length === 0 && (
              <span className="mt-1.5 block font-normal leading-5 text-[#aa382d] dark:text-[#f0a69b]">
                No eligible people are available. The current membership head
                and people already assigned to branches are excluded.
              </span>
            )}
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Branch suffix *

              <select
                required
                value={suffix}
                onChange={(event) => setSuffix(event.target.value)}
                disabled={saving}
                className={inputClass}
              >
                <option value="">Choose suffix</option>

                {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => (
                  <option
                    key={letter}
                    value={letter}
                    disabled={usedSuffixes.has(letter)}
                  >
                    {letter}
                    {usedSuffixes.has(letter) ? " (already used)" : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Branch name (optional)

              <input
                value={branchName}
                onChange={(event) => setBranchName(event.target.value)}
                maxLength={100}
                disabled={saving}
                placeholder="e.g. Joseph family"
                className={inputClass}
              />
            </label>
          </div>

          <div className="rounded-xl border border-[#e5e4df] dark:border-[#41423c] bg-[#f7f6f2] dark:bg-[#292a26] p-3 text-[11px] leading-5 text-[#686960] dark:text-[#c5c5bb]">
            This changes only the person's structural assignment. It does not
            create a new person, change the family relationship graph, or create
            a separate membership.
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-[12px] leading-5 text-red-700 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <footer className="flex flex-col-reverse gap-2 border-t border-[#ececed] dark:border-[#41423c] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-[#e5e5e7] dark:border-[#41423c] bg-white dark:bg-[#292a26] px-4 py-2.5 text-[12px] font-semibold text-[#53555e] dark:text-[#d0d0c8] hover:bg-[#f4f4f5] dark:hover:bg-[#363731] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving || !memberId || !suffix || eligibleMembers.length === 0
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-4 py-2.5 text-[12px] font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Creating branch..." : "Create branch"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
