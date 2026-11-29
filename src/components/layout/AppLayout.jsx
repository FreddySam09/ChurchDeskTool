
import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../../features/auth/AuthContext";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  async function handleSignOut() {
    await signOut();

    setSidebarOpen(false);

    navigate("/login", { replace: true });
  }

  function toggleSidebar() {
    setSidebarCollapsed((value) => !value);
  }

  return (
    <div
      className={`
        grid min-h-screen w-full
        bg-[var(--background)]
        text-[var(--text-primary)]
        transition-[background-color,color,grid-template-columns]
        duration-300
        ease-[cubic-bezier(0.22,1,0.36,1)]
        lg:grid
        ${
          sidebarCollapsed
            ? "lg:grid-cols-[76px_minmax(0,1fr)]"
            : "lg:grid-cols-[264px_minmax(0,1fr)]"
        }
      `}
    >
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
      />

      <div className="flex min-h-screen min-w-0 flex-col">
        <Topbar
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          onMenuClick={() => setSidebarOpen(true)}
          user={user}
          onSignOut={handleSignOut}
        />

        <main
          className="
            min-w-0 flex-1
            px-3 pb-4 pt-3
            sm:px-5 sm:pb-6 sm:pt-5
            xl:px-7 xl:pb-7 xl:pt-6
          "
        >
          <div
            className="
              mx-auto min-h-full w-full min-w-0
              max-w-[1800px]
              overflow-visible
              rounded-[26px]
              transition-[border-radius]
              duration-300
              sm:rounded-[32px]
            "
          >
            <Outlet
              context={{
                searchValue,
                setSearchValue,
              }}
            />
          </div>
        </main>

        <footer
          className="
            flex min-h-[48px] shrink-0
            items-center justify-between
            gap-3 px-5 py-3
            text-[9px] text-[var(--text-muted)]
            sm:px-8
          "
        >
          <p>
            <span className="font-extrabold text-[var(--text-secondary)]">
              Church Desk
            </span>
            <span className="px-2">·</span>
            ECI St. Stephen&apos;s Church
          </p>

          <p className="hidden sm:block">
            Private church workspace
          </p>
        </footer>
      </div>
    </div>
  );
}
