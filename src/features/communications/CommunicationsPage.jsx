
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BellRing, Cake, MessageSquareText } from "lucide-react";
import AnnouncementsTab from "./AnnouncementsTab";
import SpecialDaysTab from "./SpecialDaysTab";

const TABS = [
  { id: "announcements", label: "Announcements", icon: BellRing },
  { id: "special-days", label: "Special Days", icon: Cake },
];

export default function CommunicationsPage() {
  const [searchParams] = useSearchParams();

  const requestedTab = searchParams.get("tab");
  const initialTab = TABS.some((tab) => tab.id === requestedTab)
    ? requestedTab
    : "announcements";

  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      <header>
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          <MessageSquareText size={15} />
          Church Desk / Workspace
        </div>

        <h1 className="text-[26px] font-bold tracking-tight text-[var(--text-primary)] sm:text-[30px]">
          Communications
        </h1>

        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Stay connected with your church family through announcements and greetings.
        </p>
      </header>

      <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)]">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;

          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-pressed={active}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                active
                  ? "border-[var(--text-primary)] text-[var(--text-primary)]"
                  : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          );
        })}
      </div>

      <div key={activeTab} className="min-w-0">
        {activeTab === "announcements" ? (
          <AnnouncementsTab />
        ) : (
          <SpecialDaysTab />
        )}
      </div>
    </div>
  );
}
