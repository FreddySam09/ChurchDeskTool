import { useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Bell,
  Check,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Palette,
  Search,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";

import { useTheme } from "../../context/ThemeContext";

const PAGE_NAMES = [
  ["/membership", "Memberships"],
  ["/members", "Members"],
  ["/annual-register", "Annual Register"],
  ["/groups", "Fellowships & Groups"],
  ["/leadership", "Leadership"],
  ["/events/church-calendar", "Church Calendar"],
  ["/events/christmas-carols", "Christmas Carols"],
  ["/events/special-events", "Special Events"],
  ["/communications", "Communications"],
  ["/reports", "Reports"],
  ["/users", "User Management"],
];

export default function Topbar({
  searchValue,
  onSearchChange,
  onMenuClick,
  user,
  onSignOut,
}) {
  const location = useLocation();

  const {
    theme,
    themes,
    setTheme,
    isDark,
    toggleMode,
  } = useTheme();

  const [themeOpen, setThemeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  const email = user?.email ?? "Signed-in user";
  const displayName = email.split("@")[0];

  const initials =
    displayName
      .split(/[._-]/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";

  const currentPage =
    PAGE_NAMES.find(([path]) => location.pathname.startsWith(path))?.[1] ||
    (location.pathname === "/" ? "Dashboard" : "Church Desk");

  const role =
    user?.role ||
    user?.user_metadata?.role ||
    user?.app_metadata?.role ||
    "Church Desk user";

  async function handleSignOut() {
    setSignOutError("");
    setSignOutLoading(true);

    try {
      await onSignOut();
    } catch (error) {
      setSignOutError(error.message || "Unable to sign out.");
    } finally {
      setSignOutLoading(false);
    }
  }

  function closeMenus() {
    setThemeOpen(false);
    setAccountOpen(false);
  }

  return (
    <header
      className="
        sticky top-0 z-30
        border-b border-[var(--border-soft)]
        bg-[var(--background)]/95
        backdrop-blur-2xl
      "
    >
      <div
        className="
          flex min-h-[76px] min-w-0 items-center gap-2
          px-3 py-3
          sm:min-h-[84px] sm:gap-3 sm:px-5
          xl:px-8
        "
      >
        {/* Mobile navigation button */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="
            flex h-10 w-10 shrink-0 items-center justify-center
            rounded-2xl border border-[var(--border-soft)]
            bg-[var(--surface)]
            text-[var(--text-primary)]
            shadow-[var(--shadow-xs)]
            transition hover:bg-[var(--surface-raised)]
            lg:hidden
          "
        >
          <Menu size={20} />
        </button>

        {/* Page title */}
        <div className="hidden min-w-[145px] shrink-0 sm:block lg:min-w-[175px]">
          <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            ECI St. Stephen&apos;s Church
          </p>

          <h1 className="mt-1 text-[21px] font-extrabold leading-tight tracking-[-1px] text-[var(--text-primary)] lg:text-[23px]">
            {currentPage}
          </h1>
        </div>

        {/* Mobile page label */}
        <div className="min-w-0 shrink sm:hidden">
          <p className="truncate text-[8px] font-extrabold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            ECI St. Stephen&apos;s
          </p>
          <p className="truncate text-[15px] font-extrabold tracking-[-0.5px] text-[var(--text-primary)]">
            {currentPage}
          </p>
        </div>

        {/* Search */}
        <div className="relative ml-1 min-w-0 max-w-[480px] flex-1 sm:ml-3">
          <Search
            size={18}
            strokeWidth={1.9}
            className="
              pointer-events-none absolute left-3.5 top-1/2
              -translate-y-1/2 text-[var(--text-muted)]
              sm:left-4
            "
          />

          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search memberships..."
            aria-label="Search memberships"
            className="
              h-[42px] w-full min-w-0 rounded-full
              border border-transparent
              bg-[var(--surface)]
              pl-10 pr-3
              text-[11px] font-normal
              text-[var(--text-primary)]
              outline-none
              placeholder:text-[var(--text-muted)]
              transition-all
              hover:border-[var(--border)]
              focus:border-[var(--accent)]
              focus:ring-4 focus:ring-[var(--accent)]/10
              sm:h-[48px] sm:pl-11 sm:pr-4 sm:text-[12px]
            "
          />

          <span
            className="
              pointer-events-none absolute right-4 top-1/2
              hidden -translate-y-1/2
              text-[9px] text-[var(--text-muted)]
              md:block
            "
          >
            Search
          </span>
        </div>

        {/* Actions */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {/* Light / dark mode */}
          <button
            type="button"
            onClick={toggleMode}
            aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
            title={`Switch to ${isDark ? "light" : "dark"} mode`}
            className="
              flex h-10 w-10 shrink-0 items-center justify-center
              rounded-full border border-[var(--border-soft)]
              bg-[var(--surface)]
              text-[var(--text-primary)]
              shadow-[var(--shadow-xs)]
              transition-all hover:-translate-y-0.5
              hover:bg-[var(--surface-raised)]
              sm:h-11 sm:w-11
            "
          >
            {isDark ? (
              <Sun size={18} strokeWidth={1.9} />
            ) : (
              <Moon size={18} strokeWidth={1.9} />
            )}
          </button>

          {/* Accent theme selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setThemeOpen((value) => !value);
                setAccountOpen(false);
              }}
              aria-label="Change accent theme"
              aria-expanded={themeOpen}
              title="Change accent theme"
              className={`
                flex h-10 shrink-0 items-center justify-center gap-2
                rounded-full border px-2.5 transition-all
                sm:h-11 sm:px-3
                ${
                  themeOpen
                    ? "border-[var(--accent-border)] bg-[var(--accent-light)]"
                    : "border-[var(--border-soft)] bg-[var(--surface)] hover:bg-[var(--surface-raised)]"
                }
              `}
            >
              <Palette
                size={17}
                style={{ color: theme.accent }}
              />

              <span className="hidden text-[10px] font-extrabold text-[var(--text-primary)] sm:block">
                Theme
              </span>

              <span
                className="h-3 w-3 rounded-full ring-2 ring-[var(--surface)]"
                style={{ backgroundColor: theme.accent }}
              />
            </button>

            {themeOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close theme selector"
                  onClick={() => setThemeOpen(false)}
                  className="fixed inset-0 z-40 cursor-default"
                />

                <div
                  className="
                    absolute right-0 top-[calc(100%+12px)] z-50
                    w-[min(300px,calc(100vw-24px))]
                    overflow-hidden rounded-[25px]
                    border border-[var(--border)]
                    bg-[var(--surface)]
                    p-4 shadow-[var(--shadow-overlay)]
                  "
                >
                  <div className="mb-4 flex items-start justify-between">
                    <div>
                      <p className="text-[15px] font-extrabold tracking-[-0.4px] text-[var(--text-primary)]">
                        Accent colour
                      </p>

                      <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                        Personalise your workspace
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setThemeOpen(false)}
                      aria-label="Close"
                      className="rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {themes.map((item) => {
                      const selected = theme.id === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setTheme(item.id);
                            setThemeOpen(false);
                          }}
                          aria-pressed={selected}
                          className={`
                            flex items-center gap-2.5 rounded-2xl
                            border p-2.5 text-left transition-all
                            ${
                              selected
                                ? "border-[var(--accent)] bg-[var(--accent-light)]"
                                : "border-[var(--border-soft)] hover:bg-[var(--surface-muted)]"
                            }
                          `}
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                            style={{ backgroundColor: item.accent }}
                          >
                            {selected && (
                              <Check
                                size={15}
                                color="#17181B"
                                strokeWidth={3}
                              />
                            )}
                          </span>

                          <span className="min-w-0">
                            <span className="block truncate text-[10px] font-extrabold text-[var(--text-primary)]">
                              {item.name}
                            </span>

                            {selected && (
                              <span className="mt-0.5 block text-[9px] text-[var(--text-secondary)]">
                                Selected
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Notifications */}
          <button
            type="button"
            aria-label="Notifications"
            title="Notifications"
            className="
              relative flex h-10 w-10 shrink-0 items-center justify-center
              rounded-full border border-[var(--border-soft)]
              bg-[var(--surface)]
              text-[var(--text-primary)]
              shadow-[var(--shadow-xs)]
              transition hover:bg-[var(--surface-raised)]
              sm:h-11 sm:w-11
            "
          >
            <Bell size={18} strokeWidth={1.8} />

            <span
              className="absolute right-[9px] top-[8px] h-2 w-2 rounded-full ring-2 ring-[var(--surface)]"
              style={{ backgroundColor: theme.accent }}
            />
          </button>

          {/* Account */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((value) => !value);
                setThemeOpen(false);
              }}
              aria-expanded={accountOpen}
              aria-label="Account menu"
              className="
                flex h-10 shrink-0 items-center gap-1.5
                rounded-full border border-[var(--border-soft)]
                bg-[var(--surface)] p-1 sm:h-11 sm:gap-2 sm:pr-3
                shadow-[var(--shadow-xs)]
                transition hover:bg-[var(--surface-raised)]
              "
            >
              <span
                className="
                  flex h-8 w-8 shrink-0 items-center justify-center
                  rounded-full text-[11px] font-extrabold
                "
                style={{
                  backgroundColor: theme.accent,
                  color: "#17181B",
                }}
              >
                {initials}
              </span>

              <span className="hidden max-w-[120px] text-left sm:block">
                <span className="block truncate text-[10px] font-extrabold text-[var(--text-primary)]">
                  {displayName}
                </span>

                <span className="block truncate text-[9px] text-[var(--text-muted)]">
                  {role}
                </span>
              </span>

              <ChevronDown
                size={14}
                className={`hidden text-[var(--text-muted)] transition sm:block ${
                  accountOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {accountOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close account menu"
                  onClick={() => setAccountOpen(false)}
                  className="fixed inset-0 z-40 cursor-default"
                />

                <div
                  className="
                    absolute right-0 top-[calc(100%+12px)] z-50
                    w-[min(285px,calc(100vw-24px))]
                    overflow-hidden rounded-[25px]
                    border border-[var(--border)]
                    bg-[var(--surface)]
                    shadow-[var(--shadow-overlay)]
                  "
                >
                  <div className="border-b border-[var(--border-soft)] px-5 py-5">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold"
                        style={{
                          backgroundColor: theme.accent,
                          color: "#17181B",
                        }}
                      >
                        {initials}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-extrabold text-[var(--text-primary)]">
                          {displayName}
                        </p>

                        <p className="mt-0.5 truncate text-[10px] text-[var(--text-muted)]">
                          {role}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 break-all text-[10px] text-[var(--text-secondary)]">
                      {email}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 px-5 py-4 text-[10px] text-[var(--text-secondary)]">
                    <ShieldCheck size={16} />
                    Secure account
                  </div>

                  {signOutError && (
                    <p className="px-5 pb-3 text-[10px] text-[var(--danger)]">
                      {signOutError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signOutLoading}
                    className="
                      flex w-full items-center gap-3
                      border-t border-[var(--border-soft)]
                      px-5 py-4 text-left
                      text-[11px] font-extrabold
                      text-[var(--danger)]
                      transition hover:bg-[var(--danger-bg)]
                      disabled:opacity-50
                    "
                  >
                    <LogOut size={16} />
                    {signOutLoading ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}