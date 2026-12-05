
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

import RegisterSidebar from "./RegisterSidebar";
import RegisterHeader from "./RegisterHeader";
import RegisterEntries from "./RegisterEntries";
import RegisterHistory from "./RegisterHistory";
import useAnnualRegister from "./useAnnualRegister";

export default function AnnualRegister() {
  const navigate = useNavigate();
  const { role, permissions } = useAuth();

  const isFellowshipLeader = role === "Fellowship Leader";
  const canManageRegister =
    !isFellowshipLeader && permissions.canWrite("membership");

  const {
    registers,
    selectedRegisterId,
    selectedRegister,
    entries,
    history,
    loading,
    working,
    error,
    setError,
    selectRegister,
    refresh,
    createDraft,
    changeStatus,
    toggleEntryIncluded,
    designateHead,
    splitBranch,
    reorderEntries,
    updateEntryNumber,
    undoSplitBranch,
    deleteDraft,
    resyncDraft,
    finaliseSelectedRegister,
    savingOrder,
  } = useAnnualRegister();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [draftName, setDraftName] = useState(
    `Annual Membership Register ${new Date().getFullYear()}`,
  );
  const [draftYear, setDraftYear] = useState(
    String(new Date().getFullYear()),
  );
  const [populateSnapshot, setPopulateSnapshot] = useState(true);

  const readOnly =
    !canManageRegister || selectedRegister?.status === "Finalised";

  async function handleCreateDraft(event) {
    event.preventDefault();

    if (!canManageRegister || working) return;

    setError("");

    try {
      const created = await createDraft({
        name: draftName,
        year: Number(draftYear),
        populateSnapshot,
      });

      if (created?.id) {
        await selectRegister(created.id);
      }

      setCreateDialogOpen(false);
      setDraftName(
        `Annual Membership Register ${new Date().getFullYear()}`,
      );
      setDraftYear(String(new Date().getFullYear()));
      setPopulateSnapshot(true);
    } catch {
      // The hook displays the actionable error.
    }
  }

  async function handleStatusChange(status) {
    if (readOnly) return;

    try {
      await changeStatus(status);
    } catch {
      // Error is displayed by the hook.
    }
  }

  async function handleToggleIncluded(entry, included) {
    if (readOnly) return;

    try {
      await toggleEntryIncluded(entry, included);
    } catch {
      // Error is displayed by the hook.
    }
  }

  async function handleDesignateHead(entry, memberId) {
    if (readOnly) return;

    try {
      await designateHead(entry, memberId);
    } catch {
      // Error is displayed by the hook.
    }
  }

  async function handleSplitBranch(entry) {
    if (readOnly) return;

    const confirmed = window.confirm(
      `Mark branch ${entry.membership_number} as an independent split in this draft? This does not create a new live membership.`,
    );

    if (!confirmed) return;

    try {
      await splitBranch(entry);
    } catch {
      // Error is displayed by the hook.
    }
  }

  async function handleReorder(nextEntries) {
    if (readOnly) return;

    try {
      await reorderEntries(nextEntries);
    } catch {
      // Error is displayed by the hook.
    }
  }

  async function handleNumberChange(entry, value) {
    if (readOnly) return;

    try {
      await updateEntryNumber(entry, value);
    } catch {
      // Error is displayed by the hook.
    }
  }

  async function handleUndoSplit(entry) {
    if (readOnly) return;

    const confirmed = window.confirm(
      `Restore branch ${entry.membership_number} under its original parent membership?`,
    );

    if (!confirmed) return;

    try {
      await undoSplitBranch(entry);
    } catch {
      // Error is displayed by the hook.
    }
  }

  async function handleResyncDraft() {
    if (readOnly) return;

    setError("");

    try {
      const result = await resyncDraft();

      window.alert(
        `Draft resynced successfully.\n\n` +
          `New memberships: ${result.addedMemberships}\n` +
          `New branches: ${result.addedBranches}\n` +
          `New member assignments: ${result.addedAssignments}`,
      );

      await refresh();
    } catch {
      // Error is displayed by the hook.
    }
  }

  async function handleDeleteRegisterDraft(register) {
    if (
      !canManageRegister ||
      !register ||
      register.status !== "Draft" ||
      working
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Delete draft "${register.name}"?\n\n` +
        "Only this draft and its draft-specific records will be deleted. " +
        "Live memberships, people, permanent IDs, and relationships will remain unchanged.",
    );

    if (!confirmed) return;

    setError("");

    try {
      await deleteDraft(register.id);
    } catch (deleteError) {
      console.error(
        "Failed to delete annual register draft:",
        deleteError,
      );
    }
  }

  async function handleFinaliseRegister() {
    if (!canManageRegister || working) return;

    if (!selectedRegister || selectedRegister.status !== "Under Review") {
      setError("Select an Under Review register first.");
      return;
    }

    const confirmed = window.confirm(
      `Finalise "${selectedRegister.name}" (${selectedRegister.register_year})?\n\n` +
        "This operation permanently locks this register and applies its membership decisions. " +
        "It cannot be undone from the application.",
    );

    if (!confirmed) return;

    try {
      await finaliseSelectedRegister();
      await refresh();
    } catch {
      // Error is displayed by the hook.
    }
  }

  if (isFellowshipLeader) {
    return (
      <section className="rounded-2xl border border-[#e5e5e7] bg-white p-5 dark:border-[#383838] dark:bg-[#1c1c1c]">
        <h1 className="text-lg font-bold text-[#202124] dark:text-[#f1f1ec]">
          Annual Register unavailable
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-6 text-[#777984] dark:text-[#a5a59d]">
          Annual household registers are not available to Fellowship Leaders.
          You can manage members in your assigned fellowships through the
          Groups workspace.
        </p>

        <button
          type="button"
          onClick={() => navigate("/groups")}
          className="mt-4 rounded-xl bg-[#1e1e1e] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white dark:bg-white dark:text-[#1e1e1e]"
        >
          Open Groups
        </button>
      </section>
    );
  }

  return (
    <main className="min-h-screen bg-none p-4 text-[#202124] dark:bg-none dark:text-[#f1f1ec] sm:p-5 lg:p-6">
      <div className="mx-auto w-full max-w-[1900px]">
        {/* Page heading */}
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#202124] dark:text-[#f1f1ec]">
              Annual Membership Register
            </h1>

            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#777984] dark:text-[#a5a59d]">
              Prepare yearly membership records, review branch structures,
              manage numbering, and check assigned household heads.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading || working}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#e5e5e7] bg-white px-4 py-2.5 text-sm font-medium text-[#33343a] transition hover:bg-[#f8f8f9] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#383838] dark:bg-[#242424] dark:text-[#e5e5e0] dark:hover:bg-[#2c2c2c] sm:self-center"
          >
            <span aria-hidden="true">↻</span>
            Refresh
          </button>
        </div>

        {!canManageRegister && (
          <div className="mb-4 rounded-xl border border-[#e5e5e7] bg-white px-4 py-3 dark:border-[#383838] dark:bg-[#1c1c1c]">
            <p className="text-xs leading-5 text-[#53555e] dark:text-[#c0c0b8]">
              You have read-only access to the Annual Membership Register.
              You can view register entries and activity history, but cannot
              create or modify register records.
            </p>
          </div>
        )}

        {/* Error alert */}
        {error && (
          <div
            role="alert"
            className="mb-4 flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 dark:border-rose-900/60 dark:bg-rose-950/30 sm:flex-row sm:items-center"
          >
            <p className="text-sm leading-6 text-rose-700 dark:text-rose-300">
              {error}
            </p>

            <button
              type="button"
              onClick={() => setError("")}
              className="self-start text-xs font-semibold text-rose-700 underline underline-offset-4 dark:text-rose-300 sm:self-center"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Register navigation and editor */}
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
          {/* Register sidebar */}
          <div className="min-w-0">
            <RegisterSidebar
              registers={registers}
              selectedRegisterId={selectedRegisterId}
              onSelect={selectRegister}
              onCreate={
                canManageRegister
                  ? () => setCreateDialogOpen(true)
                  : undefined
              }
              onDelete={
                canManageRegister
                  ? handleDeleteRegisterDraft
                  : undefined
              }
              loading={loading}
              working={working}
            />
          </div>

          {/* Selected register content */}
          <div className="min-w-0 space-y-4">
            {loading && !selectedRegister ? (
              <div className="rounded-2xl border border-[#e5e5e7] bg-white p-8 text-center text-sm text-[#777984] dark:border-[#383838] dark:bg-[#1c1c1c] dark:text-[#a5a59d]">
                Loading annual register...
              </div>
            ) : !selectedRegister ? (
              <section className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#d9dadd] bg-white px-6 py-8 text-center dark:border-[#414141] dark:bg-[#1c1c1c]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-light)] text-lg font-semibold text-[var(--accent-dark)]">
                  +
                </div>

                <h2 className="mt-3 text-base font-semibold text-[#202124] dark:text-[#f1f1ec]">
                  {canManageRegister
                    ? "Start an annual register"
                    : "No annual register selected"}
                </h2>

                <p className="mt-1.5 max-w-lg text-sm leading-6 text-[#777984] dark:text-[#a5a59d]">
                  {canManageRegister
                    ? "Create a draft and optionally copy the current membership structure into it."
                    : "There are no annual registers available to display."}
                </p>

                {canManageRegister && (
                  <button
                    type="button"
                    onClick={() => setCreateDialogOpen(true)}
                    className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                  >
                    Create first draft
                  </button>
                )}
              </section>
            ) : (
              <>
                <RegisterHeader
                  register={selectedRegister}
                  entries={entries}
                  working={working}
                  onStatusChange={handleStatusChange}
                  onFinalise={handleFinaliseRegister}
                />

                <RegisterEntries
                  entries={entries}
                  loading={loading}
                  working={working}
                  savingOrder={savingOrder}
                  readOnly={readOnly}
                  onResync={handleResyncDraft}
                  onToggleIncluded={handleToggleIncluded}
                  onDesignateHead={handleDesignateHead}
                  onSplitBranch={handleSplitBranch}
                  onUndoSplit={handleUndoSplit}
                  onReorder={handleReorder}
                  onNumberChange={handleNumberChange}
                />

                <RegisterHistory history={history} loading={loading} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Create register dialog */}
      {createDialogOpen && canManageRegister && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !working) {
              setCreateDialogOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-register-title"
            className="my-auto w-full max-w-md rounded-2xl border border-[#e5e5e7] bg-white p-5 shadow-xl dark:border-[#383838] dark:bg-[#222222] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="create-register-title"
                  className="text-lg font-bold text-[#202124] dark:text-[#f1f1ec]"
                >
                  Create annual register
                </h2>

                <p className="mt-1.5 text-sm leading-5 text-[#777984] dark:text-[#a5a59d]">
                  Create a draft for the selected year.
                </p>
              </div>

              <button
                type="button"
                aria-label="Close dialog"
                disabled={working}
                onClick={() => setCreateDialogOpen(false)}
                className="rounded-lg px-2 py-1 text-lg leading-none text-[#777984] transition hover:bg-[#f1f1f2] hover:text-[#202124] disabled:opacity-50 dark:hover:bg-[#333333] dark:hover:text-white"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateDraft} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="register-name"
                  className="mb-1.5 block text-xs font-semibold text-[#53555e] dark:text-[#c0c0b8]"
                >
                  Register name
                </label>

                <input
                  id="register-name"
                  required
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
                  className="w-full rounded-xl border border-[#e5e5e7] bg-white px-3.5 py-2.5 text-sm text-[#202124] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10 dark:border-[#414141] dark:bg-[#292929] dark:text-[#f1f1ec]"
                  placeholder="Annual Membership Register 2027"
                />
              </div>

              <div>
                <label
                  htmlFor="register-year"
                  className="mb-1.5 block text-xs font-semibold text-[#53555e] dark:text-[#c0c0b8]"
                >
                  Register year
                </label>

                <input
                  id="register-year"
                  type="number"
                  required
                  min="1900"
                  max="9999"
                  value={draftYear}
                  onChange={(event) => setDraftYear(event.target.value)}
                  className="w-full rounded-xl border border-[#e5e5e7] bg-white px-3.5 py-2.5 text-sm text-[#202124] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10 dark:border-[#414141] dark:bg-[#292929] dark:text-[#f1f1ec]"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#e5e5e7] bg-[#f8f8f9] p-3.5 dark:border-[#414141] dark:bg-[#292929]">
                <input
                  type="checkbox"
                  checked={populateSnapshot}
                  onChange={(event) =>
                    setPopulateSnapshot(event.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
                />

                <span>
                  <span className="block text-sm font-semibold text-[#33343a] dark:text-[#e5e5e0]">
                    Copy current memberships
                  </span>

                  <span className="mt-1 block text-xs leading-5 text-[#777984] dark:text-[#a5a59d]">
                    Populate the draft with current memberships, active
                    branches, and their assigned people.
                  </span>
                </span>
              </label>

              <div className="flex flex-col-reverse gap-2 border-t border-[#e9e9eb] pt-4 dark:border-[#383838] sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={working}
                  onClick={() => setCreateDialogOpen(false)}
                  className="rounded-xl border border-[#e5e5e7] px-4 py-2.5 text-sm font-medium text-[#53555e] transition hover:bg-[#f7f7f8] disabled:opacity-50 dark:border-[#414141] dark:text-[#c0c0b8] dark:hover:bg-[#303030]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={working || !draftName.trim() || !draftYear}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {working ? "Creating..." : "Create draft"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
