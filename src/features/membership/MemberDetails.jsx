
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRightLeft,
  Pencil,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  getMemberDirectory,
  updateMember,
  updateMemberGroups,
} from "../../services/membershipService";
import { useAuth } from "../auth/AuthContext";
import GroupMultiSelect from "./GroupMultiSelect";
import TransferMemberModal from "./TransferMemberModal";

const inputClass =
  "mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E7E6E0] bg-white px-3 py-2 text-[12px] text-[#292A26] outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 dark:border-transparent dark:bg-[#252525] dark:text-[#F1F1EC] dark:focus:border-[var(--accent)]";

const labelClass =
  "block text-[11.5px] font-semibold text-[#66675F] dark:text-[#B5B5AE]";

const STATUS_OPTIONS = ["Active", "Inactive", "Deceased", "Removed"];

const MARITAL_STATUS_OPTIONS = [
  "Unmarried",
  "Married",
  "Widowed",
  "Divorced",
  "Separated",
  "Unknown",
];

function normalizeMaritalStatus(value) {
  const clean = String(value ?? "").trim();

  if (!clean) return "Unknown";

  if (clean.toLowerCase() === "single") {
    return "Unmarried";
  }

  return clean;
}

function displayValue(value) {
  return value === null || value === undefined || value === ""
    ? "Not Recorded"
    : String(value);
}

function formatDate(value) {
  if (!value) return "Not Recorded";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0 border-b border-[#EFEEE9] py-3.5 last:border-0 dark:border-[#303030]">
      <p className="text-[11px] font-medium text-[#929189] dark:text-[#999990]">
        {label}
      </p>
      <p className="mt-1 break-words text-[12.5px] font-semibold text-[#292A26] dark:text-[#F1F1EC]">
        {displayValue(value)}
      </p>
    </div>
  );
}

function FormField({
  label,
  name,
  value,
  onChange,
  type = "text",
  options,
  required = false,
}) {
  return (
    <label className={labelClass}>
      {label}
      {required && <span className="ml-1 text-red-500">*</span>}

      {options ? (
        <select
          name={name}
          value={value ?? ""}
          onChange={onChange}
          required={required}
          className={inputClass}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          name={name}
          type={type}
          value={value ?? ""}
          onChange={onChange}
          required={required}
          className={inputClass}
        />
      )}
    </label>
  );
}

