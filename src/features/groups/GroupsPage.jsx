
import "./GroupsPage.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
  Users,
  Plus,
  Search,
  Pencil,
  RefreshCw,
  UserPlus,
  UserMinus,
  X,
  FolderOpen,
  Check,
  AlertCircle,
  Trash2,
  Archive,
  RotateCcw,
  ArrowUpRight,
} from "lucide-react";
import {
  getChurchGroups,
  createChurchGroup,
  updateChurchGroup,
  getMembers,
  getGroupAssignments,
  saveMemberGroupAssignments,
} from "../../services/membershipService";

const inputClass =
  "church-groups-input mt-1.5 min-h-[42px] w-full rounded-[10px] border px-3 py-2 text-[12px] outline-none transition";

const labelClass = "church-groups-label block text-[11.5px] font-semibold";

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function ErrorMessage({ children }) {
  if (!children) return null;

  return (
    <div
      role="alert"
      className="church-groups-alert flex items-start gap-2 rounded-xl border px-3.5 py-3 text-[12px] leading-5"
    >
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function GroupModal({ group, onClose, onSaved }) {
  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  const [status, setStatus] = useState(group?.group_status ?? "Active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [groupType, setGroupType] = useState(
    group?.group_type ?? "group",
  );

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      if (group) {
        await updateChurchGroup(group.id, {
          name,
          description,
          groupStatus: status,
          groupType,
        });
      } else {
        await createChurchGroup({
          name,
          description,
          groupType,
        });
      }

      await onSaved();
      onClose();
    } catch (err) {
      setError(err.message || "Could not save this organisation.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="church-groups-modal-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-modal-title"
        className="church-groups-modal my-auto w-full max-w-[500px] overflow-hidden rounded-2xl"
      >
        <header className="church-groups-modal-header flex items-start justify-between border-b px-5 py-4">
          <div>
            <h2
              id="group-modal-title"
              className="text-[16px] font-bold"
            >
              {group ? "Edit organisation" : "Create organisation"}
            </h2>
            <p className="mt-1 text-[12px]">
              Manage the organisation name, type, description, and availability.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="church-icon-button rounded-lg border p-2"
          >
            <X size={16} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <label className={labelClass}>
            Organisation name <span className="text-red-500">*</span>
            <input
              autoFocus
              required
              maxLength={100}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              placeholder="e.g. Youth Fellowship or Choir"
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            Organisation type
            <select
              value={groupType}
              onChange={(event) => setGroupType(event.target.value)}
              className={inputClass}
            >
              <option value="fellowship">Fellowship</option>
              <option value="group">Group</option>
            </select>
            <span className="church-form-hint mt-1 block font-normal leading-5">
              Choose whether this organisation is a fellowship or a church group.
            </span>
          </label>

          <label className={labelClass}>
            Description{" "}
            <span className="church-form-hint font-normal">(optional)</span>
            <textarea
              rows={3}
              maxLength={500}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a short note if needed"
              className={inputClass}
            />
          </label>

          {group && (
            <label className={labelClass}>
              Status
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className={inputClass}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <span className="church-form-hint mt-1 block font-normal leading-5">
                Inactive organisations cannot receive new assignments. Existing
                assignments are preserved.
              </span>
            </label>
          )}

          <ErrorMessage>{error}</ErrorMessage>

          <footer className="church-groups-modal-footer flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="church-secondary-button rounded-[10px] border px-4 py-2.5 text-[12px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="church-primary-button inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 text-[12px] font-semibold"
            >
              <Check size={15} />
              {saving
                ? "Saving…"
                : group
                  ? "Save changes"
                  : "Create organisation"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function AssignmentModal({
  group,
  members,
  assignedIds,
  onClose,
  onAssigned,
}) {
  const [query, setQuery] = useState("");
  const [memberId, setMemberId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const availableMembers = useMemo(() => {
    const search = query.trim().toLowerCase();

    return members
      .filter((member) => !assignedIds.has(member.id))
      .filter((member) => {
        if (!search) return true;

        return [
          member.name,
          member.person_id,
          member.phone_number,
          member.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [members, assignedIds, query]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!memberId) {
      setError("Select a member first.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await saveMemberGroupAssignments({
        memberId,
        groupId: group.id,
      });

      await onAssigned();
      onClose();
    } catch (err) {
      setError(err.message || "Could not assign this member.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="church-groups-modal-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="assignment-modal-title"
        className="church-groups-modal my-auto w-full max-w-[540px] overflow-hidden rounded-2xl"
      >
        <header className="church-groups-modal-header flex items-start justify-between border-b px-5 py-4">
          <div>
            <h2
              id="assignment-modal-title"
              className="text-[16px] font-bold"
            >
              Add a member
            </h2>
            <p className="mt-1 text-[12px]">
              Assign an existing person to {group.name}.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="church-icon-button rounded-lg border p-2"
          >
            <X size={16} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <label className={labelClass}>
            Search members
            <span className="relative mt-1.5 block">
              <Search
                size={15}
                className="church-input-icon pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setMemberId("");
                  setError("");
                }}
                placeholder="Name, Person ID, phone or email"
                className={`${inputClass} mt-0 pl-9`}
              />
            </span>
          </label>

          <div className="church-member-picker max-h-[300px] overflow-y-auto rounded-xl border">
            {availableMembers.length ? (
              availableMembers.map((member) => (
                <label
                  key={member.id}
                  className={`church-member-picker-row flex cursor-pointer items-center gap-3 border-b px-3.5 py-3 last:border-b-0 ${
                    memberId === member.id ? "is-selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="member"
                    value={member.id}
                    checked={memberId === member.id}
                    onChange={() => {
                      setMemberId(member.id);
                      setError("");
                    }}
                    className="accent-[var(--accent)]"
                  />

                  <span className="church-member-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold">
                    {(member.name || "?").trim().charAt(0).toUpperCase()}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="church-member-name block truncate text-[12px] font-semibold">
                      {member.name}
                    </span>
                    <span className="church-member-status mt-0.5 block truncate text-[10.5px]">
                      {member.person_id || "No Person ID"}
                      {member.status ? ` · ${member.status}` : ""}
                    </span>
                  </span>
                </label>
              ))
            ) : (
              <p className="church-empty-message px-4 py-8 text-center text-[12px]">
                No unassigned members match this search.
              </p>
            )}
          </div>

          <ErrorMessage>{error}</ErrorMessage>

          <footer className="church-groups-modal-footer flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="church-secondary-button rounded-[10px] border px-4 py-2.5 text-[12px] font-semibold"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || !memberId}
              className="church-primary-button inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 text-[12px] font-semibold"
            >
              <UserPlus size={15} />
              {saving ? "Adding…" : "Add to organisation"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default function GroupsPage() {
  const {
    role,
    permissions,
    assignedFellowshipIds = [],
  } = useAuth();

  const navigate = useNavigate();

  const isFellowshipLeader = role === "Fellowship Leader";

  const assignedFellowshipIdSet = useMemo(
    () => new Set(assignedFellowshipIds.map((id) => String(id))),
    [assignedFellowshipIds],
  );

  const canManageOrganizations =
    !isFellowshipLeader && permissions.canManageOrganizations();

  const canManageGroupMembers =
    permissions.canWrite("groups") ||
    permissions.canManageAssignedFellowshipMembers("groups");

  const outletContext = useOutletContext() || {};
  const globalSearch = outletContext.searchValue || "";

  const [groups, setGroups] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [assignments, setAssignments] = useState([]);
  const [groupSearch, setGroupSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [memberSearch, setMemberSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [groupModal, setGroupModal] = useState(null);
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [endingAssignmentId, setEndingAssignmentId] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [restoringGroupId, setRestoringGroupId] = useState("");

  const scopedGroups = useMemo(() => {
    if (!isFellowshipLeader) return groups;

    return groups.filter(
      (group) =>
        group.group_type === "fellowship" &&
        assignedFellowshipIdSet.has(String(group.id)),
    );
  }, [groups, isFellowshipLeader, assignedFellowshipIdSet]);

  const selectedGroup =
    scopedGroups.find(
      (group) => String(group.id) === String(selectedGroupId),
    ) ?? null;

  const canManageSelectedGroupMembers =
    canManageGroupMembers &&
    !!selectedGroup &&
    selectedGroup.group_status === "Active" &&
    (
      !isFellowshipLeader ||
      (
        selectedGroup.group_type === "fellowship" &&
        assignedFellowshipIdSet.has(String(selectedGroup.id))
      )
    );

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [groupRows, memberRows] = await Promise.all([
        getChurchGroups({ activeOnly: false }),
        getMembers(),
      ]);

      setGroups(groupRows || []);
      setMembers(memberRows || []);

      const allowedGroups = isFellowshipLeader
        ? (groupRows || []).filter(
            (group) =>
              group.group_type === "fellowship" &&
              assignedFellowshipIdSet.has(String(group.id)),
          )
        : (groupRows || []);

      setSelectedGroupId((current) => {
        if (
          current &&
          allowedGroups.some(
            (group) => String(group.id) === String(current),
          )
        ) {
          return current;
        }

        return (
          allowedGroups.find(
            (group) => group.group_status === "Active",
          )?.id ?? ""
        );
      });
    } catch (err) {
      setError(err.message || "Unable to load fellowships and groups.");
    } finally {
      setLoading(false);
    }
  }, [isFellowshipLeader, assignedFellowshipIdSet]);

  const loadAssignments = useCallback(async (groupId) => {
    if (!groupId) {
      setAssignments([]);
      return;
    }

    setDetailsLoading(true);

    try {
      const rows = await getGroupAssignments(groupId);
      setAssignments(rows || []);
    } catch (err) {
      setError(err.message || "Unable to load assigned members.");
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (!selectedGroup) {
      setAssignments([]);
      return;
    }

    loadAssignments(selectedGroup.id);
  }, [selectedGroupId, selectedGroup, loadAssignments]);

  const memberById = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );

  const assignedIds = useMemo(
    () => new Set(assignments.map((assignment) => assignment.member_id)),
    [assignments],
  );

  const filteredGroups = useMemo(() => {
    const query = `${groupSearch} ${globalSearch}`.trim().toLowerCase();

    return scopedGroups.filter((group) => {
      const matchesType =
        isFellowshipLeader ||
        typeFilter === "all" ||
        group.group_type === typeFilter;

      const matchesQuery =
        !query ||
        `${group.name} ${group.description || ""} ${
          group.group_type || ""
        } ${group.group_status}`
          .toLowerCase()
          .includes(query);

      return matchesType && matchesQuery;
    });
  }, [
    scopedGroups,
    groupSearch,
    globalSearch,
    typeFilter,
    isFellowshipLeader,
  ]);

  const visibleGroups = useMemo(
    () => filteredGroups.filter((group) => group.group_status === "Active"),
    [filteredGroups],
  );

  const archivedGroups = useMemo(
    () => filteredGroups.filter((group) => group.group_status === "Inactive"),
    [filteredGroups],
  );

  const visibleAssignments = useMemo(() => {
    const query = memberSearch.trim().toLowerCase();

    return assignments
      .map((assignment) => ({
        ...assignment,
        member: memberById.get(assignment.member_id) ?? null,
      }))
      .filter(({ member }) => {
        if (!member) return false;
        if (!query) return true;

        return [
          member.name,
          member.person_id,
          member.phone_number,
          member.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) =>
        (a.member?.name || "").localeCompare(b.member?.name || ""),
      );
  }, [assignments, memberById, memberSearch]);

  async function refreshAll() {
    setNotice("");
    await loadBase();

    if (selectedGroup) {
      await loadAssignments(selectedGroup.id);
    }
  }

  async function handleDeleteGroup(group) {
    if (!canManageOrganizations) return;

    if (group.group_status === "Inactive") {
      setNotice(`"${group.name}" is already archived.`);
      return;
    }

    const confirmed = window.confirm(
      `Archive "${group.name}"? Existing member assignments and leadership history will be preserved.`,
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await updateChurchGroup(group.id, {
        name: group.name,
        description: group.description || "",
        groupStatus: "Inactive",
        groupType: group.group_type || "group",
      });

      const nextActiveGroup = scopedGroups.find(
        (item) =>
          item.id !== group.id && item.group_status === "Active",
      );

      setSelectedGroupId(nextActiveGroup?.id ?? "");
      await loadBase();
      setNotice(`"${group.name}" has been moved to Archived.`);
    } catch (err) {
      setError(err.message || "Unable to archive this organisation.");
    }
  }

  async function handleRestoreGroup(group) {
    if (!canManageOrganizations) return;

    setRestoringGroupId(group.id);
    setError("");
    setNotice("");

    try {
      await updateChurchGroup(group.id, {
        name: group.name,
        description: group.description || "",
        groupStatus: "Active",
        groupType: group.group_type || "group",
      });

      setSelectedGroupId(group.id);
      await loadBase();
      setShowArchived(false);
      setNotice(`"${group.name}" has been restored.`);
    } catch (err) {
      setError(err.message || "Unable to restore this organisation.");
    } finally {
      setRestoringGroupId("");
    }
  }

  async function handleEndAssignment(assignment) {
    if (!canManageSelectedGroupMembers) return;

    const member = memberById.get(assignment.member_id);

    const confirmed = window.confirm(
      `Remove ${member?.name || "this member"} from ${selectedGroup?.name}? Their member record will not be deleted.`,
    );

    if (!confirmed) return;

    setEndingAssignmentId(assignment.id);
    setError("");
    setNotice("");

    try {
      await saveMemberGroupAssignments({
        endAssignmentId: assignment.id,
      });

      await loadAssignments(selectedGroupId);
      setNotice(
        `${member?.name || "Member"} was removed from this organisation.`,
      );
    } catch (err) {
      setError(err.message || "Could not remove this assignment.");
    } finally {
      setEndingAssignmentId("");
    }
  }

  function openLeadership() {
    if (!selectedGroup) return;

    const type =
      selectedGroup.group_type === "fellowship"
        ? "fellowship"
        : "group";

    navigate(
      `/leadership?type=${type}&id=${encodeURIComponent(selectedGroup.id)}`,
    );
  }

  return (
    <div className="church-groups-page mx-auto w-full max-w-[1500px]">
      <header className="church-groups-page-header mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="church-eyebrow mb-2 text-[10px] font-bold uppercase tracking-[0.18em]">
            Church directory
          </p>

          <h1 className="text-[25px] font-extrabold tracking-[-0.8px] sm:text-[30px]">
            {isFellowshipLeader ? "My Fellowship" : "Fellowships & Groups"}
          </h1>

          <p className="mt-2 max-w-[620px] text-[13px] leading-6">
            {isFellowshipLeader
              ? "View and manage members belonging to your assigned fellowships."
              : "Create and manage fellowships and church groups, and organise existing members into them. People can belong to more than one organisation."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refreshAll}
            disabled={loading}
            className="church-secondary-button inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] border px-4 text-[12px] font-semibold"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {canManageOrganizations && (
            <button
              type="button"
              onClick={() => setGroupModal({ mode: "create" })}
              className="church-primary-button inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[12px] px-4 text-[12px] font-semibold"
            >
              <Plus size={16} />
              Create organisation
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="mb-4">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="church-groups-notice mb-4 rounded-xl border px-4 py-3 text-[12px]"
        >
          {notice}
        </div>
      )}

      {isFellowshipLeader &&
        assignedFellowshipIds.length === 0 &&
        !loading && (
          <div className="church-groups-warning mb-4 rounded-xl border px-4 py-3 text-[12px] leading-5">
            No fellowships have been assigned to your account yet. Please contact
            an administrator.
          </div>
        )}

      <div className="church-groups-layout grid grid-cols-1 items-start gap-4 xl:grid-cols-[310px_minmax(0,1fr)]">
        {/* Organisation navigation */}
        <aside className="church-groups-sidebar min-w-0 overflow-hidden rounded-[18px] border">
          <div className="church-groups-sidebar-header border-b p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[13px] font-bold">
                  {isFellowshipLeader
                    ? "Assigned fellowships"
                    : "Organisations"}
                </h2>

                <p className="mt-1 text-[11px]">
                  {visibleGroups.length} active
                  {!isFellowshipLeader &&
                    archivedGroups.length > 0 &&
                    ` · ${archivedGroups.length} archived`}
                </p>
              </div>

              <span className="church-sidebar-icon flex h-9 w-9 items-center justify-center rounded-xl">
                <FolderOpen size={17} />
              </span>
            </div>

            <div className="relative mt-4">
              <Search
                size={15}
                className="church-input-icon pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              />

              <input
                value={groupSearch}
                onChange={(event) => setGroupSearch(event.target.value)}
                placeholder="Find a fellowship or group..."
                className={`${inputClass} mt-0 pl-9`}
              />
            </div>

            {!isFellowshipLeader && (
              <div className="church-type-filter mt-3 grid grid-cols-3 gap-1 rounded-xl p-1">
                {[
                  { value: "all", label: "All" },
                  { value: "fellowship", label: "Fellowships" },
                  { value: "group", label: "Groups" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setTypeFilter(option.value)}
                    aria-pressed={typeFilter === option.value}
                    className="church-type-filter-button rounded-lg px-2 py-2 text-[10.5px] font-semibold transition"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="church-groups-list max-h-[620px] min-h-[180px] overflow-y-auto p-2">
            {loading ? (
              <p className="church-empty-message px-3 py-8 text-center text-[12px]">
                Loading fellowships and groups…
              </p>
            ) : visibleGroups.length ? (
              visibleGroups.map((group) => {
                const selected =
                  String(group.id) === String(selectedGroupId);

                return (
                  <div
                    key={group.id}
                    className={`church-organisation-row mb-1 flex w-full items-center gap-1 rounded-xl border p-1 ${
                      selected ? "is-selected" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGroupId(group.id);
                        setMemberSearch("");
                        setError("");
                        setNotice("");
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left"
                    >
                      <span className="church-organisation-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                        <Users size={17} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="church-organisation-name block truncate text-[12.5px] font-bold">
                          {group.name}
                        </span>

                        <span className="church-organisation-meta mt-1 block text-[10.5px]">
                          {group.group_type === "fellowship"
                            ? "Fellowship"
                            : "Group"}
                        </span>
                      </span>

                      <span className="church-active-indicator h-2 w-2 shrink-0 rounded-full" />
                    </button>

                    {canManageOrganizations && (
                      <button
                        type="button"
                        onClick={() => handleDeleteGroup(group)}
                        aria-label={`Archive ${group.name}`}
                        title="Archive organisation"
                        className="church-archive-button mr-1 shrink-0 rounded-lg p-2"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="px-4 py-10 text-center">
                <FolderOpen
                  size={25}
                  className="church-empty-icon mx-auto"
                />

                <p className="church-empty-title mt-3 text-[12px] font-semibold">
                  {isFellowshipLeader
                    ? "No assigned active fellowships"
                    : "No active organisations found"}
                </p>

                <p className="church-empty-message mt-1 text-[11px]">
                  {isFellowshipLeader
                    ? "Your assigned fellowships will appear here."
                    : "Try another search or create a fellowship or group. Inactive organisations are kept in Archived below."}
                </p>
              </div>
            )}
          </div>

          {!isFellowshipLeader && (
            <div className="church-archived-section border-t px-3 py-2">
              <button
                type="button"
                onClick={() => setShowArchived((current) => !current)}
                aria-expanded={showArchived}
                className="church-archived-toggle flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-medium"
              >
                <Archive size={14} />

                <span className="flex-1">Archived</span>

                <span className="church-archived-count rounded-full px-2 py-0.5 text-[10px] tabular-nums">
                  {
                    groups.filter(
                      (group) => group.group_status === "Inactive",
                    ).length
                  }
                </span>

                <span className="text-[10px]">
                  {showArchived ? "Hide" : "Show"}
                </span>
              </button>

              {showArchived && (
                <div className="mt-1 space-y-1 pb-1">
                  {archivedGroups.length === 0 ? (
                    <p className="church-empty-message px-3 py-3 text-[11px]">
                      {groupSearch.trim() ||
                      globalSearch.trim() ||
                      typeFilter !== "all"
                        ? "No archived organisations match these filters."
                        : "No archived organisations."}
                    </p>
                  ) : (
                    archivedGroups.map((group) => (
                      <div
                        key={group.id}
                        className={`church-archived-row flex items-center gap-2 rounded-lg px-2.5 py-2 ${
                          String(group.id) === String(selectedGroupId)
                            ? "is-selected"
                            : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedGroupId(group.id);
                            setMemberSearch("");
                            setError("");
                            setNotice("");
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="church-organisation-name block truncate text-[11px] font-medium">
                            {group.name}
                          </span>

                          <span className="church-organisation-meta block text-[10px]">
                            {group.group_type === "fellowship"
                              ? "Fellowship"
                              : "Group"}{" "}
                            · Inactive
                          </span>
                        </button>

                        {canManageOrganizations && (
                          <button
                            type="button"
                            title={`Restore ${group.name}`}
                            aria-label={`Restore ${group.name}`}
                            disabled={restoringGroupId === group.id}
                            onClick={() => handleRestoreGroup(group)}
                            className="church-restore-button shrink-0 rounded-md p-1.5 disabled:opacity-50"
                          >
                            <RotateCcw
                              size={13}
                              className={
                                restoringGroupId === group.id
                                  ? "animate-spin"
                                  : ""
                              }
                            />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Selected organisation workspace */}
        <section className="church-groups-detail min-w-0 overflow-hidden rounded-[18px] border">
          {selectedGroup ? (
            <>
              <header className="church-groups-detail-header flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="church-detail-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px]">
                    <Users size={21} />
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="church-detail-title break-words text-[19px] font-extrabold tracking-[-0.5px]">
                        {selectedGroup.name}
                      </h2>

                      <span className="church-groups-type-badge rounded-full px-2.5 py-1 text-[10px] font-semibold">
                        {selectedGroup.group_type === "fellowship"
                          ? "Fellowship"
                          : "Group"}
                      </span>

                      {selectedGroup.group_status === "Inactive" && (
                        <span className="church-archived-badge rounded-full px-2.5 py-1 text-[10px] font-semibold">
                          Archived
                        </span>
                      )}
                    </div>

                    <p className="church-detail-description mt-1 max-w-[600px] whitespace-pre-wrap text-[12px] leading-5">
                      {selectedGroup.description || "No description added."}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="church-member-count inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium">
                        <Users size={13} />
                        {assignments.length}{" "}
                        {assignments.length === 1 ? "member" : "members"}
                      </span>

                      <span className="church-detail-meta text-[10.5px]">
                        {selectedGroup.group_status === "Active"
                          ? "Active organisation"
                          : "Archived organisation"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="church-groups-header-actions flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openLeadership}
                    className="church-manage-leadership-button inline-flex min-h-[38px] items-center justify-center gap-2 rounded-[10px] px-3.5 text-[11.5px] font-semibold"
                  >
                    <ArrowUpRight size={15} />
                    Manage Leadership
                  </button>

                  {canManageOrganizations && (
                    <button
                      type="button"
                      onClick={() => setGroupModal(selectedGroup)}
                      className="church-edit-organisation-button inline-flex min-h-[38px] items-center justify-center gap-2 rounded-[10px] px-3.5 text-[11.5px] font-semibold"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                  )}
                </div>
              </header>

              <div className="church-groups-detail-body p-4 sm:p-6">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="church-section-title text-[13px] font-bold">
                      Assigned members
                    </h3>

                    <p className="church-section-description mt-1 text-[11px]">
                      Removing someone here does not delete their member record.
                    </p>
                  </div>

                  {canManageSelectedGroupMembers && (
                    <button
                      type="button"
                      disabled={selectedGroup.group_status !== "Active"}
                      onClick={() => setAssignmentModalOpen(true)}
                      className="church-primary-button inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[11px] px-4 text-[12px] font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <UserPlus size={15} />
                      Add members
                    </button>
                  )}
                </div>

                {selectedGroup.group_status !== "Active" && (
                  <div className="church-archived-notice mb-4 flex flex-col gap-2 rounded-lg px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[11px]">
                      This organisation is archived. Restore it to add new members.
                    </p>

                    {canManageOrganizations && (
                      <button
                        type="button"
                        disabled={restoringGroupId === selectedGroup.id}
                        onClick={() => handleRestoreGroup(selectedGroup)}
                        className="church-secondary-button inline-flex min-h-[32px] shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border px-3 text-[11px] font-semibold disabled:opacity-50 sm:self-auto"
                      >
                        <RotateCcw size={12} />
                        Restore
                      </button>
                    )}
                  </div>
                )}

                <div className="church-member-search-wrap relative mb-4">
                  <Search
                    size={15}
                    className="church-input-icon pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                  />

                  <input
                    value={memberSearch}
                    onChange={(event) => setMemberSearch(event.target.value)}
                    placeholder="Search assigned members..."
                    className={`${inputClass} mt-0 pl-9`}
                  />
                </div>

                <div className="church-members-table-wrapper overflow-x-auto rounded-xl">
                  <table className="church-members-table w-full min-w-[590px] border-collapse text-left">
                    <thead>
                      <tr className="text-[10px] font-bold uppercase tracking-[0.08em]">
                        <th className="px-4 py-3">Member</th>
                        <th className="px-4 py-3">Person ID</th>
                        <th className="px-4 py-3">Joined organisation</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {detailsLoading ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="church-table-empty px-4 py-10 text-center text-[12px]"
                          >
                            Loading assigned members…
                          </td>
                        </tr>
                      ) : visibleAssignments.length ? (
                        visibleAssignments.map((assignment) => {
                          const member = assignment.member;

                          return (
                            <tr key={assignment.id}>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <span className="church-member-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold">
                                    {(member.name || "?")
                                      .trim()
                                      .charAt(0)
                                      .toUpperCase()}
                                  </span>

                                  <span className="min-w-0">
                                    <span className="church-member-name block truncate text-[12px] font-semibold">
                                      {member.name}
                                    </span>

                                    <span className="church-member-status mt-0.5 block text-[10.5px]">
                                      {member.status || "Status unknown"}
                                    </span>
                                  </span>
                                </div>
                              </td>

                              <td className="church-member-id px-4 py-3 font-mono text-[11px]">
                                {member.person_id || "—"}
                              </td>

                              <td className="church-member-date px-4 py-3 text-[11px]">
                                {formatDate(assignment.valid_from)}
                              </td>

                              <td className="px-4 py-3 text-right">
                                {canManageSelectedGroupMembers && (
                                  <button
                                    type="button"
                                    title={`Remove ${member.name} from this organisation`}
                                    disabled={endingAssignmentId === assignment.id}
                                    onClick={() => handleEndAssignment(assignment)}
                                    className="church-remove-assignment inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] font-semibold disabled:opacity-50"
                                  >
                                    <UserMinus size={13} />
                                    {endingAssignmentId === assignment.id
                                      ? "Removing…"
                                      : "Remove"}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-4 py-12 text-center">
                            <Users
                              size={26}
                              className="church-empty-icon mx-auto"
                            />

                            <p className="church-empty-title mt-3 text-[12px] font-semibold">
                              {assignments.length
                                ? "No matching members"
                                : "No members assigned yet"}
                            </p>

                            <p className="church-empty-message mt-1 text-[11px]">
                              {assignments.length
                                ? "Try a different search."
                                : "Use Add members to assign existing people to this organisation."}
                            </p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="church-groups-no-selection px-6 py-16 text-center">
              <FolderOpen
                size={30}
                className="church-empty-icon mx-auto"
              />

              <h2 className="church-empty-title mt-3 text-[14px] font-bold">
                {isFellowshipLeader
                  ? "No fellowship selected"
                  : "Select an organisation"}
              </h2>

              <p className="church-empty-message mt-1 text-[12px]">
                {isFellowshipLeader
                  ? "Select one of your assigned fellowships from the list."
                  : "Choose an active organisation from the list or create a new one."}
              </p>
            </div>
          )}
        </section>
      </div>

      {groupModal && canManageOrganizations && (
        <GroupModal
          group={groupModal.mode === "create" ? null : groupModal}
          onClose={() => setGroupModal(null)}
          onSaved={async () => {
            const wasCreating = groupModal.mode === "create";
            await loadBase();

            setNotice(
              wasCreating
                ? "Organisation created successfully."
                : "Organisation updated successfully.",
            );
          }}
        />
      )}

      {assignmentModalOpen &&
        selectedGroup &&
        canManageSelectedGroupMembers && (
          <AssignmentModal
            group={selectedGroup}
            members={members.filter((member) => member.status === "Active")}
            assignedIds={assignedIds}
            onClose={() => setAssignmentModalOpen(false)}
            onAssigned={async () => {
              await loadAssignments(selectedGroup.id);
              setNotice("Member assigned successfully.");
            }}
          />
        )}
    </div>
  );
}
