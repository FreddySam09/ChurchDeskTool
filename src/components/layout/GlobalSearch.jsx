import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Cake,
  CalendarDays,
  FileText,
  Home,
  LoaderCircle,
  Search,
  Users,
  X,
  MapPin,
  BriefcaseBusiness,
  VenusAndMars,
  Phone,
  Mail,
  UsersRound,
} from "lucide-react";

import { useAuth } from "../../features/auth/AuthContext";
import {
  getMemberDirectory,
  getMembershipDirectory,
} from "../../services/membershipService";
import { listAnnualRegisters } from "../../features/membership/annual-register/annualRegisterService";

const PAGE_ITEMS = [
  { title: "Media Management", path: "/media-management", workspace: "media", keywords: "photos videos archive ministry" },
  { title: "Dashboard", path: "/", keywords: "home overview" },
  {
    title: "Members",
    path: "/members",
    workspace: "membership",
    keywords: "people directory persons",
  },
  {
    title: "Memberships",
    path: "/membership",
    workspace: "membership",
    keywords: "families households",
  },
  {
    title: "Annual Register",
    path: "/annual-register",
    workspace: "membership",
    keywords: "register yearly records",
  },
  {
    title: "Fellowships & Groups",
    path: "/groups",
    workspace: "groups",
    keywords: "groups fellowship ministry",
  },
  {
    title: "Communications",
    path: "/communications",
    workspace: "communications",
    keywords: "announcements messages special days birthdays wedding anniversaries",
  },
  {
    title: "Church Calendar",
    path: "/events/church-calendar",
    workspace: "events",
    keywords: "calendar events",
  },
  {
    title: "Christmas Carols",
    path: "/events/christmas-carols",
    workspace: "events",
    keywords: "carols visits",
  },
  {
    title: "Special Events",
    path: "/events/special-events",
    workspace: "events",
    keywords: "special events",
  },
  {
    title: "Leadership",
    path: "/leadership",
    workspace: "leadership",
    keywords: "leaders appointments terms",
  },
  {
    title: "Reports",
    path: "/reports",
    workspace: "reports",
    keywords: "analytics export",
  },
  {
    title: "User Management",
    path: "/users",
    roles: ["Super Admin", "Admin"],
    keywords: "users accounts permissions",
  },
];

const MONTH_ALIASES = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function matches(value, query) {
  return normalize(value).includes(normalize(query));
}

