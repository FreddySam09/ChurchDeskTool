
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { GitBranch, Users, ChevronRight, Crown } from "lucide-react";

const normalize = (value) =>
  String(value ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");

function initials(name) {
  return (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function isParentRelationship(type) {
  return ["parent", "father", "mother"].includes(normalize(type));
}

function isChildRelationship(type) {
  return ["child", "son", "daughter"].includes(normalize(type));
}

function isSpouseRelationship(type) {
  return normalize(type) === "spouse";
}

function getRelationshipGraph(relationships = []) {
  const parents = new Map();
  const children = new Map();
  const spouses = new Map();

  const add = (map, key, value) => {
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(value);
  };

  relationships.forEach((relationship) => {
    const first = relationship.member_id;
    const second = relationship.related_member_id;
    const type = relationship.relationship_type;

    if (!first || !second || first === second) return;

    if (isSpouseRelationship(type)) {
      add(spouses, first, second);
      add(spouses, second, first);
    } else if (isParentRelationship(type)) {
      add(parents, second, first);
      add(children, first, second);
    } else if (isChildRelationship(type)) {
      add(parents, first, second);
      add(children, second, first);
    }
  });

  return { parents, children, spouses };
}

function getSet(map, id) {
  return [...(map.get(id) || [])];
}

function getCouple(member, peopleById, graph) {
  if (!member) return [];

  const spouseIds = getSet(graph.spouses, member.id);
  const spouse = spouseIds
    .map((id) => peopleById.get(id))
    .find(Boolean);

  return spouse ? [member, spouse] : [member];
}

function MemberCard({ member, membershipRowId, isHead = false }) {
  const navigate = useNavigate();

  if (!member) return null;

  const external = Boolean(member.is_external_membership);

  return (
    <button
      type="button"
      onClick={() =>
        navigate(`/members/${member.id}`, {
          state: { returnTo: `/memberships/${membershipRowId}` },
        })
      }
      className={`relative z-10 flex w-full min-w-0 items-center gap-3 rounded-[15px] border px-3 py-3 text-left transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 ${
        external
          ? "border-dashed border-[#AAA2B5] bg-[#FAF9FC] dark:border-[#77717F] dark:bg-[#242326]"
          : "border-[#E7E6E0] bg-white dark:border-transparent dark:bg-[#292929]"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
          isHead
            ? "bg-[var(--accent)] text-white"
            : "bg-[#EEEDE8] text-[#66675F] dark:bg-[#3A3A3A] dark:text-[#DDD]"
        }`}
      >
        {initials(member.name)}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          {isHead && (
            <Crown size={12} className="shrink-0 text-[var(--accent-dark)]" />
          )}
          <span className="truncate text-[12px] font-semibold text-[#292A26] dark:text-[#F0F0F0]">
            {member.name || "Unnamed person"}
          </span>
        </span>

        <span className="mt-0.5 block truncate font-mono text-[9px] text-[#929189] dark:text-[#A5A5A5]">
          {member.person_id || "Person ID not assigned"}
        </span>

        {isHead && (
          <span className="mt-1 block text-[9px] font-semibold uppercase tracking-wider text-[var(--accent-dark)]">
            Membership head
          </span>
        )}

        {external && (
          <span className="mt-1 block truncate text-[9px] text-[#806B9B] dark:text-[#B9A9D5]">
            {member.current_membership_label || "Other membership"}
          </span>
        )}
      </span>

      <ChevronRight
        size={13}
        className="shrink-0 text-[#AAA] opacity-0 transition group-hover:opacity-100"
      />
    </button>
  );
}

function Couple({ members, membershipRowId, headId }) {
  if (!members.length) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {members.map((member, index) => (
        <div key={member.id} className="flex items-center gap-3">
          {index > 0 && (
            <span
              className="h-px w-5 shrink-0 bg-[#BDBBB3] dark:bg-[#666]"
              aria-hidden="true"
            />
          )}
          <div className="w-[220px] max-w-full">
            <MemberCard
              member={member}
              membershipRowId={membershipRowId}
              isHead={member.id === headId}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function VerticalLine({ height = 28 }) {
  return (
    <div
      className="mx-auto w-px bg-[#BDBBB3] dark:bg-[#666]"
      style={{ height }}
      aria-hidden="true"
    />
  );
}

function BranchCard({ branch, membershipRowId, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(branch)}
      className="relative z-10 flex w-[220px] max-w-full items-center gap-3 rounded-[15px] border border-[#DCDAD2] bg-[#F5F4F0] p-3 text-left transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-light)] dark:border-transparent dark:bg-[#292929] dark:hover:bg-[#333]"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8E7E0] font-mono text-[12px] font-semibold text-[#55564F] dark:bg-[#3A3A3A] dark:text-[#DDD]">
        {branch.suffix || "—"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] font-semibold text-[#292A26] dark:text-[#EEE]">
          {branch.branch_name || `Branch ${branch.suffix || ""}`}
        </span>
        <span className="mt-0.5 block truncate font-mono text-[9px] text-[#85857E] dark:text-[#999]">
          {branch.display_number || branch.suffix}
        </span>
        <span className="mt-1 block text-[9px] text-[#77786F] dark:text-[#AAA]">
          Linked membership
        </span>
      </span>
      <ChevronRight size={13} className="shrink-0 text-[#929189]" />
    </button>
  );
}

export default function MembershipStructure({
  membership,
  membershipRowId,
  head,
  mainMembers = [],
  branches = [],
  relationships = [],
}) {
  const navigate = useNavigate();

  const peopleById = useMemo(() => {
    const map = new Map();
    mainMembers.forEach((member) => map.set(member.id, member));
    if (head) map.set(head.id, head);

    branches.forEach((branch) => {
      const person = branch.member || branch.person || branch.members?.[0];
      if (person) map.set(person.id, person);
    });

    return map;
  }, [mainMembers, head, branches]);

  const graph = useMemo(
    () => getRelationshipGraph(relationships),
    [relationships],
  );

  const activeBranches = branches.filter(
    (branch) => branch.branch_status === "Active",
  );

  const branchMemberIds = new Set(
    activeBranches
      .map((branch) => branch.member || branch.person || branch.members?.[0])
      .filter(Boolean)
      .map((member) => member.id),
  );

  // The head's parents are the generation above the head.
  const parentIds = head ? getSet(graph.parents, head.id) : [];
  const parent = parentIds
    .map((id) => peopleById.get(id))
    .find(Boolean);

  // Include the parent's spouse as the other grandparent.
  const grandparentCouple = parent
    ? getCouple(parent, peopleById, graph)
    : [];

  // The head and spouse are always represented as a couple.
  const headCouple = head
    ? getCouple(head, peopleById, graph)
    : [];

  // Direct children of either member of the head couple.
  const childIds = new Set(
    headCouple.flatMap((person) => getSet(graph.children, person.id)),
  );

  const children = [...childIds]
    .filter((id) => !branchMemberIds.has(id))
    .map((id) => peopleById.get(id))
    .filter(Boolean)
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  // Branches are placed alongside children at the same generation.
  const childLevelItems = [
    ...children.map((member) => ({ type: "person", member })),
    ...activeBranches.map((branch) => ({ type: "branch", branch })),
  ];

  function openBranch(branch) {
    if (!branch?.id) return;

    navigate(`/memberships/${membershipRowId}?branchId=${branch.id}`, {
      state: {
        from: "membership-details",
        parentPath: `/memberships/${membershipRowId}`,
      },
    });
  }

  return (
    <section className="w-full overflow-hidden rounded-[18px] border border-[#E7E6E0] bg-white shadow-[0_2px_10px_rgba(35,35,28,0.045)] dark:border-transparent dark:bg-[#1D1D1D] dark:shadow-none">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAE4] bg-[#F7F6F2] px-5 py-4 dark:border-[#292929] dark:bg-[#222222]">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent-dark)]">
            <GitBranch size={17} />
          </span>
          <div>
            <h2 className="text-[14px] font-semibold text-[#292A26] dark:text-[#F0F0F0]">
              Membership structure
            </h2>
            <p className="mt-0.5 text-[11px] text-[#85857E] dark:text-[#A5A5A5]">
              Family relationships and linked branches
            </p>
          </div>
        </div>

        <span className="rounded-full bg-white px-3 py-1.5 text-[10px] text-[#77786F] dark:bg-[#303030] dark:text-[#C5C5C5]">
          {peopleById.size} people · {activeBranches.length} branches
        </span>
      </header>

      <div className="p-4 sm:p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4 text-[10px] text-[#85857E] dark:text-[#A5A5A5]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
            Membership head
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#999]" />
            Family member
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-dashed border-[#999]" />
            Other membership
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#AAA]" />
            Branch record
          </span>
        </div>

        <div className="mx-auto flex w-full max-w-[680px] flex-col items-center">
          {/* Grandparents */}
          {grandparentCouple.length > 0 && (
            <>
              <Couple
                members={grandparentCouple}
                membershipRowId={membershipRowId}
                headId={head?.id}
              />
              <VerticalLine />
            </>
          )}

          {/* Head and spouse */}
          <Couple
            members={headCouple}
            membershipRowId={membershipRowId}
            headId={head?.id}
          />

          {/* Couple connector to children and branches */}
          {childLevelItems.length > 0 && (
            <>
              <VerticalLine height={30} />

              <div className="relative w-full">
                {/* Horizontal sibling/branch rail */}
                {childLevelItems.length > 1 && (
                  <div
                    className="absolute left-[12%] right-[12%] top-0 h-px bg-[#BDBBB3] dark:bg-[#666]"
                    aria-hidden="true"
                  />
                )}

                <div className="flex flex-wrap justify-center gap-x-5 gap-y-7">
                  {childLevelItems.map((item) => (
                    <div
                      key={
                        item.type === "person"
                          ? `person-${item.member.id}`
                          : `branch-${item.branch.id}`
                      }
                      className="relative flex w-full max-w-[230px] min-w-0 flex-col items-center pt-6 sm:w-[calc(50%-12px)]"
                    >
                      <span
                        className="absolute left-1/2 top-0 h-6 w-px -translate-x-1/2 bg-[#BDBBB3] dark:bg-[#666]"
                        aria-hidden="true"
                      />

                      {item.type === "person" ? (
                        <MemberCard
                          member={item.member}
                          membershipRowId={membershipRowId}
                        />
                      ) : (
                        <>
                          <BranchCard
                            branch={item.branch}
                            membershipRowId={membershipRowId}
                            onOpen={openBranch}
                          />

                          {(() => {
                            const branchPerson =
                              item.branch.member ||
                              item.branch.person ||
                              item.branch.members?.[0];

                            if (!branchPerson) return null;

                            const branchChildren = getSet(
                              graph.children,
                              branchPerson.id,
                            )
                              .map((id) => peopleById.get(id))
                              .filter(Boolean);

                            return (
                              <>
                                <VerticalLine height={24} />
                                <MemberCard
                                  member={branchPerson}
                                  membershipRowId={membershipRowId}
                                />

                                {branchChildren.map((child) => (
                                  <div
                                    key={child.id}
                                    className="flex w-full flex-col items-center"
                                  >
                                    <VerticalLine height={22} />
                                    <MemberCard
                                      member={child}
                                      membershipRowId={membershipRowId}
                                    />
                                  </div>
                                ))}
                              </>
                            );
                          })()}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {!head && (
            <p className="rounded-xl border border-dashed border-[#DAD8D0] px-4 py-5 text-center text-[12px] text-[#85857E] dark:border-[#444] dark:text-[#A5A5A5]">
              No membership head is assigned to this record.
            </p>
          )}
        </div>

        <div className="mt-7 flex items-center justify-center gap-1.5 text-center text-[10px] text-[#929189] dark:text-[#999]">
          <Users size={12} />
          Select a person to view their profile, or a branch to open its membership
        </div>
      </div>
    </section>
  );
}