function EditMemberModal({ member, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: member.name ?? "",
    gender: member.gender ?? "",
    date_of_birth: member.date_of_birth ?? "",
    marital_status: normalizeMaritalStatus(member.marital_status),
    occupation_or_studying: member.occupation_or_studying ?? "",
    phone_number: member.phone_number ?? "",
    email: member.email ?? "",
    status: member.status ?? "Active",
  });

  const [selectedGroupIds, setSelectedGroupIds] = useState(() => [
    ...new Set((member.groups ?? []).map((group) => group.id).filter(Boolean)),
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: name === "marital_status" ? normalizeMaritalStatus(value) : value,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const cleanName = form.name.trim();

    if (!cleanName) {
      setError("Member name is required.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await updateMember(member.id, {
        name: cleanName,
        gender: form.gender || null,
        date_of_birth: form.date_of_birth || null,
        marital_status: normalizeMaritalStatus(form.marital_status),
        occupation_or_studying: form.occupation_or_studying.trim() || null,
        phone_number: form.phone_number.trim() || null,
        email: form.email.trim() || null,
        status: form.status || null,
      });

      await updateMemberGroups(member.id, selectedGroupIds);

      await onSaved();
      onClose();
    } catch (err) {
      setError(
        err.message ||
          "Could not save the member details and group assignments.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-[3px] sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-member-title"
        className="my-auto max-h-[94vh] w-full max-w-[760px] overflow-y-auto rounded-2xl bg-[#FAFAF7] shadow-2xl dark:bg-[#1C1C1C]"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#EAE9E3] bg-white px-5 py-4 dark:border-[#303030] dark:bg-[#202020] sm:px-7">
          <div>
            <h2
              id="edit-member-title"
              className="text-[17px] font-extrabold text-[#292A26] dark:text-[#F1F1EC]"
            >
              Edit Member
            </h2>

            <p className="mt-1 text-[12px] text-[#85857E] dark:text-[#A5A59D]">
              Update this person's information and group assignments.
            </p>

            <p className="mt-2 text-[11px] text-[#929189] dark:text-[#999990]">
              Person ID: {displayValue(member.person_id)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg px-3 py-2 text-[12px] font-semibold text-[#66675F] transition hover:bg-[#F1F0EC] disabled:opacity-50 dark:text-[#B5B5AE] dark:hover:bg-[#303030]"
          >
            Close
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:p-7">
          <section className="rounded-xl bg-white p-4 dark:bg-[#242424] sm:p-5">
            <h3 className="mb-4 text-[13px] font-bold text-[#292A26] dark:text-[#F1F1EC]">
              Personal Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Full Name"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />

              <FormField
                label="Gender"
                name="gender"
                value={form.gender}
                onChange={handleChange}
                options={[
                  { value: "", label: "Select gender" },
                  { value: "Male", label: "Male" },
                  { value: "Female", label: "Female" },
                  { value: "Other", label: "Other" },
                  {
                    value: "Prefer not to say",
                    label: "Prefer not to say",
                  },
                ]}
              />

              <FormField
                label="Date of Birth"
                name="date_of_birth"
                type="date"
                value={form.date_of_birth}
                onChange={handleChange}
              />

              <FormField
                label="Marital Status"
                name="marital_status"
                value={form.marital_status}
                onChange={handleChange}
                options={MARITAL_STATUS_OPTIONS.map((status) => ({
                  value: status,
                  label: status,
                }))}
              />

              <FormField
                label="Occupation / Studying"
                name="occupation_or_studying"
                value={form.occupation_or_studying}
                onChange={handleChange}
              />

              <FormField
                label="Member Status"
                name="status"
                value={form.status}
                onChange={handleChange}
                options={STATUS_OPTIONS.map((status) => ({
                  value: status,
                  label: status,
                }))}
                required
              />

              <FormField
                label="Personal Phone"
                name="phone_number"
                type="tel"
                value={form.phone_number}
                onChange={handleChange}
              />

              <FormField
                label="Personal Email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
              />
            </div>
          </section>

          <GroupMultiSelect
            selectedIds={selectedGroupIds}
            onChange={(groupIds) => {
              setSelectedGroupIds(groupIds);
              setError("");
            }}
            disabled={saving}
          />

          <section className="rounded-xl bg-white p-4 dark:bg-[#242424] sm:p-5">
            <h3 className="text-[13px] font-bold text-[#292A26] dark:text-[#F1F1EC]">
              Permanent Record
            </h3>

            <p className="mt-2 text-[11.5px] leading-5 text-[#85857E] dark:text-[#A5A59D]">
              Person ID, membership ID, membership number, and household
              assignment are not editable here. Removing a group ends its
              current assignment; it does not delete the assignment history.
            </p>
          </section>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#F9EAE8] px-4 py-3 text-[12px] text-[#A64E43] dark:bg-[#392522] dark:text-[#E6A69B]"
            >
              {error}
            </p>
          )}

          <footer className="flex flex-col-reverse gap-2 border-t border-[#EAE9E3] pt-4 dark:border-[#303030] sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl bg-[#F1F0EC] px-5 py-3 text-[12px] font-semibold text-[#66675F] transition hover:bg-[#E8E7E1] disabled:opacity-50 dark:bg-[#303030] dark:text-[#D0D0C8] dark:hover:bg-[#383838]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#292A26] px-5 py-3 text-[12px] font-semibold text-white transition hover:bg-[#41423D] disabled:opacity-60 dark:bg-[#E9E7E0] dark:text-[#25251F] dark:hover:bg-white"
            >
              {saving ? "Saving changes..." : "Save Changes"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default function MemberDetails() {
  const { memberId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    role,
    permissions,
    assignedFellowshipIds = [],
  } = useAuth();

  const isFellowshipLeader = role === "Fellowship Leader";
  const canEditMember =
    !isFellowshipLeader && permissions.canWrite("membership");

  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  const loadMember = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const directory = await getMemberDirectory();
      const found = directory.find((item) => item.id === memberId);

      if (!found) {
        setMember(null);
        setError("This member could not be found.");
        return;
      }

      // Fellowship Leaders can only view people assigned to one of
      // their explicitly assigned fellowships.
      if (isFellowshipLeader) {
        const allowedGroupIds = new Set(
          assignedFellowshipIds.map(String),
        );

        const belongsToAssignedFellowship = (found.groups ?? []).some(
          (group) => allowedGroupIds.has(String(group.id)),
        );

        if (!belongsToAssignedFellowship) {
          setMember(null);
          setError(
            "You do not have access to this member. The member is not assigned to one of your fellowships.",
          );
          return;
        }
      }

      setMember({
        ...found,
        marital_status: normalizeMaritalStatus(found.marital_status),
      });
    } catch (err) {
      setError(err.message || "Unable to load member details.");
    } finally {
      setLoading(false);
    }
  }, [memberId, isFellowshipLeader, assignedFellowshipIds]);

  useEffect(() => {
    loadMember();
  }, [loadMember]);

  if (loading) {
    return (
      <div className="flex min-h-[250px] items-center justify-center gap-3 text-[12px] text-[#77766F] dark:text-[#B5B5AE]">
        <RefreshCw size={16} className="animate-spin" />
        Loading member details...
      </div>
    );
  }

  if (error || !member) {
    return (
      <section className="rounded-2xl bg-white p-6 dark:bg-[#1C1C1C]">
        <button
          type="button"
          onClick={() => navigate(location.state?.returnTo || "/members")}
          className="mb-4 inline-flex items-center gap-2 text-[12px] font-semibold text-[#66675F] transition hover:text-[#292A26] dark:text-[#B5B5AE] dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <p role="alert" className="text-[13px] font-semibold text-red-600 dark:text-red-400">
          {error || "Member not found."}
        </p>

        <button
          type="button"
          onClick={loadMember}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F1F0EC] px-3 py-2 text-[12px] font-semibold text-[#53544E] transition hover:bg-[#E8E7E1] dark:bg-[#303030] dark:text-[#D0D0C8] dark:hover:bg-[#383838]"
        >
          <RefreshCw size={14} />
          Try again
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate(location.state?.returnTo || "/members")}
        className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#77766F] transition hover:text-[#292A26] dark:text-[#B5B5AE] dark:hover:text-white"
      >
        <ArrowLeft size={16} />
        Back
      </button>

      <header className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0">
          <h1 className="break-words text-[25px] font-semibold tracking-[-0.8px] text-[#292A26] dark:text-[#F1F1EC]">
            {member.name}
          </h1>

          <p className="mt-1.5 text-[12px] text-[#85857E] dark:text-[#A5A59D]">
            Person ID: {displayValue(member.person_id)}
          </p>

          <div className="mt-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F1E9] px-3 py-1 text-[10.5px] font-semibold text-[#28613F] dark:bg-[#26382D] dark:text-[#A5D5B2]">
              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
              {member.status || "Unknown"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isFellowshipLeader && (
            <button
              type="button"
              onClick={() => {
                if (member.membership_row_id) {
                  navigate(`/memberships/${member.membership_row_id}`);
                }
              }}
              disabled={!member.membership_row_id}
              title={
                member.membership_row_id
                  ? "Open associated membership"
                  : "No current membership is assigned"
              }
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[12px] font-semibold text-[#292A26] transition hover:bg-[#F1F0EC] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#292929] dark:text-[#E8E8E1] dark:hover:bg-[#343434]"
            >
              <Users size={15} />
              View Membership
            </button>
          )}

          {canEditMember && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#292A26] px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-[#41423D] dark:bg-[#E9E7E0] dark:text-[#25251F] dark:hover:bg-white"
            >
              <Pencil size={15} />
              Edit Member
            </button>
          )}

          {canEditMember && (
            <button
              type="button"
              onClick={() => setTransferOpen(true)}
              disabled={!member.membership_row_id || member.is_head}
              title={
                member.is_head
                  ? "Change the membership head before transferring this person."
                  : !member.membership_row_id
                    ? "This person has no current membership assignment."
                    : "Transfer this person to another membership"
              }
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[12px] font-semibold text-[#292A26] transition hover:bg-[#F1F0EC] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#292929] dark:text-[#E8E8E1] dark:hover:bg-[#343434]"
            >
              <ArrowRightLeft size={15} />
              Transfer Membership
            </button>
          )}
        </div>
      </header>

      {isFellowshipLeader && (
        <div className="rounded-xl bg-[#F1F0EC] px-4 py-3 dark:bg-[#242424]">
          <p className="text-[11.5px] leading-5 text-[#66675F] dark:text-[#B5B5AE]">
            You are viewing this member through your assigned fellowship.
            Personal details and household membership records are read-only.
            Fellowship assignments can be managed from the Groups workspace.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className="overflow-hidden rounded-2xl bg-white dark:bg-[#1C1C1C]">
          <header className="border-b border-[#EFEEE9] px-5 py-4 dark:border-[#303030]">
            <h2 className="text-[13.5px] font-bold text-[#292A26] dark:text-[#F1F1EC]">
              Personal Information
            </h2>
          </header>

          <div className="grid grid-cols-1 gap-x-7 px-5 sm:grid-cols-2">
            <Detail label="Full Name" value={member.name} />
            <Detail label="Permanent Person ID" value={member.person_id} />

            <Detail
              label="Legacy structural assignment label"
              value={member.relationship_to_head}
            />

            <Detail label="Gender" value={member.gender} />

            <Detail
              label="Date of Birth"
              value={formatDate(member.date_of_birth)}
            />

            <Detail label="Personal Phone" value={member.phone_number} />
            <Detail label="Personal Email" value={member.email} />

            <Detail
              label="Marital Status"
              value={normalizeMaritalStatus(member.marital_status)}
            />

            <Detail
              label="Occupation / Studying"
              value={member.occupation_or_studying}
            />

            <Detail label="Member Status" value={member.status} />
          </div>
        </section>

        <div className="space-y-5">
          {!isFellowshipLeader && (
            <section className="overflow-hidden rounded-2xl bg-white dark:bg-[#1C1C1C]">
              <header className="flex items-center justify-between gap-3 border-b border-[#EFEEE9] px-5 py-4 dark:border-[#303030]">
                <h2 className="text-[13.5px] font-bold text-[#292A26] dark:text-[#F1F1EC]">
                  Membership Information
                </h2>

                {member.membership_row_id && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/memberships/${member.membership_row_id}`)
                    }
                    className="text-[11px] font-semibold text-[#77766F] transition hover:text-[#292A26] dark:text-[#B5B5AE] dark:hover:text-white"
                  >
                    Open
                  </button>
                )}
              </header>

              <div className="px-5">
                <Detail
                  label="Membership Number"
                  value={member.display_membership_number}
                />

                <Detail
                  label="Permanent Membership ID"
                  value={member.membership_id}
                />

                <Detail
                  label="Membership Status"
                  value={member.membership_status}
                />

                <Detail
                  label="Area"
                  value={[member.membership_area, member.membership_city]
                    .filter(Boolean)
                    .join(", ")}
                />

                {!member.membership_row_id && (
                  <p className="py-3 text-[11.5px] text-[#929189] dark:text-[#999990]">
                    No current membership assignment is recorded.
                  </p>
                )}
              </div>
            </section>
          )}

          <section className="overflow-hidden rounded-2xl bg-white dark:bg-[#1C1C1C]">
            <header className="border-b border-[#EFEEE9] px-5 py-4 dark:border-[#303030]">
              <h2 className="text-[13.5px] font-bold text-[#292A26] dark:text-[#F1F1EC]">
                Fellowships / Groups
              </h2>
            </header>

            <div className="p-5">
              {(member.groups ?? []).length ? (
                <div className="space-y-2.5">
                  {member.groups.map((group) => (
                    <div
                      key={group.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#F5F4F0] px-3.5 py-3 dark:bg-[#292929]"
                    >
                      <span className="text-[12px] font-semibold text-[#292A26] dark:text-[#E8E8E1]">
                        {group.name}
                      </span>

                      {group.role && (
                        <span className="text-right text-[10.5px] text-[#85857E] dark:text-[#A5A59D]">
                          {group.role}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[12px] text-[#929189] dark:text-[#999990]">
                  No fellowship assignments recorded.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      {editing && canEditMember && (
        <EditMemberModal
          member={member}
          onClose={() => setEditing(false)}
          onSaved={loadMember}
        />
      )}

      {transferOpen && canEditMember && (
        <TransferMemberModal
          member={member}
          onClose={() => setTransferOpen(false)}
          onTransferred={async () => {
            setTransferOpen(false);
            await loadMember();
          }}
        />
      )}
    </div>
  );
}
