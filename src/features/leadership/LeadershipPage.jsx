
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Crown,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  UserRound,
  Users,
  X,
} from "lucide-react";

import {
  getLeadershipOrganizations,
  getLeadershipMembers,
  getLeadershipAppointments,
  createLeadershipPosition,
  updateLeadershipPosition,
  appointLeader,
  endLeadershipAppointment,
} from "../../services/leadership/leadershipService";

const TABS = [
  { id: "church_office", label: "Church Office", icon: Crown },
  { id: "fellowship", label: "Fellowships", icon: Users },
  { id: "group", label: "Groups", icon: UserRound },
];

const today = () => new Date().toISOString().slice(0, 10);

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const inputClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 disabled:cursor-not-allowed disabled:opacity-60";

const buttonPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--background)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40";

const buttonSecondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40";

function Modal({ title, description, onClose, children, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/45 p-4 backdrop-blur-[3px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`my-auto w-full ${
          wide ? "max-w-2xl" : "max-w-lg"
        } overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl outline-none`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--border-soft)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {title}
            </h2>

            {description && (
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
          >
            <X size={18} />
          </button>
        </header>

        <div className="px-5 py-5 sm:px-6">{children}</div>
      </section>
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-[var(--text-secondary)]">
        {label}
      </span>
      {children}
      {hint && (
        <span className="block text-xs text-[var(--text-muted)]">{hint}</span>
      )}
    </label>
  );
}

function PersonLabel({ member }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
        {member?.name || "Unknown member"}
      </p>

      {member?.person_id && (
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
          {member.person_id}
        </p>
      )}
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-5 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-muted)]">
        <Users size={22} strokeWidth={1.7} />
      </div>

      <p className="text-sm font-semibold text-[var(--text-primary)]">
        {title}
      </p>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
    </div>
  );
}

