
import { useEffect, useState } from "react";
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
  PanelLeftClose,
  PanelLeftOpen,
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
  const { theme } = useTheme();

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

  const closeMobile = () => onClose?.();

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

  const linkClass = (isActive) =>
    `group relative flex min-h-[44px] w-full items-center ${
      collapsed ? "justify-center px-2" : "gap-3 px-3"
    } rounded-xl text-[13px] transition-all duration-200 ${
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
        title={collapsed ? label : undefined}
        className={({ isActive }) => linkClass(isActive)}
        style={({ isActive }) => (isActive ? activeStyle : undefined)}
      >
        {({ isActive }) => (
          <>
            {isActive && <AccentMarker />}

            <Icon
              size={18}
              strokeWidth={isActive ? 2 : 1.7}
              className="shrink-0"
              style={{
                color: isActive ? theme.accent : undefined,
              }}
            />

            {!collapsed && (
              <span className="min-w-0 truncate">{label}</span>
            )}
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
        style={{ backgroundColor: theme.sidebarBg }}
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[264px] flex-col overflow-hidden text-white shadow-2xl transition-all duration-300 ease-in-out lg:sticky lg:top-0 lg:z-30 lg:col-start-1 lg:row-start-1 lg:w-full lg:translate-x-0 lg:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand and sidebar controls */}
        <div
          className={`relative flex shrink-0 border-b border-white/[0.08] ${
            collapsed
              ? "min-h-[94px] flex-col items-center justify-center gap-2 px-2 py-3"
              : "min-h-[82px] items-center gap-3 px-4"
          }`}
        >
          <div
            className={`flex shrink-0 items-center justify-center ${
              collapsed ? "h-9 w-9" : "h-10 w-10"
            }`}
          >
            <img
              src="/favicon.svg"
              alt="Church Desk"
              className="h-full w-full object-contain"
            />
          </div>

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold tracking-[-0.45px] text-white">
                Church Desk
              </p>

              <p className="mt-0.5 truncate text-[10px] tracking-[0.15px] text-white/45">
                ECI St. Stephen&apos;s Church
              </p>
            </div>
          )}

          {/* Desktop collapse / expand control */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/10 hover:text-white lg:flex ${
              collapsed ? "" : "ml-auto"
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </button>

          {/* Mobile close control */}
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Close navigation"
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-5 [scrollbar-color:rgba(255,255,255,0.12)_transparent] [scrollbar-width:thin]">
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
                    title={collapsed ? "Membership" : undefined}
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

                    {!collapsed && (
                      <>
                        <span className="flex-1 text-left">
                          Membership
                        </span>

                        <ChevronDown
                          size={15}
                          className={`text-white/40 transition-transform ${
                            membershipExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </>
                    )}
                  </button>

                  {!collapsed && (
                    <div
                      className={`grid transition-[grid-template-rows] duration-200 ${
                        membershipExpanded
                          ? "grid-rows-[1fr]"
                          : "grid-rows-[0fr]"
                      }`}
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
                  )}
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
                title={collapsed ? "Events" : undefined}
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

                {!collapsed && (
                  <>
                    <span className="flex-1 text-left">Events</span>

                    <ChevronDown
                      size={15}
                      className={`text-white/40 transition-transform ${
                        eventsExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </>
                )}
              </button>

              {!collapsed && (
                <div
                  className={`grid transition-[grid-template-rows] duration-200 ${
                    eventsExpanded
                      ? "grid-rows-[1fr]"
                      : "grid-rows-[0fr]"
                  }`}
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
              )}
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
        <div className="shrink-0 border-t border-white/[0.08] px-3 py-3">
          {!collapsed && (
            <div className="mb-3 px-2">
              <p className="text-[10px] font-medium text-white/65">
                ECI St. Stephen&apos;s Church
              </p>

              <p className="mt-0.5 text-[10px] text-white/35">
                Church Desk · v1.0
              </p>
            </div>
          )}

          <button
            type="button"
            title={collapsed ? "Help and support" : undefined}
            className={`flex min-h-[38px] w-full items-center rounded-lg text-[11px] text-white/50 transition hover:bg-white/[0.06] hover:text-white ${
              collapsed ? "justify-center px-2" : "gap-3 px-3"
            }`}
          >
            <CircleHelp size={16} className="shrink-0" />
            {!collapsed && <span>Help and support</span>}
          </button>

          <button
            type="button"
            title={collapsed ? "Workspace settings" : undefined}
            className={`flex min-h-[38px] w-full items-center rounded-lg text-[11px] text-white/50 transition hover:bg-white/[0.06] hover:text-white ${
              collapsed ? "justify-center px-2" : "gap-3 px-3"
            }`}
          >
            <Settings2 size={16} className="shrink-0" />
            {!collapsed && <span>Workspace settings</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
