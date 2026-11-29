
import { useNavigate } from "react-router-dom";
import { GitBranch, Users, ChevronRight, Crown, UserRound } from "lucide-react";
import { createPortal } from "react-dom";

function initials(name) {
  return (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function MemberNode({
  member,
  membershipRowId,
  isHead = false,
}) {
  const navigate = useNavigate();

  if (!member?.id) return null;

  function openMember() {
    navigate(`/members/${member.id}`, {
      state: {
        returnTo: `/memberships/${membershipRowId}`,
      },
    });
  }

  return (
    <button
      type="button"
      onClick={openMember}
      title={`View ${member.name || "member"} details`}
      className={`group relative z-[1] flex min-w-[190px] max-w-[240px] items-center gap-3 rounded-[15px] border px-3.5 py-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:shadow-[0_5px_14px_rgba(35,35,28,0.08)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 ${
        isHead
          ? "border-[var(--accent-border)] bg-[linear-gradient(135deg,var(--accent-light),#fff_72%)]"
          : "border-[#E7E6E0] bg-white hover:bg-[#FCFBF9]"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
          isHead
            ? "bg-[var(--accent)] text-white"
            : "bg-[#EEEDE8] text-[#66675F]"
        }`}
      >
        {initials(member.name)}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          {isHead && (
            <Crown
              size={12}
              className="shrink-0 text-[var(--accent-dark)]"
            />
          )}
          <span className="block truncate text-[12px] font-semibold text-[#292A26]">
            {member.name || "Unnamed person"}
          </span>
        </span>

        <span className="mt-0.5 block truncate font-mono text-[9.5px] text-[#929189]">
          {member.person_id || "Person ID not assigned"}
        </span>

        {isHead && (
          <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-dark)]">
            Membership head
          </span>
        )}
      </span>

      <ChevronRight
        size={13}
        className="shrink-0 text-[#B5B4AD] opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
      />
    </button>
  );
}

export default function MembershipStructure({
  membership,
  membershipRowId,
  head,
  mainMembers = [],
  branches = [],
}) {
  const navigate = useNavigate();

  const mainPeople = [...mainMembers]
    .filter((member) => member.id !== head?.id)
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  const activeBranches = branches.filter(
    (branch) => branch.branch_status === "Active"
  );

  function openBranch(branch) {
    if (!branch?.id || !membershipRowId) return;

    navigate(`/memberships/${membershipRowId}?branchId=${branch.id}`, {
      state: {
        from: "membership-details",
        parentPath: `/memberships/${membershipRowId}`,
      },
    });
  }

  return (
    <section className="overflow-hidden rounded-[18px] border border-[#E7E6E0] bg-white shadow-[0_2px_10px_rgba(35,35,28,0.045)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAE4] bg-[linear-gradient(110deg,#F7F6F2_0%,#fff_75%)] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent-dark)]">
            <GitBranch size={17} />
          </span>

          <div>
            <h2 className="text-[14px] font-semibold tracking-[-0.2px] text-[#292A26]">
              Membership structure
            </h2>
            <p className="mt-0.5 text-[11px] text-[#85857E]">
              How the household and its branches are connected
            </p>
          </div>
        </div>

        <span className="rounded-lg border border-[#E7E6E0] bg-white px-3 py-1.5 text-[10px] font-medium text-[#77786F]">
          {1 + activeBranches.length} membership record
          {activeBranches.length === 0 ? "" : "s"} ·{" "}
          {(mainMembers.length || (head ? 1 : 0)) + activeBranches.length} people
        </span>
      </header>

      <div className="p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center gap-4 text-[10px] text-[#85857E]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
            Membership head
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-[#D8D6CE] bg-white" />
            Household member
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#EEEDE8]" />
            Branch record
          </span>
        </div>

        <div className="overflow-x-auto pb-3">
          <div className="min-w-[560px]">
            <div className="flex justify-center">
              <MemberNode
                member={head}
                membershipRowId={membershipRowId}
                isHead
              />
            </div>

            {(mainPeople.length > 0 || activeBranches.length > 0) && (
              <>
                <div className="mx-auto h-7 w-px bg-[#DAD8D0]" />

                <div className="relative grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-x-5 gap-y-7 border-t border-[#DAD8D0] px-2 pt-6">
                  {mainPeople.map((member) => (
                    <div
                      key={member.id}
                      className="relative flex justify-center"
                    >
                      <span className="absolute -top-6 left-1/2 h-6 w-px -translate-x-1/2 bg-[#DAD8D0]" />

                      <MemberNode
                        member={member}
                        membershipRowId={membershipRowId}
                      />
                    </div>
                  ))}

                  {activeBranches.map((branch) => {
                    const branchPerson =
                      branch.member ||
                      branch.person ||
                      branch.members?.[0] ||
                      null;

                    const displayNumber =
                      branch.display_number ||
                      `${membership?.membership_number || ""}${branch.suffix || ""}`;

                    const count =
                      branch.member_count ?? (branchPerson ? 1 : 0);

                    return (
                      <div
                        key={branch.id}
                        className="relative flex flex-col items-center"
                      >
                        <span className="absolute -top-6 left-1/2 h-6 w-px -translate-x-1/2 bg-[#DAD8D0]" />

                        <button
                          type="button"
                          onClick={() => openBranch(branch)}
                          className="group flex w-full max-w-[260px] items-center gap-3 rounded-[15px] border border-[#DCDAD2] bg-[#F5F4F0] p-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:bg-[var(--accent-light)] hover:shadow-[0_5px_14px_rgba(35,35,28,0.08)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8E7E0] font-mono text-[12px] font-semibold text-[#55564F] group-hover:bg-white">
                            {branch.suffix || "—"}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-[12px] font-semibold text-[#292A26]">
                                {branch.branch_name ||
                                  `Branch ${branch.suffix || ""}`}
                              </span>
                              <ChevronRight
                                size={13}
                                className="shrink-0 text-[#929189] transition group-hover:translate-x-0.5"
                              />
                            </span>

                            <span className="mt-0.5 block truncate font-mono text-[9.5px] text-[#85857E]">
                              {displayNumber}
                            </span>

                            <span className="mt-1 block truncate text-[10px] text-[#77786F]">
                              {branchPerson?.name || "Person not assigned"} ·{" "}
                              {count} {count === 1 ? "person" : "people"}
                            </span>
                          </span>
                        </button>

                        {branchPerson && (
                          <>
                            <span className="h-5 w-px bg-[#DAD8D0]" />

                            <div className="relative w-full max-w-[240px]">
                              <span className="absolute -top-1 left-1/2 h-1 w-px -translate-x-1/2 bg-[#DAD8D0]" />

                              <MemberNode
                                member={branchPerson}
                                membershipRowId={membershipRowId}
                              />
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {!head && (
              <p className="mx-auto mt-4 max-w-sm rounded-xl border border-dashed border-[#DAD8D0] bg-[#F8F7F4] px-4 py-5 text-center text-[12px] text-[#85857E]">
                No membership head is assigned to this record.
              </p>
            )}
          </div>
        </div>

        {mainPeople.length === 0 && activeBranches.length === 0 && head && (
          <div className="mt-5 rounded-xl border border-dashed border-[#E7E6E0] px-4 py-5 text-center">
            <UserRound
              size={18}
              className="mx-auto mb-2 text-[#A5A49B]"
            />
            <p className="text-[11px] text-[#85857E]">
              No other members or active branches are linked to this membership.
            </p>
          </div>
        )}

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[#929189]">
          <Users size={12} />
          Select a member to view their details, or a branch to open its membership
        </div>
      </div>
    </section>
  );
}