function InlineError({ message }) {
  if (!message) return null;

  return (
    <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-600 dark:text-rose-300">
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function AppointmentModal({ position, members, onClose, onSave, saving }) {
  const [memberId, setMemberId] = useState("");
  const [startDate, setStartDate] = useState(today());
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return members.filter((member) => {
      if (!query) return true;

      return `${member.name || ""} ${member.person_id || ""}`
        .toLowerCase()
        .includes(query);
    });
  }, [members, search]);

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (!memberId) {
      setError("Choose a member to appoint.");
      return;
    }

    if (!startDate) {
      setError("Choose the appointment start date.");
      return;
    }

    try {
      await onSave({
        positionId: position.id,
        memberId,
        validFrom: startDate,
        notes: notes.trim() || null,
      });
    } catch (err) {
      setError(err.message || "Could not save the appointment.");
    }
  }

  return (
    <Modal
      title={`Appoint ${position.role_name}`}
      description={`Position in ${
        position.organizationName || "the selected organization"
      }`}
      onClose={onClose}
    >
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Find a member">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />

            <input
              className={`${inputClass} pl-9`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or person ID"
            />
          </div>
        </Field>

        <Field label="Member">
          <select
            className={inputClass}
            value={memberId}
            onChange={(event) => setMemberId(event.target.value)}
            required
          >
            <option value="">Select a member</option>

            {filteredMembers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
                {member.person_id ? ` · ${member.person_id}` : ""}
              </option>
            ))}
          </select>

          <span className="block text-xs text-[var(--text-muted)]">
            Only active members are available for appointment.
          </span>
        </Field>

        <Field label="Appointment starts on">
          <input
            className={inputClass}
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            required
          />
        </Field>

        <Field label="Notes (optional)">
          <textarea
            className={inputClass}
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Term details or appointment notes"
          />
        </Field>

        <InlineError message={error} />

        <div className="flex justify-end gap-2 border-t border-[var(--border-soft)] pt-4">
          <button
            type="button"
            className={buttonSecondary}
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button className={buttonPrimary} type="submit" disabled={saving}>
            {saving ? "Saving…" : "Confirm appointment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EndAppointmentModal({ appointment, onClose, onSave, saving }) {
  const [endDate, setEndDate] = useState(today());
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (!endDate) {
      setError("Choose the final date of the appointment.");
      return;
    }

    if (endDate < appointment.valid_from) {
      setError("The end date cannot be earlier than the start date.");
      return;
    }

    try {
      await onSave({
        appointmentId: appointment.id,
        validUntil: endDate,
      });
    } catch (err) {
      setError(err.message || "Could not end the appointment.");
    }
  }

  return (
    <Modal
      title="End appointment"
      description="This records the end of the term. It does not delete the appointment or change the member's group membership."
      onClose={onClose}
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-3.5">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {appointment.member?.name || "Member"}
          </p>

          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {appointment.position?.role_name} · Started{" "}
            {formatDate(appointment.valid_from)}
          </p>
        </div>

        <Field label="Appointment end date">
          <input
            className={inputClass}
            type="date"
            min={appointment.valid_from}
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            required
          />
        </Field>

        <InlineError message={error} />

        <div className="flex justify-end gap-2 border-t border-[var(--border-soft)] pt-4">
          <button
            type="button"
            className={buttonSecondary}
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50"
            disabled={saving}
          >
            {saving ? "Saving…" : "End appointment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PositionModal({ organization, position, onClose, onSave, saving }) {
  const [roleName, setRoleName] = useState(position?.role_name || "");
  const [capacity, setCapacity] = useState(String(position?.capacity || 1));
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");

    const parsedCapacity = Number(capacity);

    if (!roleName.trim()) {
      setError("Enter a position name.");
      return;
    }

    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      setError("Capacity must be a whole number of at least 1.");
      return;
    }

    try {
      await onSave({
        organization,
        position,
        roleName: roleName.trim(),
        capacity: parsedCapacity,
      });
    } catch (err) {
      setError(err.message || "Could not save the position.");
    }
  }

  return (
    <Modal
      title={position ? "Edit leadership position" : "Add leadership position"}
      description={`Configure roles for ${
        organization?.name || "this organization"
      }.`}
      onClose={onClose}
    >
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Position name">
          <input
            className={inputClass}
            value={roleName}
            onChange={(event) => setRoleName(event.target.value)}
            placeholder="e.g. Secretary"
            required
          />
        </Field>

        <Field
          label="Number of people allowed"
          hint="Couple-leader roles count each person individually."
        >
          <input
            className={inputClass}
            type="number"
            min="1"
            step="1"
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
            required
          />
        </Field>

        <InlineError message={error} />

        <div className="flex justify-end gap-2 border-t border-[var(--border-soft)] pt-4">
          <button
            type="button"
            className={buttonSecondary}
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button type="submit" className={buttonPrimary} disabled={saving}>
            {saving ? "Saving…" : "Save position"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AppointmentRow({ appointment, onEnd, canManage }) {
  const member = appointment.member || {};
  const position = appointment.position || {};
  const active = !appointment.valid_until;

  return (
    <div className="flex flex-col gap-3 px-4 py-4 transition hover:bg-[var(--surface-subtle)]/50 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            active
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
              : "bg-[var(--surface-subtle)] text-[var(--text-muted)]"
          }`}
        >
          {active ? <UserRound size={17} /> : <Clock3 size={17} />}
        </div>

        <div className="min-w-0">
          <PersonLabel member={member} />

          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {position.role_name || "Leadership position"} · Started{" "}
            {formatDate(appointment.valid_from)}
          </p>

          {appointment.notes && (
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {appointment.notes}
            </p>
          )}

          {!active && (
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Ended {formatDate(appointment.valid_until)}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 self-start sm:self-center">
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            active
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
              : "bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
          }`}
        >
          {active ? "Current" : "Past term"}
        </span>

        {active && canManage && (
          <button
            type="button"
            onClick={() => onEnd(appointment)}
            className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-600"
          >
            End term
          </button>
        )}
      </div>
    </div>
  );
}

