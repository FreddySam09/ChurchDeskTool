
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowDownToLine,
  ChevronRight,
  RefreshCw,
  Users,
} from "lucide-react";
import { getMemberDirectory } from "../../services/membershipService";
import { useAuth } from "../auth/AuthContext";

const STATUS_OPTIONS = ["Active", "Inactive"];

const inputClass =
  "min-h-[44px] w-full rounded-xl border border-[#E7E6E0] bg-white px-3.5 py-2.5 text-[12px] text-[#292A26] outline-none transition placeholder:text-[#A09F98] hover:border-[#D3D1C8] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 dark:border-transparent dark:bg-[#252525] dark:text-[#F1F1EC] dark:hover:bg-[#2B2B2B] dark:focus:border-[var(--accent)]";

function displayValue(value) {
  return value === null || value === undefined || value === ""
    ? "Not Recorded"
    : String(value);
}

function StatusBadge({ status }) {
  const styles = {
    Active:
      "bg-[#E7F1E9] text-[#28613F] dark:bg-[#26382D] dark:text-[#A5D5B2]",
    Inactive:
      "bg-[#EFEEE9] text-[#77766F] dark:bg-[#303030] dark:text-[#B5B5AE]",
    Deceased:
      "bg-[#F5E9E6] text-[#A65C50] dark:bg-[#3B2B29] dark:text-[#E6A69B]",
    Transferred:
      "bg-[#F4EEDF] text-[#98783B] dark:bg-[#393326] dark:text-[#DCC58B]",
    "Left Church":
      "bg-[#F4EEDF] text-[#98783B] dark:bg-[#393326] dark:text-[#DCC58B]",
    Removed:
      "bg-[#F5E9E6] text-[#A65C50] dark:bg-[#3B2B29] dark:text-[#E6A69B]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
        styles[status] ??
        "bg-[#F1F0EC] text-[#77766F] dark:bg-[#303030] dark:text-[#B5B5AE]"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {status || "Unknown"}
    </span>
  );
}

function getSearchFromParams(params) {
  // These facets use the directory's existing multi-field search.
  // Gender and group have their own dedicated filters.
  return [
    params.get("area"),
    params.get("occupation"),
    params.get("phone"),
    params.get("email"),
    params.get("q"),
  ]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(" ");
}

