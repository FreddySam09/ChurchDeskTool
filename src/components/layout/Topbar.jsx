
import { useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Bell,
  Check,
  ChevronDown,
  LogOut,
  Menu,
  Palette,
  Search,
  ShieldCheck,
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
  const { theme, themes, setTheme } = useTheme();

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

  return (
    <header className="sticky top-0 z-30 border-b border-[#e8e7e2] bg-[#F8F7F4]/95 backdrop-blur-xl">
      <div className="flex min-h-[76px] items-center gap-3 px-4 sm:px-6 xl:px-8">
        {/* Mobile navigation */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#565b55] transition hover:bg-white lg:hidden"
        >
          <Menu size={20} />
        </button>

        {/* Page context */}
        <div className="hidden min-w-[150px] sm:block">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#a09f97]">
            Church Desk
          </p>
          <h1 className="mt-0.5 text-[14px] font-semibold tracking-[-0.2px] text-[#292d29]">
            {currentPage}
          </h1>
        </div>

        {/* Search */}
        <div className="relative min-w-0 max-w-[440px] flex-1 sm:ml-3">
          <Search
            size={17}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#92958d]"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search memberships..."
            aria-label="Search memberships"
            className="h-[42px] w-full rounded-xl border border-[#e8e7e2] bg-white/80 pl-10 pr-4 text-[12px] text-[#292d29] outline-none transition placeholder:text-[#a5a59d] hover:border-[#d9d8d1] focus:border-[var(--accent)] focus:bg-white focus:ring-4 focus:ring-[var(--accent)]/10"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-[#eae9e4] bg-[#f8f7f4] px-1.5 py-0.5 text-[9px] text-[#a4a39c] md:block">
            Search
          </span>
        </div>

        {/* Actions */}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {/* Theme selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setThemeOpen((value) => !value);
                setAccountOpen(false);
              }}
              aria-label="Change theme"
              aria-expanded={themeOpen}
              title="Change theme"
              className={`relative flex h-10 items-center gap-2 rounded-xl border px-3 transition ${
                themeOpen
                  ? "border-[var(--accent-border)] bg-[var(--accent-light)]"
                  : "border-[#e8e7e2] bg-white/80 hover:bg-white"
              }`}
            >
              <Palette
                size={16}
                style={{ color: theme.accentDark }}
              />
              <span className="hidden text-[11px] font-medium text-[#555a54] sm:block">
                Appearance
              </span>
              <span
                className="h-2.5 w-2.5 rounded-full ring-2 ring-white"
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

                <div className="absolute right-0 top-[calc(100%+12px)] z-50 w-[290px] rounded-2xl border border-[#e9e8e2] bg-white p-4 shadow-[0_22px_65px_rgba(29,36,29,0.15)]">
                  <div className="mb-4 flex items-start justify-between">
                    <div>
                      <p className="text-[13px] font-semibold text-[#292d29]">
                        Choose your theme
                      </p>
                      <p className="mt-1 text-[10px] text-[#96968e]">
                        Change the accent across your workspace
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setThemeOpen(false)}
                      aria-label="Close"
                      className="rounded-lg p-1 text-[#999a92] hover:bg-[#f4f3ef]"
                    >
                      <X size={15} />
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
                          className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                            selected
                              ? "border-[var(--accent)] bg-[var(--accent-light)]"
                              : "border-[#eeede8] hover:border-[#dcdad3] hover:bg-[#faf9f6]"
                          }`}
                        >
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                            style={{ backgroundColor: item.accent }}
                          >
                            {selected && (
                              <Check size={14} color="white" strokeWidth={2.5} />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[11px] font-medium text-[#444840]">
                              {item.name}
                            </span>
                            {selected && (
                              <span className="mt-0.5 block text-[9px] font-medium text-[var(--accent-dark)]">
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
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#e8e7e2] bg-white/80 text-[#656b63] transition hover:bg-white"
          >
            <Bell size={17} strokeWidth={1.8} />
            <span className="absolute right-[9px] top-[8px] h-1.5 w-1.5 rounded-full bg-[#c87961] ring-2 ring-white" />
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
              className="flex h-10 items-center gap-2 rounded-xl border border-[#e8e7e2] bg-white/80 p-1.5 pr-2.5 transition hover:bg-white"
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-semibold text-white"
                style={{
                  background: `linear-gradient(145deg, ${theme.accent}, ${theme.accentDark})`,
                }}
              >
                {initials}
              </span>
              <span className="hidden max-w-[110px] text-left sm:block">
                <span className="block truncate text-[11px] font-semibold text-[#383d37]">
                  {displayName}
                </span>
                <span className="block text-[9px] text-[#999b92]">
                  Account
                </span>
              </span>
              <ChevronDown
                size={14}
                className={`hidden text-[#999b92] transition sm:block ${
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

                <div className="absolute right-0 top-[calc(100%+12px)] z-50 w-[270px] overflow-hidden rounded-2xl border border-[#e9e8e2] bg-white shadow-[0_22px_65px_rgba(29,36,29,0.15)]">
                  <div className="border-b border-[#efeee9] px-4 py-4">
                    <p className="text-[12px] font-semibold text-[#333831]">
                      Signed in as
                    </p>
                    <p className="mt-1 break-all text-[11px] text-[#92958d]">
                      {email}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 px-4 py-3 text-[11px] text-[#777d75]">
                    <ShieldCheck size={15} />
                    Secure account
                  </div>

                  {signOutError && (
                    <p className="px-4 pb-2 text-[11px] text-[#c34f40]">
                      {signOutError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signOutLoading}
                    className="flex w-full items-center gap-2.5 border-t border-[#efeee9] px-4 py-3.5 text-left text-[11px] font-medium text-[#bd5548] transition hover:bg-[#fbf1ee] disabled:opacity-50"
                  >
                    <LogOut size={15} />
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