function PositionCard({
  position,
  appointments,
  onAppoint,
  onEdit,
  onRemove,
  onEnd,
  onShowHistory,
  historyExpanded,
  canManage,
}) {
  const current = appointments.filter(
    (appointment) =>
      appointment.position_id === position.id && !appointment.valid_until,
  );

  const history = appointments
    .filter(
      (appointment) =>
        appointment.position_id === position.id && appointment.valid_until,
    )
    .sort((a, b) => (b.valid_from || "").localeCompare(a.valid_from || ""));

  const full = current.length >= position.capacity;

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-colors">
      <header className="flex flex-col gap-4 border-b border-[var(--border-soft)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {position.role_name}
            </h3>

            {full && (
              <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                Filled
              </span>
            )}
          </div>

          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {current.length} of {position.capacity} positions filled
          </p>

          <div className="mt-3 flex gap-1">
            {Array.from({ length: Math.min(position.capacity, 12) }).map(
              (_, index) => (
                <span
                  key={index}
                  className={`h-1.5 w-6 rounded-full ${
                    index < current.length
                      ? "bg-[var(--text-primary)]"
                      : "bg-[var(--surface-muted)]"
                  }`}
                />
              ),
            )}

            {position.capacity > 12 && (
              <span className="text-[10px] text-[var(--text-muted)]">
                +{position.capacity - 12}
              </span>
            )}
          </div>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => onEdit(position)}
            >
              <Settings2 size={15} />
              Edit role
            </button>

            <button
              type="button"
              className={buttonPrimary}
              disabled={full}
              title={
                full ? "All available positions are filled" : "Appoint a leader"
              }
              onClick={() => onAppoint(position)}
            >
              <Plus size={16} />
              {full ? "Full" : "Appoint"}
            </button>

            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/20 px-3.5 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-500/10"
              onClick={() => onRemove(position)}
              title="Remove this leadership role"
            >
              <X size={15} />
              Remove role
            </button>
          </div>
        )}
      </header>

      <div className="divide-y divide-[var(--border-soft)]">
        {current.length ? (
          current.map((appointment) => (
            <AppointmentRow
              key={appointment.id}
              appointment={appointment}
              onEnd={onEnd}
              canManage={canManage}
            />
          ))
        ) : (
          <div className="px-5 py-5 text-sm text-[var(--text-muted)]">
            No current appointments for this position.
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="border-t border-[var(--border-soft)] bg-[var(--surface-subtle)]/50">
          <button
            type="button"
            onClick={() => onShowHistory(position.id)}
            className="flex w-full items-center justify-between px-5 py-3 text-left text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)]"
          >
            <span>Previous terms ({history.length})</span>

            <ChevronDown
              size={16}
              className={`transition-transform ${
                historyExpanded ? "rotate-180" : ""
              }`}
            />
          </button>

          {historyExpanded && (
            <div className="divide-y divide-[var(--border-soft)] border-t border-[var(--border-soft)]">
              {history.map((appointment) => (
                <AppointmentRow
                  key={appointment.id}
                  appointment={appointment}
                  onEnd={onEnd}
                  canManage={canManage}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default function LeadershipPage() {
  const { role, permissions, assignedFellowshipIds = [] } = useAuth();
  const [searchParams] = useSearchParams();

  const isFellowshipLeader = role === "Fellowship Leader";

  const assignedFellowshipIdSet = useMemo(
    () => new Set(assignedFellowshipIds.map((id) => String(id))),
    [assignedFellowshipIds],
  );

  const canManageAllLeadership = permissions.canManageLeadership();

  // Read the organisation passed from the Fellowships & Groups page.
  const requestedType = searchParams.get("type");
  const requestedId = searchParams.get("id");

  const requestedTab =
    requestedType === "fellowship"
      ? "fellowship"
      : requestedType === "group"
        ? "group"
        : null;

  const [tab, setTab] = useState(
    isFellowshipLeader ? "fellowship" : requestedTab || "church_office",
  );

  const [organizations, setOrganizations] = useState({
    officePositions: [],
    committeePositions: [],
    fellowships: [],
    groups: [],
  });

  const [members, setMembers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [selectedOrganizationId, setSelectedOrganizationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [historyExpanded, setHistoryExpanded] = useState({});
  const [modal, setModal] = useState(null);

  // Keep Fellowship Leaders on their only permitted tab.
  useEffect(() => {
    if (isFellowshipLeader && tab !== "fellowship") {
      setTab("fellowship");
    }
  }, [isFellowshipLeader, tab]);

  // If the page was opened from Groups, select the requested tab.
  useEffect(() => {
    if (!isFellowshipLeader && requestedTab) {
      setTab(requestedTab);
    }
  }, [isFellowshipLeader, requestedTab]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [organizationData, memberData, appointmentData] = await Promise.all(
        [
          getLeadershipOrganizations(),
          getLeadershipMembers(),
          getLeadershipAppointments(),
        ],
      );

      setOrganizations({
        officePositions: organizationData?.officePositions || [],
        committeePositions: organizationData?.committeePositions || [],
        fellowships: organizationData?.fellowships || [],
        groups: organizationData?.groups || [],
      });

      setMembers(memberData || []);
      setAppointments(appointmentData || []);
    } catch (err) {
      setError(err.message || "Could not load leadership data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const availableTabs = isFellowshipLeader
    ? TABS.filter((item) => item.id === "fellowship")
    : TABS;

  const visibleOrganizations = useMemo(() => {
    if (tab === "church_office") {
      if (isFellowshipLeader) return [];

      return [
        {
          id: "church-office",
          name: "Church Office",
          type: "church_office",
          positions: organizations.officePositions,
        },
        {
          id: "church-committee",
          name: "Church Committee",
          type: "church_committee",
          positions: organizations.committeePositions,
        },
      ];
    }

    if (tab === "fellowship") {
      const fellowships = isFellowshipLeader
        ? organizations.fellowships.filter((organization) =>
            assignedFellowshipIdSet.has(String(organization.id)),
          )
        : organizations.fellowships;

      return fellowships.map((organization) => ({
        ...organization,
        type: "fellowship",
      }));
    }

    if (tab === "group") {
      if (isFellowshipLeader) return [];

      return organizations.groups.map((organization) => ({
        ...organization,
        type: "group",
      }));
    }

    return [];
  }, [
    tab,
    organizations,
    isFellowshipLeader,
    assignedFellowshipIdSet,
  ]);

  // URL selection takes priority over the default first organisation.
  // This runs after the organisation data has loaded.
  useEffect(() => {
    if (loading) return;

    if (requestedId && requestedTab && tab === requestedTab) {
      const requestedOrganization = visibleOrganizations.find(
        (organization) => String(organization.id) === String(requestedId),
      );

      if (requestedOrganization) {
        setSelectedOrganizationId(String(requestedOrganization.id));
        return;
      }
    }

    const exists = visibleOrganizations.some(
      (organization) =>
        String(organization.id) === String(selectedOrganizationId),
    );

    if (!exists) {
      setSelectedOrganizationId(
        visibleOrganizations[0] ? String(visibleOrganizations[0].id) : "",
      );
    }
  }, [
    loading,
    visibleOrganizations,
    selectedOrganizationId,
    requestedId,
    requestedTab,
    tab,
  ]);

  const selectedOrganization = visibleOrganizations.find(
    (organization) =>
      String(organization.id) === String(selectedOrganizationId),
  );

  const canManageSelectedOrganization =
    !!selectedOrganization &&
    (canManageAllLeadership ||
      (isFellowshipLeader &&
        selectedOrganization.type === "fellowship" &&
        assignedFellowshipIdSet.has(String(selectedOrganization.id))))

  const selectedPositions = useMemo(() => {
    const positions = selectedOrganization?.positions || [];
    const query = search.trim().toLowerCase();

    if (!query) return positions;

    return positions.filter((position) => {
      const positionAppointments = appointments.filter(
        (appointment) => appointment.position_id === position.id,
      );

      return (
        (position.role_name || "").toLowerCase().includes(query) ||
        positionAppointments.some((appointment) =>
          `${appointment.member?.name || ""} ${
            appointment.member?.person_id || ""
          }`
            .toLowerCase()
            .includes(query),
        )
      );
    });
  }, [selectedOrganization, appointments, search]);

  function openAppointment(position) {
    if (!canManageSelectedOrganization) return;

    setModal({
      type: "appointment",
      position: {
        ...position,
        organizationName: selectedOrganization?.name,
      },
    });
  }

  async function saveAppointment(values) {
    if (!canManageSelectedOrganization) {
      throw new Error("You do not have permission to manage this fellowship.");
    }

    setSaving(true);
    setError("");

    try {
      await appointLeader(values);
      setModal(null);
      setNotice("Appointment saved.");
      await loadData();
    } catch (err) {
      setError(err.message || "Could not save the appointment.");
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function saveEndAppointment({ appointmentId, validUntil }) {
    if (!canManageSelectedOrganization) {
      throw new Error("You do not have permission to manage this fellowship.");
    }

    setSaving(true);
    setError("");

    try {
      await endLeadershipAppointment({ appointmentId, validUntil });
      setModal(null);
      setNotice("Appointment ended. Its history has been retained.");
      await loadData();
    } catch (err) {
      setError(err.message || "Could not end the appointment.");
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function savePosition({ organization, position, roleName, capacity }) {
    if (
      !canManageSelectedOrganization ||
      String(organization?.id) !== String(selectedOrganization?.id)
    ) {
      throw new Error("You do not have permission to manage this organisation.");
    }

    setSaving(true);
    setError("");

    try {
      if (position) {
        await updateLeadershipPosition(position.id, {
          roleName,
          capacity,
        });
      } else {
        await createLeadershipPosition({
          organizationType: organization.type,
          groupId: ["church_office", "church_committee"].includes(
            organization.type,
          )
            ? null
            : organization.id,
          roleName,
          capacity,
        });
      }

      setModal(null);
      setNotice("Leadership position saved.");
      await loadData();
    } catch (err) {
      setError(err.message || "Could not save the leadership position.");
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function removePosition(position) {
    if (!canManageSelectedOrganization) return;

    const confirmed = window.confirm(
      `Remove the "${position.role_name}" role?\n\n` +
        "The role will no longer appear in active leadership positions. " +
        "Existing appointment records and history will be preserved.",
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await updateLeadershipPosition(position.id, {
        isActive: false,
      });

      setNotice(`"${position.role_name}" has been removed from active roles.`);
      await loadData();
    } catch (err) {
      setError(err.message || "Could not remove the leadership role.");
    } finally {
      setSaving(false);
    }
  }

  const pageTitle =
    tab === "church_office"
      ? "Church Office"
      : tab === "fellowship"
        ? "Fellowship Leadership"
        : "Group Leadership";

  return (
    <main className="min-h-full bg-[var(--background)] px-4 py-5 text-[var(--text-primary)] transition-colors sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px] space-y-6">
        {/* Page heading */}
        <header className="flex flex-col gap-4">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Organisation management
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Leadership
            </h1>

            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {isFellowshipLeader
                ? "Manage leadership positions and appointments for your assigned fellowships."
                : "Manage leadership positions, appointments, capacities and past terms. Organisation creation and membership assignments are handled separately in Fellowships & Groups."}
            </p>
          </div>
        </header>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
          {availableTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setSelectedOrganizationId("");
                setSearch("");
                setNotice("");
                setError("");
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                tab === id
                  ? "bg-[var(--text-primary)] text-[var(--background)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon size={16} strokeWidth={1.8} />
              {label}
            </button>
          ))}
        </div>

        {isFellowshipLeader &&
          assignedFellowshipIds.length === 0 &&
          !loading && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
              No fellowships have been assigned to your account yet. Please
              contact an administrator.
            </div>
          )}

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            <span className="flex items-center gap-2">
              <Check size={17} />
              {notice}
            </span>

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
              className="rounded-md p-1 transition hover:bg-emerald-500/10"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">
            <span className="flex items-start gap-2">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              {error}
            </span>

            <button
              type="button"
              className="font-semibold underline"
              onClick={loadData}
            >
              Retry
            </button>
          </div>
        )}

        {/* Main workspace */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
          {/* Organisation sidebar */}
          <aside className="h-fit overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="border-b border-[var(--border-soft)] px-4 py-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {tab === "church_office"
                    ? "Office positions"
                    : tab === "fellowship"
                      ? "Fellowships"
                      : "Groups"}
                </h2>

                <span className="rounded-lg bg-[var(--surface-subtle)] px-2 py-1 text-[10px] font-semibold tabular-nums text-[var(--text-secondary)]">
                  {visibleOrganizations.length}
                </span>
              </div>

              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Select an organisation to manage its leadership.
              </p>
            </div>

            <div className="space-y-1 p-2">
              {visibleOrganizations.map((organization) => {
                const selected =
                  String(organization.id) === String(selectedOrganizationId);
                const count = (organization.positions || []).length;

                return (
                  <button
                    key={organization.id}
                    type="button"
                    onClick={() =>
                      setSelectedOrganizationId(String(organization.id))
                    }
                    className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition ${
                      selected
                        ? "bg-[var(--surface-subtle)]"
                        : "hover:bg-[var(--surface-subtle)]/70"
                    }`}
                  >
                    <span className="min-w-0">
                      <span
                        className={`block truncate text-sm font-semibold ${
                          selected
                            ? "text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {organization.name}
                      </span>

                      <span className="mt-1 block text-xs text-[var(--text-muted)]">
                        {count} {count === 1 ? "position" : "positions"}
                      </span>
                    </span>

                    <span
                      className={`flex h-7 min-w-7 items-center justify-center rounded-lg px-2 text-xs font-semibold tabular-nums ${
                        selected
                          ? "bg-[var(--text-primary)] text-[var(--background)]"
                          : "bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {visibleOrganizations.length === 0 && (
              <div className="px-4 py-6 text-sm leading-relaxed text-[var(--text-secondary)]">
                {isFellowshipLeader
                  ? "No assigned fellowships found."
                  : `No ${
                      tab === "fellowship"
                        ? "fellowships"
                        : tab === "group"
                          ? "groups"
                          : "office positions"
                    } found.`}

                {!isFellowshipLeader && tab !== "church_office" && (
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    Create one from the Fellowships & Groups page before
                    configuring its leadership.
                  </p>
                )}
              </div>
            )}
          </aside>

          {/* Selected organisation */}
          <div className="min-w-0 space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {pageTitle}
                </p>

                <h2 className="truncate text-xl font-bold tracking-tight text-[var(--text-primary)]">
                  {selectedOrganization?.name || pageTitle}
                </h2>

                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Assign leaders and view previous terms.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[190px] flex-1 sm:flex-none">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                  />

                  <input
                    className={`${inputClass} pl-9`}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search roles or leaders"
                  />
                </div>

                <button
                  type="button"
                  className={buttonSecondary}
                  onClick={loadData}
                  disabled={loading}
                  title="Refresh leadership data"
                >
                  <RefreshCw
                    size={15}
                    className={loading ? "animate-spin" : ""}
                  />
                  <span className="hidden sm:inline">Refresh</span>
                </button>

                {canManageSelectedOrganization && (
                  <button
                    type="button"
                    className={buttonPrimary}
                    onClick={() => {
                      setError("");
                      setModal({
                        type: "position",
                        position: null,
                        organization: selectedOrganization,
                      });
                    }}
                    disabled={!selectedOrganization || saving}
                  >
                    <Plus size={15} />
                    Add position
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text-secondary)]">
                <RefreshCw
                  size={17}
                  className="mr-2 animate-spin text-[var(--text-muted)]"
                />
                Loading leadership data…
              </div>
            ) : !selectedOrganization ? (
              <EmptyState
                title={
                  isFellowshipLeader
                    ? "No assigned fellowship selected"
                    : `No ${
                        tab === "fellowship"
                          ? "fellowships"
                          : tab === "group"
                            ? "groups"
                            : "office positions"
                      } selected`
                }
                description={
                  isFellowshipLeader
                    ? "Your assigned fellowships will appear here once they are linked to your account."
                    : tab === "church_office"
                      ? "Select Church Office to manage its leadership positions."
                      : "Create an organisation from the Fellowships & Groups page, then return here to configure its leadership."
                }
              />
            ) : selectedPositions.length === 0 ? (
              <EmptyState
                title={
                  search
                    ? "No matching positions"
                    : "No leadership positions yet"
                }
                description={
                  search
                    ? "Try another role name, member name, or person ID."
                    : canManageSelectedOrganization
                      ? "Add a position to begin appointing leaders."
                      : "There are no leadership positions to display for this organisation."
                }
              />
            ) : (
              <div className="space-y-4">
                {selectedPositions.map((position) => (
                  <PositionCard
                    key={position.id}
                    position={position}
                    appointments={appointments}
                    canManage={canManageSelectedOrganization}
                    onAppoint={openAppointment}
                    onEdit={(item) => {
                      if (!canManageSelectedOrganization) return;

                      setError("");
                      setModal({
                        type: "position",
                        position: item,
                        organization: selectedOrganization,
                      });
                    }}
                    onRemove={removePosition}
                    onEnd={(appointment) => {
                      if (!canManageSelectedOrganization) return;

                      setError("");
                      setModal({ type: "endAppointment", appointment });
                    }}
                    historyExpanded={Boolean(historyExpanded[position.id])}
                    onShowHistory={(id) =>
                      setHistoryExpanded((previous) => ({
                        ...previous,
                        [id]: !previous[id],
                      }))
                    }
                  />
                ))}
              </div>
            )}

            {/* Information note */}
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                <CalendarDays size={16} />
              </div>

              <p className="pt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Ending an appointment preserves its record as a past term.
                Leadership appointments are separate from membership and
                fellowship/group participation. Organisation creation and
                management are handled on the Fellowships & Groups page.
              </p>
            </div>
          </div>
        </section>
      </div>

      {modal?.type === "appointment" && canManageSelectedOrganization && (
        <AppointmentModal
          position={modal.position}
          members={members}
          saving={saving}
          onClose={() => setModal(null)}
          onSave={saveAppointment}
        />
      )}

      {modal?.type === "endAppointment" && canManageSelectedOrganization && (
        <EndAppointmentModal
          appointment={modal.appointment}
          saving={saving}
          onClose={() => setModal(null)}
          onSave={saveEndAppointment}
        />
      )}

      {modal?.type === "position" && canManageSelectedOrganization && (
        <PositionModal
          organization={modal.organization}
          position={modal.position}
          saving={saving}
          onClose={() => setModal(null)}
          onSave={savePosition}
        />
      )}
    </main>
  );
}