function formatDate(date) {
  if (!date) return "";

  const parsed = new Date(`${String(date).slice(0, 10)}T12:00:00`);

  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function getBirthdayMonth(query) {
  const normalized = normalize(query);

  const birthdaySearch =
    normalized.includes("birthday") ||
    normalized.includes("birthdays") ||
    normalized.includes("born") ||
    normalized.includes("birth month");

  if (!birthdaySearch) return null;

  for (const [alias, month] of Object.entries(MONTH_ALIASES)) {
    if (normalized.split(/[\s,./-]+/).includes(alias)) {
      return month;
    }
  }

  return null;
}

function getBirthdayRange(query) {
  const normalized = normalize(query);

  const isBirthdaySearch =
    normalized.includes("birthday") ||
    normalized.includes("birthdays");

  if (!isBirthdaySearch) return null;

  const match = normalized.match(
    /(\d{1,2})[-/.](\d{1,2})\s+(?:to|until|through|and)\s+(\d{1,2})[-/.](\d{1,2})/,
  );

  if (!match) return null;

  const [, startDay, startMonth, endDay, endMonth] = match;

  const validDate = (day, month) => {
    const d = Number(day);
    const m = Number(month);

    return (
      m >= 1 &&
      m <= 12 &&
      d >= 1 &&
      d <= new Date(2000, m, 0).getDate()
    );
  };

  if (
    !validDate(startDay, startMonth) ||
    !validDate(endDay, endMonth)
  ) {
    return null;
  }

  return {
    from: `${String(startMonth).padStart(2, "0")}-${String(startDay).padStart(2, "0")}`,
    to: `${String(endMonth).padStart(2, "0")}-${String(endDay).padStart(2, "0")}`,
  };
}

function getMemberSearchText(member) {
  return [
    member.name,
    member.person_id,
    member.phone_number,
    member.email,
    member.membership_number,
    member.display_membership_number,
    member.membership_area,
    member.membership_city,
    member.occupation_or_studying,
    member.marital_status,
    member.gender,
    ...(member.groups ?? []).map((group) => group.name),
  ]
    .filter(Boolean)
    .join(" ");
}

function getMembershipSearchText(membership) {
  return [
    membership.membership_number,
    membership.membership_id,
    membership.head_name,
    membership.area,
    membership.city,
    membership.membership_status,
    ...(membership.branches ?? []).map((branch) => [
      branch.suffix,
      branch.branch_name,
      branch.member_name,
    ].join(" ")),
  ]
    .filter(Boolean)
    .join(" ");
}

function getRegisterSearchText(register) {
  return [
    register.name,
    register.register_year,
    register.status,
  ].filter(Boolean).join(" ");
}

function Section({ title, count, children }) {
  if (!count) return null;

  return (
    <section className="py-2">
      <div className="flex items-center justify-between px-3 pb-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
          {title}
        </p>
        <span className="text-[10px] text-[var(--text-muted)]">
          {count}
        </span>
      </div>
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}

function ResultItem({
  icon: Icon,
  title,
  description,
  meta,
  active,
  onClick,
  onMouseEnter,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={`flex w-full min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
        active
          ? "bg-[var(--accent)]/10"
          : "hover:bg-[var(--surface-subtle)]"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          active
            ? "bg-[var(--accent)]/15 text-[var(--accent)]"
            : "bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
        }`}
      >
        <Icon size={16} strokeWidth={1.8} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] font-semibold text-[var(--text-primary)]">
          {title}
        </span>
        {description && (
          <span className="mt-0.5 block truncate text-[10px] text-[var(--text-muted)]">
            {description}
          </span>
        )}
      </span>

      {meta && (
        <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
          {meta}
        </span>
      )}

      <ArrowUpRight
        size={14}
        className="shrink-0 text-[var(--text-muted)]"
      />
    </button>
  );
}

export default function GlobalSearch() {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const {
    role,
    permissions,
    assignedFellowshipIds = [],
  } = useAuth();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const [members, setMembers] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [registers, setRegisters] = useState([]);

  const hasLoaded = useRef(false);

  const canAccess = (workspace) => {
    if (!workspace) return true;

    try {
      return permissions?.getAccess?.(workspace) !== "none";
    } catch {
      return false;
    }
  };

  const canViewFullMembership = (() => {
    try {
      return permissions?.getAccess?.("membership") === "full";
    } catch {
      return false;
    }
  })();

  const isFellowshipLeader = role === "Fellowship Leader";

  const visibleMembers = useMemo(() => {
    if (!isFellowshipLeader) return members;

    const allowedIds = new Set(assignedFellowshipIds.map(String));

    return members.filter((member) =>
      (member.groups ?? []).some((group) =>
        allowedIds.has(String(group.id)),
      ),
    );
  }, [members, isFellowshipLeader, assignedFellowshipIds]);

  const availablePages = useMemo(
    () =>
      PAGE_ITEMS.filter((page) => {
        if (page.roles && !page.roles.includes(role)) return false;
        if (page.workspace && !canAccess(page.workspace)) return false;
        return true;
      }),
    [role, permissions],
  );

  useEffect(() => {
    function handleOutsideClick(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }

      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (query.trim().length < 2 || hasLoaded.current) return;

    let cancelled = false;

    async function loadSearchData() {
      setLoading(true);
      setError("");

      try {
        const tasks = [];

        if (canAccess("membership")) {
          tasks.push(
            getMemberDirectory().then((result) => ({
              type: "members",
              data: result ?? [],
            })),
          );

          if (canViewFullMembership) {
            tasks.push(
              getMembershipDirectory().then((result) => ({
                type: "memberships",
                data: result?.memberships ?? [],
              })),
            );

            tasks.push(
              listAnnualRegisters().then((result) => ({
                type: "registers",
                data: result ?? [],
              })),
            );
          }
        }

        const results = await Promise.all(tasks);

        if (cancelled) return;

        for (const result of results) {
          if (result.type === "members") setMembers(result.data);
          if (result.type === "memberships") setMemberships(result.data);
          if (result.type === "registers") setRegisters(result.data);
        }

        hasLoaded.current = true;
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError?.message || "Unable to load search results.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = window.setTimeout(loadSearchData, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, role, permissions, canViewFullMembership]);

  const results = useMemo(() => {
    const term = normalize(query);

    if (!term) {
      return {
        pages: [],
        members: [],
        memberships: [],
        registers: [],
        birthdays: [],
        facets: [],
      };
    }

    const birthdayMonth = getBirthdayMonth(term);
    const birthdayRange = getBirthdayRange(term);

    const pageResults = availablePages
      .filter((page) =>
        matches(`${page.title} ${page.keywords}`, term),
      )
      .slice(0, 5);

    const memberResults = visibleMembers
      .filter((member) => matches(getMemberSearchText(member), term))
      .slice(0, 6);

    const membershipResults = canViewFullMembership
      ? memberships
          .filter((membership) =>
            matches(getMembershipSearchText(membership), term),
          )
          .slice(0, 5)
      : [];

    const registerResults = canViewFullMembership
      ? registers
          .filter((register) =>
            matches(getRegisterSearchText(register), term),
          )
          .slice(0, 4)
      : [];

    const birthdayResults =
      birthdayMonth !== null
        ? visibleMembers
            .filter((member) => {
              if (!member.date_of_birth) return false;

              const date = new Date(
                `${String(member.date_of_birth).slice(0, 10)}T12:00:00`,
              );

              return (
                !Number.isNaN(date.getTime()) &&
                date.getMonth() === birthdayMonth
              );
            })
            .sort((a, b) =>
              String(a.date_of_birth).slice(8, 10).localeCompare(
                String(b.date_of_birth).slice(8, 10),
                undefined,
                { numeric: true },
              ),
            )
            .slice(0, 8)
        : [];

    const facetMap = new Map();

    const addFacet = (type, value, icon, count) => {
      if (!value) return;

      const key = `${type}:${normalize(value)}`;

      if (!facetMap.has(key)) {
        facetMap.set(key, {
          type,
          value: String(value),
          icon,
          count: count ?? 0,
        });
      }
    };

    const matchingMembers = visibleMembers.filter((member) =>
      matches(getMemberSearchText(member), term),
    );

    // Area facets
    const areas = new Map();

    visibleMembers.forEach((member) => {
      const area = member.membership_area;

      if (!area || !matches(area, term)) return;

      areas.set(area, (areas.get(area) ?? 0) + 1);
    });

    areas.forEach((count, value) =>
      addFacet("area", value, MapPin, count),
    );

    // Occupation / education facets
    const occupations = new Map();

    visibleMembers.forEach((member) => {
      const occupation = member.occupation_or_studying;

      if (!occupation || !matches(occupation, term)) return;

      occupations.set(
        occupation,
        (occupations.get(occupation) ?? 0) + 1,
      );
    });

    occupations.forEach((count, value) =>
      addFacet("occupation", value, BriefcaseBusiness, count),
    );

    // Gender facets
    const genders = new Map();

    visibleMembers.forEach((member) => {
      const gender = member.gender;

      if (!gender || !matches(gender, term)) return;

      genders.set(gender, (genders.get(gender) ?? 0) + 1);
    });

    genders.forEach((count, value) =>
      addFacet("gender", value, VenusAndMars, count),
    );

    // Phone facets
    visibleMembers.forEach((member) => {
      if (
        member.phone_number &&
        matches(member.phone_number, term)
      ) {
        addFacet(
          "phone",
          member.phone_number,
          Phone,
          1,
        );
      }
    });

    // Email facets
    visibleMembers.forEach((member) => {
      if (member.email && matches(member.email, term)) {
        addFacet("email", member.email, Mail, 1);
      }
    });

    // Fellowship and group facets
    const groups = new Map();

    visibleMembers.forEach((member) => {
      (member.groups ?? []).forEach((group) => {
        if (!group.name || !matches(group.name, term)) return;

        groups.set(
          group.name,
          (groups.get(group.name) ?? 0) + 1,
        );
      });
    });

    groups.forEach((count, value) =>
      addFacet("group", value, UsersRound, count),
    );

    const facets = [...facetMap.values()].slice(0, 12);

    return {
      pages: pageResults,
      members: memberResults,
      memberships: membershipResults,
      registers: registerResults,
      birthdays: birthdayResults,
      birthdayRange,
      facets,
      matchingMembers,
    };
  }, [
    query,
    availablePages,
    visibleMembers,
    memberships,
    registers,
    canViewFullMembership,
  ]);

  const flatResults = useMemo(() => [
    ...results.pages.map((item) => ({
      type: "page",
      path: item.path,
    })),
    ...results.members.map((item) => ({
      type: "member",
      path: `/members/${item.id}`,
    })),
    ...results.memberships.map((item) => ({
      type: "membership",
      path: `/memberships/${item.id}`,
    })),
    ...results.registers.map(() => ({
      type: "register",
      path: "/annual-register",
    })),
    ...results.birthdays.map((item) => ({
      type: "birthday",
      path: `/members/${item.id}`,
    })),
    ...(results.facets ?? []).map((item) => ({
      type: "facet",
      path: `/members?${new URLSearchParams({
        [item.type]: item.value,
      }).toString()}`,
    })),
    ...(results.birthdayRange
      ? [{
          type: "birthday-range",
          path: `/communications?tab=special-days&from=${encodeURIComponent(results.birthdayRange.from)}&to=${encodeURIComponent(results.birthdayRange.to)}`,
        }]
      : []),
  ], [results]);

  function openResult(path) {
    setOpen(false);
    setQuery("");
    navigate(path);
  }

  function handleInputKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) =>
        Math.min(current + 1, flatResults.length - 1),
      );
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    }

    if (event.key === "Enter" && flatResults[activeIndex]) {
      event.preventDefault();
      openResult(flatResults[activeIndex].path);
    }
  }

  const totalResults =
    results.pages.length +
    results.members.length +
    results.memberships.length +
    results.registers.length +
    results.birthdays.length +
    (results.facets?.length ?? 0) +
    (results.birthdayRange ? 1 : 0);

  let keyboardIndex = 0;

  function renderResults(
    items,
    type,
    icon,
    getTitle,
    getDescription,
    getMeta,
    getPath,
  ) {
    return items.map((item) => {
      const index = keyboardIndex++;

      return (
        <ResultItem
          key={`${type}-${item.id ?? item.path ?? item.name ?? item.value}`}
          icon={icon}
          title={getTitle(item)}
          description={getDescription(item)}
          meta={getMeta?.(item)}
          active={activeIndex === index}
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => openResult(getPath(item))}
        />
      );
    });
  }

  return (
    <div
      ref={containerRef}
      className="relative ml-1 min-w-0 max-w-[560px] flex-1 sm:ml-3"
    >
      <div className="relative">
        <Search
          size={18}
          strokeWidth={1.9}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] sm:left-4"
        />

        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder="Search anything..."
          aria-label="Global search"
          aria-expanded={open}
          aria-controls="global-search-results"
          role="combobox"
          aria-autocomplete="list"
          className="h-[42px] w-full min-w-0 rounded-full border border-transparent bg-[var(--surface)] pl-10 pr-10 text-[11px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] transition-all hover:border-[var(--border)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 sm:h-[48px] sm:pl-11 sm:pr-11 sm:text-[12px]"
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
              setOpen(true);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X size={14} />
          </button>
        ) : (
          <span className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 text-[9px] text-[var(--text-muted)] md:block">
            Ctrl K
          </span>
        )}
      </div>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close search results"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div
            id="global-search-results"
            role="listbox"
            className="absolute left-0 top-[calc(100%+12px)] z-50 max-h-[min(72vh,620px)] w-[min(620px,calc(100vw-24px))] overflow-y-auto rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--shadow-overlay)] sm:w-[min(620px,calc(100vw-40px))]"
          >
            {!query.trim() ? (
              <div className="p-4">
                <p className="text-[12px] font-bold text-[var(--text-primary)]">
                  Search Church Desk
                </p>
                <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                  Find people, memberships, registers, pages and member details.
                </p>

                <div className="mt-4 space-y-1">
                  {[
                    ["Members", "Search people by name, ID or phone"],
                    ["Memberships", "Search by number, head or area"],
                    ["Birthdays in March", "Find members by birthday month"],
                    ["Annual Register", "Find yearly registers"],
                  ].map(([title, description]) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => setQuery(title)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-[var(--surface-subtle)]"
                    >
                      <span>
                        <span className="block text-[11px] font-semibold text-[var(--text-primary)]">
                          {title}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-[var(--text-muted)]">
                          {description}
                        </span>
                      </span>
                      <ArrowUpRight size={14} className="text-[var(--text-muted)]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : query.trim().length < 2 ? (
              <p className="p-5 text-center text-[11px] text-[var(--text-muted)]">
                Type at least 2 characters to search.
              </p>
            ) : loading ? (
              <div className="flex items-center justify-center gap-2 p-7 text-[11px] text-[var(--text-muted)]">
                <LoaderCircle size={16} className="animate-spin" />
                Searching Church Desk...
              </div>
            ) : error ? (
              <div className="p-5 text-center">
                <p className="text-[11px] font-semibold text-[var(--danger)]">
                  Search could not be completed
                </p>
                <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                  {error}
                </p>
              </div>
            ) : totalResults === 0 ? (
              <div className="p-7 text-center">
                <Search size={22} className="mx-auto text-[var(--text-muted)]" />
                <p className="mt-2 text-[12px] font-semibold text-[var(--text-primary)]">
                  No results found
                </p>
                <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                  Try a name, phone number, membership number or page name.
                </p>
              </div>
            ) : (
              <>
                <Section title="Pages" count={results.pages.length}>
                  {renderResults(
                    results.pages,
                    "page",
                    Home,
                    (item) => item.title,
                    (item) => item.keywords,
                    null,
                    (item) => item.path,
                  )}
                </Section>

                <Section title="Members" count={results.members.length}>
                  {renderResults(
                    results.members,
                    "member",
                    Users,
                    (item) => item.name,
                    (item) => [
                      item.person_id,
                      item.phone_number,
                      item.email,
                    ].filter(Boolean).join(" Â· "),
                    (item) => item.display_membership_number || "",
                    (item) => `/members/${item.id}`,
                  )}
                </Section>

                <Section title="Memberships" count={results.memberships.length}>
                  {renderResults(
                    results.memberships,
                    "membership",
                    Home,
                    (item) =>
                      `Membership ${item.membership_number ?? "Unnumbered"}`,
                    (item) =>
                      [
                        item.head_name,
                        item.area,
                        item.city,
                      ].filter(Boolean).join(" Â· "),
                    (item) => `${item.member_count ?? 0} members`,
                    (item) => `/memberships/${item.id}`,
                  )}
                </Section>

                <Section title="Annual Registers" count={results.registers.length}>
                  {renderResults(
                    results.registers,
                    "register",
                    FileText,
                    (item) => item.name || `Register ${item.register_year}`,
                    (item) => `Year ${item.register_year}`,
                    (item) => item.status,
                    () => "/annual-register",
                  )}
                </Section>

                <Section title="Birthdays" count={results.birthdays.length}>
                  {renderResults(
                    results.birthdays,
                    "birthday",
                    Cake,
                    (item) => item.name,
                    (item) => `Birthday Â· ${formatDate(item.date_of_birth)}`,
                    (item) => item.person_id,
                    (item) => `/members/${item.id}`,
                  )}
                </Section>

                <Section title="Member filters" count={results.facets?.length ?? 0}>
                  {renderResults(
                    results.facets ?? [],
                    "facet",
                    UsersRound,
                    (item) => item.value,
                    (item) => {
                      const labels = {
                        area: "Membership area",
                        occupation: "Occupation / education",
                        gender: "Gender",
                        phone: "Phone number",
                        email: "Email address",
                        group: "Fellowship / group",
                      };

                      return labels[item.type] ?? "Member filter";
                    },
                    (item) => `${item.count} matching`,
                    (item) => `/members?${new URLSearchParams({
                      [item.type]: item.value,
                    }).toString()}`,
                  )}
                </Section>

                {results.birthdayRange && (
                  <Section title="Birthday date range" count={1}>
                    {renderResults(
                      [{
                        value: `${results.birthdayRange.from} to ${results.birthdayRange.to}`,
                      }],
                      "birthday-range",
                      CalendarDays,
                      (item) => item.value,
                      () => "Open Special Days with this date range",
                      null,
                      () => `/communications?tab=special-days&from=${encodeURIComponent(results.birthdayRange.from)}&to=${encodeURIComponent(results.birthdayRange.to)}`,
                    )}
                  </Section>
                )}

                {totalResults > 0 && (
                  <div className="mt-2 flex items-center justify-between border-t border-[var(--border-soft)] px-3 pt-3 pb-1">
                    <span className="text-[9px] text-[var(--text-muted)]">
                      Use â†‘ â†“ to navigate Â· Enter to open Â· Esc to close
                    </span>
                    <span className="text-[9px] text-[var(--text-muted)]">
                      {totalResults} results
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
