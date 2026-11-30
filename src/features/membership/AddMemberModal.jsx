import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, UserRound, Users, Heart } from "lucide-react";
import { addMemberToMembershipWithGroups } from "../../services/membershipService";
import GroupMultiSelect from "./GroupMultiSelect";

const initialForm = {
  name: "",
  gender: "Female",
  date_of_birth: "",
  marital_status: "Unmarried",
  occupation_or_studying: "",
  phone_number: "",
  email: "",
  relationship_to_head: "",
  date_of_marriage: "",
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#E5E4DF] dark:border-transparent bg-white dark:bg-[#1C1C1C] px-3.5 py-3 text-[13px] text-[#20211F] dark:text-[#F1F1EC] outline-none transition placeholder:text-[#A09F98] dark:placeholder:text-[#77786F] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 disabled:cursor-not-allowed disabled:bg-[#F4F3F0] dark:disabled:bg-[#292A26] disabled:text-[#929189] dark:disabled:text-[#77786F]";

const labelClass =
  "block text-[12px] font-semibold text-[#53564F] dark:text-[#C5C5BB]";

function Field({
  label,
  name,
  form,
  onChange,
  type = "text",
  required = false,
  placeholder = "",
  disabled = false,
}) {
  return (
    <label className={labelClass}>
      {label}
      {required && <span className="ml-1 text-red-500">*</span>}
      <input
        name={name}
        type={type}
        value={form[name] ?? ""}
        onChange={onChange}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        className={inputClass}
      />
    </label>
  );
}

function SelectField({
  label,
  name,
  form,
  onChange,
  options,
  required = false,
  disabled = false,
}) {
  return (
    <label className={labelClass}>
      {label}
      {required && <span className="ml-1 text-red-500">*</span>}
      <select
        name={name}
        value={form[name] ?? ""}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className={inputClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="min-w-0 rounded-[15px] border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#1C1C1C] p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent-dark)]">
          <Icon size={16} strokeWidth={1.7} />
        </span>
        <div>
          <h3 className="text-[13px] font-semibold text-[#292A26] dark:text-[#F1F1EC]">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-1 text-[11.5px] leading-5 text-[#85857E] dark:text-[#A5A59D]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {children}
      </div>
    </section>
  );
}

export default function AddMemberModal({
  membershipRowId,
  membership,
  branches = [],
  relationships = [],
  headMarriageDate: savedHeadMarriageDate = "",
  onClose,
  onCreated,
}) {
  const resolvedMembershipId = membershipRowId ?? membership?.id ?? null;
  const headMemberId = membership?.head_member_id ?? null;

  const headWeddingDate = useMemo(() => {
    if (!headMemberId) return savedHeadMarriageDate || "";

    const relationship = relationships.find(
      (item) =>
        item.relationship_type === "Spouse" &&
        item.date_of_marriage &&
        (item.member_id === headMemberId ||
          item.related_member_id === headMemberId),
    );

    return relationship?.date_of_marriage || savedHeadMarriageDate || "";
  }, [relationships, headMemberId, savedHeadMarriageDate]);

  const [form, setForm] = useState(() => ({
    ...initialForm,
    date_of_marriage: headWeddingDate,
  }));

  const [assignmentType, setAssignmentType] = useState("main");
  const [branchSuffix, setBranchSuffix] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);
  const [error, setError] = useState("");

  const existingSuffixes = useMemo(
    () =>
      branches
        .filter((branch) => branch.branch_status === "Active")
        .map((branch) => branch.suffix?.toUpperCase())
        .filter(Boolean),
    [branches],
  );

  const isSpouse = form.relationship_to_head === "Spouse";
  const needsWeddingDate =
    isSpouse || form.marital_status === "Married";

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => {
      const next = { ...current, [name]: value };

      if (name === "relationship_to_head" && value === "Spouse") {
        next.marital_status = "Married";

        if (!next.date_of_marriage && headWeddingDate) {
          next.date_of_marriage = headWeddingDate;
        }
      }

      if (name === "relationship_to_head" && value !== "Spouse") {
        if (current.relationship_to_head === "Spouse" && headWeddingDate) {
          next.date_of_marriage = "";
        }
      }

      if (name === "marital_status" && value !== "Married") {
        if (current.relationship_to_head !== "Spouse") {
          next.date_of_marriage = "";
        }
      }

      return next;
    });

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!resolvedMembershipId) {
      setError(
        "The membership ID is missing. Close this window and reopen Add Member from the membership profile.",
      );
      return;
    }

    if (!form.name.trim()) {
      setError("Enter the member name.");
      return;
    }

    if (!form.gender) {
      setError("Select the member gender.");
      return;
    }

    if (needsWeddingDate && !form.date_of_marriage) {
      setError("Enter the wedding date before saving.");
      return;
    }

    if (isSpouse && !form.date_of_marriage && !headWeddingDate) {
      setError("A wedding date is required when adding a spouse.");
      return;
    }

    const suffix =
      assignmentType === "branch"
        ? branchSuffix.trim().toUpperCase()
        : null;

    if (assignmentType === "branch" && !suffix) {
      setError("Select a branch letter.");
      return;
    }

    if (suffix && !/^[A-Z]$/.test(suffix)) {
      setError("A branch suffix must be a single letter from A to Z.");
      return;
    }

    if (suffix && existingSuffixes.includes(suffix)) {
      setError(
        `Branch ${suffix} already exists. Select another available letter.`,
      );
      return;
    }

    setSaving(true);

    try {
      await addMemberToMembershipWithGroups({
        membershipRowId: resolvedMembershipId,
        branchSuffix: suffix,
        relationshipToHead: form.relationship_to_head || null,
        dateOfMarriage: needsWeddingDate ? form.date_of_marriage : null,
        groupIds: selectedGroupIds,
        member: {
          name: form.name.trim(),
          gender: form.gender || null,
          date_of_birth: form.date_of_birth || null,
          marital_status: isSpouse ? "Married" : form.marital_status,
          occupation_or_studying:
            form.occupation_or_studying.trim() || null,
          phone_number: form.phone_number.trim() || null,
          email: form.email.trim() || null,
        },
      });

      await onCreated?.();
      onClose();
    } catch (err) {
      setError(err.message || "Could not add this member.");
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-[#24251F]/40 p-2 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-member-title"
        className="my-auto flex max-h-[calc(100dvh-1rem)] w-full max-w-[1000px] flex-col overflow-hidden rounded-[20px] border border-white/70 dark:border-transparent bg-[#F7F6F2] dark:bg-[#1C1C1C] shadow-[0_18px_55px_rgba(25,25,20,0.20)] sm:max-h-[calc(100dvh-2rem)]"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#242424] px-5 py-4 sm:px-7">
          <div>
            <h2
              id="add-member-title"
              className="text-[17px] font-semibold tracking-[-0.3px] text-[#292A26] dark:text-[#F1F1EC]"
            >
              Add member
            </h2>
            <p className="mt-1 text-[12px] text-[#85857E] dark:text-[#A5A59D]">
              Add a person to this membership.
            </p>
            <p className="mt-2 text-[11px] text-[#929189] dark:text-[#929189]">
              Membership number:{" "}
              <span className="font-semibold text-[#53564F] dark:text-[#D0D0C7]">
                {membership?.membership_number || "Not assigned"}
              </span>
              {membership?.membership_id && (
                <>
                  {" · "}Permanent ID:{" "}
                  <span className="font-mono text-[#53564F] dark:text-[#D0D0C7]">
                    {membership.membership_id}
                  </span>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close add member form"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#2A2A2A] text-[#686960] dark:text-[#C5C5BB] transition hover:bg-[#F4F3F0] dark:hover:bg-[#353535] disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="grid min-h-0 grid-cols-1 items-start gap-4 overflow-y-auto p-3 sm:p-5 xl:grid-cols-2"
        >
          <Section
            icon={UserRound}
            title="Personal information"
            subtitle="The database generates the person's permanent Person ID."
          >
            <Field
              label="Full name"
              name="name"
              form={form}
              onChange={handleChange}
              required
              placeholder="Enter full name"
            />

            <SelectField
              label="Gender"
              name="gender"
              form={form}
              onChange={handleChange}
              required
              options={[
                { value: "Male", label: "Male" },
                { value: "Female", label: "Female" },
                { value: "Other", label: "Other" },
                {
                  value: "Prefer not to say",
                  label: "Prefer not to say",
                },
              ]}
            />

            <Field
              label="Date of birth"
              name="date_of_birth"
              form={form}
              onChange={handleChange}
              type="date"
            />

            <SelectField
              label="Marital status"
              name="marital_status"
              form={form}
              onChange={handleChange}
              required
              disabled={isSpouse}
              options={[
                { value: "Unmarried", label: "Unmarried" },
                { value: "Married", label: "Married" },
                { value: "Widowed", label: "Widowed" },
                { value: "Divorced", label: "Divorced" },
                { value: "Separated", label: "Separated" },
                { value: "Unknown", label: "Unknown" },
              ]}
            />

            <Field
              label="Occupation / studying"
              name="occupation_or_studying"
              form={form}
              onChange={handleChange}
              placeholder="Occupation or course"
            />

            <Field
              label="Personal phone"
              name="phone_number"
              form={form}
              onChange={handleChange}
              type="tel"
            />

            <Field
              label="Personal email"
              name="email"
              form={form}
              onChange={handleChange}
              type="email"
            />

            <SelectField
              label="Relationship to household head"
              name="relationship_to_head"
              form={form}
              onChange={handleChange}
              required
              options={[
                { value: "", label: "Select relationship" },
                { value: "Spouse", label: "Spouse" },
                { value: "Son", label: "Son" },
                { value: "Daughter", label: "Daughter" },
                { value: "Father", label: "Father" },
                { value: "Mother", label: "Mother" },
                { value: "Brother", label: "Brother" },
                { value: "Sister", label: "Sister" },
                { value: "Grandparent", label: "Grandparent" },
                { value: "Grandchild", label: "Grandchild" },
                { value: "Guardian", label: "Guardian" },
                { value: "Other", label: "Other" },
              ]}
            />

            {needsWeddingDate && (
              <div className="sm:col-span-2">
                <Field
                  label="Wedding date"
                  name="date_of_marriage"
                  form={form}
                  onChange={handleChange}
                  type="date"
                  required
                  disabled={isSpouse && Boolean(headWeddingDate)}
                />

                {isSpouse && headWeddingDate ? (
                  <p className="mt-2 text-[11px] leading-5 text-[#54765D] dark:text-[#86C99B]">
                    <Heart size={12} className="mr-1 inline" />
                    Using the wedding date already recorded for the household
                    head.
                  </p>
                ) : (
                  <p className="mt-2 text-[11px] leading-5 text-[#85857E] dark:text-[#A5A59D]">
                    Enter the wedding date. It is saved with the spouse
                    relationship.
                  </p>
                )}
              </div>
            )}
          </Section>

          <div className="min-w-0 space-y-4">
            <Section
              icon={Users}
              title="Household assignment"
              subtitle="Choose the main household or assign the person to a lettered branch."
            >
              <button
                type="button"
                onClick={() => {
                  setAssignmentType("main");
                  setBranchSuffix("");
                }}
                className={`rounded-xl border p-3.5 text-left transition ${
                  assignmentType === "main"
                    ? "border-[var(--accent-border)] bg-[var(--accent-light)] dark:border-transparent dark:bg-[#303030]"
                    : "border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#242424] hover:bg-[#F8F7F4] dark:hover:bg-[#303030]"
                }`}
              >
                <span className="block text-[12px] font-semibold text-[#292A26] dark:text-[#F1F1EC]">
                  Main household
                </span>
                <span className="mt-1 block text-[11px] text-[#85857E] dark:text-[#A5A59D]">
                  No branch suffix
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAssignmentType("branch")}
                className={`rounded-xl border p-3.5 text-left transition ${
                  assignmentType === "branch"
                    ? "border-[var(--accent-border)] bg-[var(--accent-light)] dark:border-transparent dark:bg-[#303030]"
                    : "border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#242424] hover:bg-[#F8F7F4] dark:hover:bg-[#303030]"
                }`}
              >
                <span className="block text-[12px] font-semibold text-[#292A26] dark:text-[#F1F1EC]">
                  Lettered branch
                </span>
                <span className="mt-1 block text-[11px] text-[#85857E] dark:text-[#A5A59D]">
                  Example: Branch A
                </span>
              </button>

              {assignmentType === "branch" && (
                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Branch letter
                    <select
                      value={branchSuffix}
                      onChange={(event) => setBranchSuffix(event.target.value)}
                      required
                      className={inputClass}
                    >
                      <option value="">Select an available letter</option>
                      {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => (
                        <option
                          key={letter}
                          value={letter}
                          disabled={existingSuffixes.includes(letter)}
                        >
                          {letter}
                          {existingSuffixes.includes(letter)
                            ? " (already used)"
                            : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </Section>

            <GroupMultiSelect
              selectedIds={selectedGroupIds}
              onChange={setSelectedGroupIds}
              disabled={saving}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-[12px] leading-5 text-red-700 dark:text-red-300 xl:col-span-2"
            >
              {error}
            </p>
          )}

          <footer className="flex flex-col-reverse gap-2 border-t border-[#E7E6E0] dark:border-transparent pt-4 sm:flex-row sm:justify-end xl:col-span-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-[10px] border border-[#E5E4DF] dark:border-transparent bg-white dark:bg-[#292929] px-5 py-3 text-[12px] font-semibold text-[#55564F] dark:text-[#D0D0C7] transition hover:bg-[#F4F3F0] dark:hover:bg-[#353535] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-[10px] border border-[var(--accent)] bg-[var(--accent)] px-5 py-3 text-[12px] font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving member..." : "Save member"}
            </button>
          </footer>
        </form>
      </section>
    </div>,
    document.body,
  );
}