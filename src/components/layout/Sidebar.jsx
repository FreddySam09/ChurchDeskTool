
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation } from "react-router-dom";
import {
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Settings2,
  Users,
  X,
  MessageCircle,
  ChartNoAxesCombined,
  ShieldCheck,
  Network,
  UsersRound,
  LayoutDashboard,
} from "lucide-react";

import { useAuth } from "../../features/auth/AuthContext";
import { useTheme } from "../../context/ThemeContext";

export default function Sidebar({
  open = false,
  onClose,
  collapsed = false,
  onToggleCollapse,
}) {
  const location = useLocation();
  const { canManageUsers, permissions } = useAuth();
  const { theme, mode } = useTheme();

  const isDark = mode === "dark";

  const sidebarRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);

  const canSee = (workspace) => permissions.canAccess(workspace);

  const membershipAccess = permissions.getAccess("membership");

  const canSeeFullMembership =
    membershipAccess === "full" || membershipAccess === "read";

  const canSeeAssignedMembers = membershipAccess === "assigned";

  const [membershipExpanded, setMembershipExpanded] = useState(true);

  const [eventsExpanded, setEventsExpanded] = useState(() =>
    location.pathname.startsWith("/events")
  );

  useEffect(() => {
    if (location.pathname.startsWith("/events")) {
      setEventsExpanded(true);
    }

    if (
      location.pathname.startsWith("/membership") ||
      location.pathname.startsWith("/members") ||
      location.pathname.startsWith("/annual-register")
    ) {
      setMembershipExpanded(true);
    }
  }, [location.pathname]);

  useEffect(() => {
    setTooltip(null);
  }, [collapsed, location.pathname]);

  const closeMobile = () => {
    setTooltip(null);
    onClose?.();
  };

  const showTooltip = (label, element) => {
    if (!collapsed || !label || !element) return;

    const itemRect = element.getBoundingClientRect();
    const sidebarRect = sidebarRef.current?.getBoundingClientRect();

    setTooltip({
      label,
      top: itemRect.top + itemRect.height / 2,
      left: sidebarRect
        ? sidebarRect.right + 10
        : itemRect.right + 10,
    });
  };

  const hideTooltip = () => {
    setTooltip(null);
  };

  const tooltipProps = (label) => ({
    onMouseEnter: (event) => {
      showTooltip(label, event.currentTarget);
    },
    onMouseLeave: hideTooltip,
    onFocus: (event) => {
      showTooltip(label, event.currentTarget);
    },
    onBlur: hideTooltip,
  });

  const activeGroup =
    location.pathname === "/"
      ? "dashboard"
      : location.pathname.startsWith("/membership") ||
          location.pathname.startsWith("/members") ||
          location.pathname.startsWith("/annual-register")
        ? "membership"
        : location.pathname.startsWith("/events")
          ? "events"
          : location.pathname.startsWith("/groups")
            ? "groups"
            : location.pathname.startsWith("/leadership")
              ? "leadership"
              : location.pathname.startsWith("/communications")
                ? "communications"
                : location.pathname.startsWith("/reports")
                  ? "reports"
                  : location.pathname.startsWith("/users")
                    ? "users"
                    : "";

  const accentRgb = theme.accent
    .replace("#", "")
    .match(/.{2}/g)
    .map((value) => parseInt(value, 16))
    .join(", ");

  const activeStyle = {
    backgroundColor: `rgba(${accentRgb}, 0.17)`,
  };

  const labelClass = `
    min-w-0 overflow-hidden whitespace-nowrap
    transition-all duration-300
    ease-[cubic-bezier(0.22,1,0.36,1)]
    ${
      collapsed
        ? "max-w-0 translate-x-[-5px] opacity-0"
        : "max-w-[190px] translate-x-0 opacity-100"
    }
  `;

  const linkClass = (isActive) =>
    `group relative flex min-h-[44px] w-full items-center
    ${
      collapsed
        ? "justify-center gap-0 px-2"
        : "justify-start gap-3 px-3"
    }
    rounded-xl text-[13px]
    transition-all duration-300
    ease-[cubic-bezier(0.22,1,0.36,1)]
    ${
      isActive
        ? "font-semibold text-white"
        : "text-white/65 hover:bg-white/[0.055] hover:text-white"
    }`;

  const nestedLinkClass = ({ isActive }) =>
    `flex min-h-[37px] items-center rounded-lg px-3 text-[12px] transition-all ${
      isActive
        ? "font-semibold text-white"
        : "text-white/60 hover:bg-white/[0.055] hover:text-white"
    }`;

  function AccentMarker() {
    return (
      <span
        className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full"
        style={{ backgroundColor: theme.accent }}
      />
    );
  }

  function NavItem({ to, icon: Icon, label, end = false }) {
    return (
      <NavLink
        to={to}
        end={end}
        onClick={closeMobile}
        aria-label={collapsed ? label : undefined}
        {...tooltipProps(label)}
        className={({ isActive }) => linkClass(isActive)}
        style={({ isActive }) => (isActive ? activeStyle : undefined)}
      >
        {({ isActive }) => (
          <>
            {isActive && <AccentMarker />}

            <Icon
              size={18}
              strokeWidth={isActive ? 2 : 1.7}
              className="shrink-0 transition-all duration-300"
              style={{
                color: isActive ? theme.accent : undefined,
              }}
            />

            <span className={labelClass}>{label}</span>
          </>
        )}
      </NavLink>
    );
  }

  function toggleMembership() {
    if (collapsed) {
      onToggleCollapse?.();
      setMembershipExpanded(true);
      return;
    }

    setMembershipExpanded((value) => !value);
  }

  function toggleEvents() {
    if (collapsed) {
      onToggleCollapse?.();
      setEventsExpanded(true);
      return;
    }

    setEventsExpanded((value) => !value);
  }

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={closeMobile}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        ref={sidebarRef}
        style={{ backgroundColor: theme.sidebarBg }}
        className={`
          fixed inset-y-0 left-0 z-50
          flex h-screen w-[264px] flex-col
          overflow-visible text-white shadow-2xl
          transition-[width,transform] duration-300
          ease-[cubic-bezier(0.22,1,0.36,1)]
          lg:sticky lg:top-0 lg:z-30
          lg:col-start-1 lg:row-start-1
          lg:w-full lg:translate-x-0 lg:shadow-none
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Brand */}
        <div
          className={`
            relative flex shrink-0 items-center
            border-b border-white/[0.08]
            transition-all duration-300
            ease-[cubic-bezier(0.22,1,0.36,1)]
            ${
              collapsed
                ? "h-[76px] min-h-[76px] justify-center px-2"
                : "h-[82px] min-h-[82px] gap-3 px-4"
            }
          `}
        >
          <div
            className={`
              flex shrink-0 items-center justify-center
              transition-all duration-300
              ease-[cubic-bezier(0.22,1,0.36,1)]
              ${collapsed ? "h-9 w-9" : "h-10 w-10"}
            `}
          >
            <img
              src="/favicon.svg"
              alt="Church Desk"
              className="h-full w-full object-contain"
            />
          </div>

          <div
            className={`
              min-w-0 overflow-hidden
              transition-all duration-300
              ease-[cubic-bezier(0.22,1,0.36,1)]
              ${
                collapsed
                  ? "max-w-0 translate-x-[-6px] opacity-0"
                  : "max-w-[180px] translate-x-0 opacity-100"
              }
            `}
          >
            <p className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.45px] text-white">
              Church Desk
            </p>

            <p className="mt-0.5 whitespace-nowrap text-[10px] tracking-[0.15px] text-white/45">
              ECI St. Stephen&apos;s Church
            </p>
          </div>

          {/* Mobile close control */}
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Close navigation"
            className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Desktop collapse control — intentionally unchanged */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`
            absolute right-0 top-1/2 z-[60]
            hidden h-7 w-7
            translate-x-1/2 -translate-y-1/2
            items-center justify-center
            rounded-full border shadow-md
            transition-all duration-200
            hover:scale-110 active:scale-95
            lg:flex
            ${
              isDark
                ? "border-white/15 bg-[#f1f0ed69] text-[#171717] hover:bg-white"
                : "border-black/10 bg-[#1c1b1be1] text-white hover:bg-black"
            }
          `}
        >
          <span
            aria-hidden="true"
            className="
              block select-none
              font-black text-[16px]
              leading-none tracking-[-5px]
              pr-[4px]
            "
          >
            {collapsed ? "»" : "«"}
          </span>
        </button>

        {/* Navigation */}
        <nav
          className={`
            relative min-h-0 flex-1
            space-y-1 overflow-y-auto overflow-x-hidden
            cd-hide-scrollbar
            px-3 pb-4
            ${collapsed ? "pt-3" : "pt-5"}
            transition-all duration-300
            ease-[cubic-bezier(0.22,1,0.36,1)]
          `}
        >
          <NavItem
            to="/"
            icon={LayoutDashboard}
            label="Dashboard"
            end
          />

          {/* Membership */}
          {(canSeeFullMembership || canSeeAssignedMembers) && (
            <div>
              {canSeeFullMembership ? (
                <>
                  <button
                    type="button"
                    onClick={toggleMembership}
                    aria-expanded={membershipExpanded}
                    aria-label="Membership navigation"
                    {...tooltipProps("Membership")}
                    className={linkClass(activeGroup === "membership")}
                    style={
                      activeGroup === "membership"
                        ? activeStyle
                        : undefined
                    }
                  >
                    {activeGroup === "membership" && <AccentMarker />}

                    <Users
                      size={18}
                      strokeWidth={1.7}
                      className="shrink-0"
                      style={{
                        color:
                          activeGroup === "membership"
                            ? theme.accent
                            : undefined,
                      }}
                    />

                    <span className={`${labelClass} flex-1 text-left`}>
                      Membership
                    </span>

                    <ChevronDown
                      size={15}
                      className={`
                        shrink-0 text-white/40
                        transition-all duration-300
                        ${
                          collapsed
                            ? "w-0 scale-0 opacity-0"
                            : membershipExpanded
                              ? "rotate-180 opacity-100"
                              : "rotate-0 opacity-100"
                        }
                      `}
                    />
                  </button>

                  <div
                    className={`
                      grid transition-[grid-template-rows,opacity]
                      duration-300
                      ease-[cubic-bezier(0.22,1,0.36,1)]
                      ${
                        !collapsed && membershipExpanded
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }
                    `}
                  >
                    <div className="overflow-hidden">
                      <div className="ml-[21px] mt-1 space-y-0.5 border-l border-white/[0.12] pl-2.5">
                        <NavLink
                          to="/membership"
                          onClick={closeMobile}
                          className={nestedLinkClass}
                        >
                          Memberships
                        </NavLink>

                        <NavLink
                          to="/members"
                          onClick={closeMobile}
                          className={nestedLinkClass}
                        >
                          Members
                        </NavLink>

                        <NavLink
                          to="/annual-register"
                          onClick={closeMobile}
                          className={nestedLinkClass}
                        >
                          Annual Membership Register
                        </NavLink>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <NavItem
                  to="/members"
                  icon={Users}
                  label="My Fellowship Members"
                />
              )}
            </div>
          )}

          {/* Groups */}
          {canSee("groups") && (
            <NavItem
              to="/groups"
              icon={UsersRound}
              label="Fellowships & Groups"
            />
          )}

          {/* Leadership */}
          {canSee("leadership") && (
            <NavItem
              to="/leadership"
              icon={Network}
              label="Leadership"
            />
          )}

          {/* Events */}
          {canSee("events") && (
            <div>
              <button
                type="button"
                onClick={toggleEvents}
                aria-expanded={eventsExpanded}
                aria-label="Events navigation"
                {...tooltipProps("Events")}
                className={linkClass(activeGroup === "events")}
                style={
                  activeGroup === "events" ? activeStyle : undefined
                }
              >
                {activeGroup === "events" && <AccentMarker />}

                <CalendarDays
                  size={18}
                  strokeWidth={1.7}
                  className="shrink-0"
                  style={{
                    color:
                      activeGroup === "events"
                        ? theme.accent
                        : undefined,
                  }}
                />

                <span className={`${labelClass} flex-1 text-left`}>
                  Events
                </span>

                <ChevronDown
                  size={15}
                  className={`
                    shrink-0 text-white/40
                    transition-all duration-300
                    ${
                      collapsed
                        ? "w-0 scale-0 opacity-0"
                        : eventsExpanded
                          ? "rotate-180 opacity-100"
                          : "rotate-0 opacity-100"
                    }
                  `}
                />
              </button>

              <div
                className={`
                  grid transition-[grid-template-rows,opacity]
                  duration-300
                  ease-[cubic-bezier(0.22,1,0.36,1)]
                  ${
                    !collapsed && eventsExpanded
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }
                `}
              >
                <div className="overflow-hidden">
                  <div className="ml-[21px] mt-1 space-y-0.5 border-l border-white/[0.12] pl-2.5">
                    <NavLink
                      to="/events/church-calendar"
                      onClick={closeMobile}
                      className={nestedLinkClass}
                    >
                      Church Calendar
                    </NavLink>

                    <NavLink
                      to="/events/christmas-carols"
                      onClick={closeMobile}
                      className={nestedLinkClass}
                    >
                      Christmas Carols
                    </NavLink>

                    <NavLink
                      to="/events/special-events"
                      onClick={closeMobile}
                      className={nestedLinkClass}
                    >
                      Special Events
                    </NavLink>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Communications */}
          {canSee("communications") && (
            <NavItem
              to="/communications"
              icon={MessageCircle}
              label="Communications"
            />
          )}

          {/* Reports */}
          {canSee("reports") && (
            <NavItem
              to="/reports"
              icon={ChartNoAxesCombined}
              label="Reports"
            />
          )}

          {/* User administration */}
          {canManageUsers && (
            <NavItem
              to="/users"
              icon={ShieldCheck}
              label="Users"
            />
          )}
        </nav>

        {/* Bottom actions */}
        <div
          className="
            relative shrink-0 border-t border-white/[0.08]
            px-3 py-3
            transition-all duration-300
            ease-[cubic-bezier(0.22,1,0.36,1)]
          "
        >
          <div
            className={`
              mb-3 overflow-hidden px-2
              transition-all duration-300
              ${
                collapsed
                  ? "mb-0 max-h-0 opacity-0"
                  : "max-h-16 opacity-100"
              }
            `}
          >
            <p className="whitespace-nowrap text-[10px] font-medium text-white/65">
              ECI St. Stephen&apos;s Church
            </p>

            <p className="mt-0.5 whitespace-nowrap text-[10px] text-white/35">
              Church Desk · v1.0
            </p>
          </div>

          <button
            type="button"
            aria-label="Help and support"
            {...tooltipProps("Help and support")}
            className={`
              flex min-h-[38px] w-full items-center rounded-lg
              text-[11px] text-white/50
              transition-all duration-300
              hover:bg-white/[0.06] hover:text-white
              ${
                collapsed
                  ? "justify-center gap-0 px-2"
                  : "gap-3 px-3"
              }
            `}
          >
            <CircleHelp size={16} className="shrink-0" />
            <span className={labelClass}>Help and support</span>
          </button>

          <button
            type="button"
            aria-label="Workspace settings"
            {...tooltipProps("Workspace settings")}
            className={`
              flex min-h-[38px] w-full items-center rounded-lg
              text-[11px] text-white/50
              transition-all duration-300
              hover:bg-white/[0.06] hover:text-white
              ${
                collapsed
                  ? "justify-center gap-0 px-2"
                  : "gap-3 px-3"
              }
            `}
          >
            <Settings2 size={16} className="shrink-0" />
            <span className={labelClass}>Workspace settings</span>
          </button>
        </div>
      </aside>

      {/* Tooltip is rendered outside the sidebar, so overflow and page
          stacking contexts cannot clip or cover it. */}
      {tooltip &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="tooltip"
            className="cd-sidebar-tooltip"
            style={{
              top: `${tooltip.top}px`,
              left: `${tooltip.left}px`,
            }}
          >
            {tooltip.label}
          </div>,
          document.body
        )}
    </>
  );
}