export default function MemberList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    role,
    permissions,
    assignedFellowshipIds = [],
  } = useAuth();

  const isFellowshipLeader = role === "Fellowship Leader";
  const canExport = permissions.canDownload("membership");

  const assignedIdSet = useMemo(
    () => new Set((assignedFellowshipIds || []).map(String)),
    [assignedFellowshipIds],
  );

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(() =>
    getSearchFromParams(searchParams),
  );
  const [membershipFilter, setMembershipFilter] = useState(
    () => searchParams.get("membership") || "All",
  );
  const [genderFilter, setGenderFilter] = useState(
    () => searchParams.get("gender") || "All",
  );
  const [groupFilter, setGroupFilter] = useState(
    () => searchParams.get("group") || "All",
  );
  const [statusFilter, setStatusFilter] = useState(
    () => searchParams.get("status") || "All",
  );

  // Apply search filters whenever navigation supplies new URL parameters.
  useEffect(() => {
    setSearch(getSearchFromParams(searchParams));
    setMembershipFilter(searchParams.get("membership") || "All");
    setGenderFilter(searchParams.get("gender") || "All");
    setGroupFilter(searchParams.get("group") || "All");
    setStatusFilter(searchParams.get("status") || "All");
  }, [searchParams]);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getMemberDirectory();
      setMembers(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || "Unable to load members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  /*
   * Fellowship Leaders must only see members who have an
   * assignment to at least one of their assigned fellowships.
   *
   * The member directory returns member.groups. We use the
   * group IDs from that returned data and compare them with
   * assignedFellowshipIds from AuthContext.
   *
   * If the assignment IDs are unavailable, do not fall back
   * to showing the entire directory.
   */
  const scopedMembers = useMemo(() => {
    if (!isFellowshipLeader) return members;

    if (assignedIdSet.size === 0) return [];

    return members.filter((member) =>
      (member.groups ?? []).some((group) =>
        assignedIdSet.has(String(group.id)),
      ),
    );
  }, [members, isFellowshipLeader, assignedIdSet]);

  const membershipOptions = useMemo(() => {
    const options = new Map();

    scopedMembers.forEach((member) => {
      if (member.membership_row_id) {
        options.set(member.membership_row_id, {
          id: member.membership_row_id,
          number: member.display_membership_number,
        });
      }
    });

    return [...options.values()].sort((a, b) =>
      String(a.number).localeCompare(String(b.number), undefined, {
        numeric: true,
      }),
    );
  }, [scopedMembers]);

  const groupOptions = useMemo(() => {
    const names = new Set();

    scopedMembers.forEach((member) => {
      (member.groups ?? []).forEach((group) => {
        if (
          !isFellowshipLeader ||
          assignedIdSet.has(String(group.id))
        ) {
          names.add(group.name);
        }
      });
    });

    return [...names].sort((a, b) => a.localeCompare(b));
  }, [scopedMembers, isFellowshipLeader, assignedIdSet]);

  const filteredMembers = useMemo(() => {
    // Split the search into individual terms.
    // Every term must match somewhere in the member's information.
    const searchTerms = search
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    return scopedMembers
      .filter((member) => {
        if (
          membershipFilter !== "All" &&
          member.membership_row_id !== membershipFilter
        ) {
          return false;
        }

        if (genderFilter !== "All" && member.gender !== genderFilter) {
          return false;
        }

        if (
          groupFilter !== "All" &&
          !(member.groups ?? []).some(
            (group) =>
              group.name === groupFilter &&
              (!isFellowshipLeader ||
                assignedIdSet.has(String(group.id))),
          )
        ) {
          return false;
        }

        if (statusFilter !== "All" && member.status !== statusFilter) {
          return false;
        }

        if (searchTerms.length === 0) return true;

        const visibleGroups = (member.groups ?? []).filter(
          (group) =>
            !isFellowshipLeader ||
            assignedIdSet.has(String(group.id)),
        );

        // Search across personal, membership, location and ministry details.
        const searchableFields = [
          member.name,
          member.person_id,
          member.membership_id,
          member.membership_number,
          member.display_membership_number,
          member.relationship_to_head,
          member.gender,
          member.date_of_birth,
          member.marital_status,
          member.baptism_status,
          member.date_of_baptism,

          // Occupation / education
          member.occupation_or_studying,

          // Contact information
          member.phone_number,
          member.email,

          // Membership location
          member.membership_area,
          member.membership_city,

          // Membership details
          member.membership_status,

          // Fellowship and ministry names and roles
          ...visibleGroups.flatMap((group) => [
            group.name,
            group.role,
          ]),
        ];

        const searchableText = searchableFields
          .filter((value) => value !== null && value !== undefined)
          .map((value) => String(value).toLowerCase())
          .join(" ");

        // All terms must match, regardless of which field contains them.
        return searchTerms.every((term) =>
          searchableText.includes(term),
        );
      })
      .sort((a, b) => {
        const aInactive = a.status !== "Active";
        const bInactive = b.status !== "Active";

        if (aInactive !== bInactive) {
          return aInactive ? 1 : -1;
        }

        return (
          String(a.display_membership_number ?? "").localeCompare(
            String(b.display_membership_number ?? ""),
            undefined,
            { numeric: true },
          ) || String(a.name ?? "").localeCompare(String(b.name ?? ""))
        );
      });
  }, [
    scopedMembers,
    search,
    membershipFilter,
    genderFilter,
    groupFilter,
    statusFilter,
    isFellowshipLeader,
    assignedIdSet,
  ]);

  function exportCsv() {
    if (!canExport) return;

    const headers = [
      "Name",
      "Person ID",
      "Membership Number",
      "Membership ID",
      "Relationship",
      "Gender",
      "Date of Birth",
      "Phone",
      "Email",
      "Marital Status",
      "Fellowships",
      "Status",
    ];

    const rows = filteredMembers.map((member) => {
      const visibleGroups = (member.groups ?? []).filter(
        (group) =>
          !isFellowshipLeader ||
          assignedIdSet.has(String(group.id)),
      );

      return [
        member.name,
        member.person_id,
        member.display_membership_number,
        member.membership_id,
        member.relationship_to_head,
        member.gender,
        member.date_of_birth,
        member.phone_number,
        member.email,
        member.marital_status,
        visibleGroups.map((group) => group.name).join("; "),
        member.status,
      ];
    });

    const escapeCsv = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "church-desk-members.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function clearFilters() {
    setSearch("");
    setMembershipFilter("All");
    setGenderFilter("All");
    setGroupFilter("All");
    setStatusFilter("All");
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[25px] font-semibold tracking-[-0.8px] text-[#292A26] dark:text-[#F1F1EC]">
            Members
          </h1>

          <p className="mt-1 text-[12px] text-[#85857E] dark:text-[#A5A59D]">
            Individual member directory · {scopedMembers.length} members
          </p>

          {isFellowshipLeader && (
            <p className="mt-1 text-[11px] text-[#85857E] dark:text-[#A5A59D]">
              Showing members belonging to your assigned fellowships.
            </p>
          )}
        </div>

        {canExport && (
          <button
            type="button"
            onClick={exportCsv}
            disabled={loading || filteredMembers.length === 0}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#292A26] px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-[#41423D] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#E9E7E0] dark:text-[#25251F] dark:hover:bg-white"
          >
            <ArrowDownToLine size={15} />
            Export CSV
          </button>
        )}
      </header>

      {isFellowshipLeader && assignedIdSet.size === 0 && (
        <section
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[12px] text-amber-800 dark:border-amber-900/40 dark:bg-[#30291D] dark:text-[#E5C98D]"
        >
          No fellowships have been assigned to your account. Contact an
          administrator to get access.
        </section>
      )}

      <section className="rounded-2xl border border-[#E7E6E0] bg-white p-4 dark:border-transparent dark:bg-[#1C1C1C] sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label>
            <span className="sr-only">Search members</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search members..."
              className={inputClass}
            />
          </label>

          <select
            value={membershipFilter}
            onChange={(event) => setMembershipFilter(event.target.value)}
            className={inputClass}
          >
            <option value="All">All Memberships</option>
            {membershipOptions.map((item) => (
              <option key={item.id} value={item.id}>
                Membership {item.number}
              </option>
            ))}
          </select>

          <select
            value={genderFilter}
            onChange={(event) => setGenderFilter(event.target.value)}
            className={inputClass}
          >
            <option value="All">All Genders</option>
            {["Male", "Female", "Other", "Prefer not to say"].map((gender) => (
              <option key={gender} value={gender}>
                {gender}
              </option>
            ))}
          </select>

          <select
            value={groupFilter}
            onChange={(event) => setGroupFilter(event.target.value)}
            className={inputClass}
          >
            <option value="All">All Fellowships</option>
            {groupOptions.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={inputClass}
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEEE9] pt-4 dark:border-[#303030]">
          <p className="text-[11.5px] text-[#85857E] dark:text-[#A5A59D]">
            Showing{" "}
            <span className="font-semibold tabular-nums text-[#292A26] dark:text-[#F1F1EC]">
              {filteredMembers.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold tabular-nums text-[#292A26] dark:text-[#F1F1EC]">
              {scopedMembers.length}
            </span>{" "}
            members
          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="text-[11.5px] font-semibold text-[#77766F] transition hover:text-[#292A26] dark:text-[#B5B5AE] dark:hover:text-white"
          >
            Clear filters
          </button>
        </div>
      </section>

      {error && (
        <section
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-[#302020]"
        >
          <p className="text-[12px] font-semibold text-red-700 dark:text-red-300">
            Could not load members
          </p>

          <p className="mt-1 break-words text-[12px] text-red-600 dark:text-red-300">
            {error}
          </p>

          <button
            type="button"
            onClick={loadMembers}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-[11.5px] font-semibold text-red-700 transition hover:bg-red-50 dark:border-red-900/50 dark:bg-[#292020] dark:text-red-300"
          >
            <RefreshCw size={14} />
            Try again
          </button>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#E7E6E0] bg-white dark:border-transparent dark:bg-[#1C1C1C]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAE4] px-5 py-4 dark:border-[#303030]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1F0EC] text-[#77766F] dark:bg-[#303030] dark:text-[#C2C2BA]">
              <Users size={16} />
            </span>
            <div>
              <h2 className="text-[13px] font-semibold text-[#292A26] dark:text-[#F1F1EC]">
                Member Directory
              </h2>
              <p className="mt-0.5 text-[10px] text-[#929189] dark:text-[#999990]">
                {filteredMembers.length} records
              </p>
            </div>
          </div>

          <span className="text-[11px] text-[#929189] dark:text-[#999990]">
            Select a row to view details
          </span>
        </header>

        {loading ? (
          <div className="flex min-h-[180px] items-center justify-center gap-3 text-[12px] text-[#77766F] dark:text-[#B5B5AE]">
            <RefreshCw size={16} className="animate-spin" />
            Loading members...
          </div>
        ) : !error && filteredMembers.length === 0 ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center px-5 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F0EC] text-[#929189] dark:bg-[#303030] dark:text-[#999990]">
              <Users size={21} />
            </span>
            <p className="mt-3 text-[13px] font-semibold text-[#53544E] dark:text-[#E0E0D8]">
              No members found
            </p>
            <p className="mt-1 text-[11.5px] text-[#929189] dark:text-[#999990]">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1300px] border-collapse text-left">
              <thead>
                <tr className="bg-[#F7F6F2] dark:bg-[#242424]">
                  {[
                    "Member",
                    "Membership No.",
                    "Relationship",
                    "Gender",
                    "DOB",
                    "Phone",
                    "Email",
                    "Fellowships",
                    "Status",
                    "",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap border-b border-[#EAE8E1] px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#77766F] dark:border-[#333] dark:text-[#B5B5AE]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredMembers.map((member) => {
                  const visibleGroups = (member.groups ?? []).filter(
                    (group) =>
                      !isFellowshipLeader ||
                      assignedIdSet.has(String(group.id)),
                  );

                  return (
                    <tr
                      key={member.id}
                      tabIndex={0}
                      onClick={() => navigate(`/members/${member.id}`)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          navigate(`/members/${member.id}`);
                        }
                      }}
                      className="cursor-pointer border-b border-[#F0EFEA] transition-colors last:border-0 hover:bg-[#FAF9F6] focus-visible:bg-[#FAF9F6] focus-visible:outline-none dark:border-[#2D2D2D] dark:hover:bg-[#252525] dark:focus-visible:bg-[#252525]"
                    >
                      <td className="px-4 py-3.5">
                        <p className="whitespace-nowrap text-[11.5px] font-semibold text-[#292A26] dark:text-[#F0F0EA]">
                          {member.name}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-[#929189] dark:text-[#999990]">
                          {member.person_id || "No Person ID"}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-[11.5px] font-semibold tabular-nums text-[#292A26] dark:text-[#E5E5DE]">
                        {displayValue(member.display_membership_number)}
                      </td>

                      <td className="px-4 py-3.5 text-[11.5px] text-[#66675F] dark:text-[#C1C1B9]">
                        {displayValue(member.relationship_to_head)}
                      </td>

                      <td className="px-4 py-3.5 text-[11.5px] text-[#66675F] dark:text-[#C1C1B9]">
                        {displayValue(member.gender)}
                      </td>

                      <td className="px-4 py-3.5 text-[11.5px] tabular-nums text-[#66675F] dark:text-[#C1C1B9]">
                        {displayValue(member.date_of_birth)}
                      </td>

                      <td className="px-4 py-3.5 text-[11.5px] tabular-nums text-[#66675F] dark:text-[#C1C1B9]">
                        {displayValue(member.phone_number)}
                      </td>

                      <td className="max-w-[190px] truncate px-4 py-3.5 text-[11.5px] text-[#66675F] dark:text-[#C1C1B9]">
                        {displayValue(member.email)}
                      </td>

                      <td className="max-w-[230px] whitespace-normal px-4 py-3.5 text-[11px] leading-5 text-[#66675F] dark:text-[#C1C1B9]">
                        {visibleGroups.map((group) => group.name).join(", ") ||
                          "Not Recorded"}
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge status={member.status} />
                      </td>

                      <td className="px-4 py-3.5 text-[#A5A49B] dark:text-[#77776F]">
                        <ChevronRight size={15} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
