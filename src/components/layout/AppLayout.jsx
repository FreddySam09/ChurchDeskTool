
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
      className={`grid min-h-screen w-full min-w-0 grid-cols-1 bg-[#F4F3F0] text-[#292A26] transition-[grid-template-columns] duration-300 ${
        sidebarCollapsed
          ? "lg:grid-cols-[76px_minmax(0,1fr)]"
          : "lg:grid-cols-[264px_minmax(0,1fr)]"
      }`}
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

        <main className="w-full min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7 xl:px-9 xl:py-8">
          <div className="mx-auto w-full min-w-0 max-w-[1800px]">
            <Outlet
              context={{
                searchValue,
                setSearchValue,
              }}
            />
          </div>
        </main>

        <footer className="w-full min-w-0 border-t border-[#e8e6e1] bg-white/70 px-5 py-3.5 sm:px-8">
          <p className="text-[10px] tracking-[0.1px] text-[#999990]">
            Church Desk
            <span className="px-1.5">·</span>
            ECI St. Stephen&apos;s Church
          </p>
        </footer>
      </div>
    </div>
  );
}
