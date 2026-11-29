
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Church,
  CircleAlert,
  Clock3,
  MapPin,
  Network,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../auth/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(value ?? 0);

const dateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatLongDate(date = new Date()) {
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function Panel({ children, className = "", dark }) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-[24px] border transition-colors duration-200 ${
        dark
          ? "border-white/[0.075] bg-[#191A1D]"
          : "border-[#E4E2DC] bg-[#F8F7F3]"
      } ${className}`}
    >
      {children}
    </section>
  );
}

function SectionHeading({ eyebrow, title, dark, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <p
          className={`text-[9px] font-extrabold uppercase tracking-[0.17em] ${
            dark ? "text-white/40" : "text-[#85847D]"
          }`}
        >
          {eyebrow}
        </p>

        <h2
          className={`mt-1 text-[20px] font-extrabold tracking-[-0.8px] sm:text-[22px] ${
            dark ? "text-white" : "text-[#191A1D]"
          }`}
        >
          {title}
        </h2>
      </div>

      {action}
    </div>
  );
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
  accent,
  to,
  loading,
  dark,
  variant = 0,
}) {
  const surfaces = dark
    ? ["bg-[#202126]", "bg-[#242421]", "bg-[#202328]", "bg-[#282321]"]
    : ["bg-[#F8F7F3]", "bg-[#EDEDE5]", "bg-[#E9EEF0]", "bg-[#F0E9E2]"];

  return (
    <Link
      to={to}
      className={`group relative flex min-h-[158px] min-w-0 flex-col justify-between overflow-hidden rounded-[23px] border p-5 transition duration-200 hover:-translate-y-1 hover:shadow-lg sm:min-h-[176px] sm:p-6 ${
        dark
          ? "border-white/[0.07]"
          : "border-[#E4E2DC]"
      } ${surfaces[variant % surfaces.length]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-[11px] font-extrabold sm:text-[12px] ${
              dark ? "text-white/75" : "text-[#484943]"
            }`}
          >
            {label}
          </p>

          <p
            className={`mt-5 text-[43px] font-extrabold leading-[0.9] tracking-[-2.8px] sm:text-[52px] ${
              dark ? "text-white" : "text-[#17181B]"
            }`}
          >
            {loading ? (
              <span
                className={`inline-block h-10 w-24 animate-pulse rounded-lg ${
                  dark ? "bg-white/10" : "bg-black/[0.07]"
                }`}
              />
            ) : (
              formatNumber(value)
            )}
          </p>
        </div>

        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] sm:h-12 sm:w-12"
          style={{
            backgroundColor: `${accent}24`,
            color: accent,
          }}
        >
          <Icon size={21} strokeWidth={2.2} />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        <p
          className={`text-[9px] font-semibold sm:text-[10px] ${
            dark ? "text-white/40" : "text-[#77766F]"
          }`}
        >
          {description}
        </p>

        <ArrowUpRight
          size={16}
          className={`shrink-0 transition group-hover:-translate-y-1 group-hover:translate-x-1 ${
            dark ? "text-white/35" : "text-[#77766F]"
          }`}
        />
      </div>

      <span
        className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full border-[17px] opacity-[0.055]"
        style={{ borderColor: accent }}
      />
    </Link>
  );
}

function RegistrationChart({ data, loading, dark, accent }) {
  const maxValue = Math.max(...data.map((item) => item.count), 1);
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const peak = data.reduce(
    (best, item) => (item.count > best.count ? item : best),
    { month: "—", count: 0 },
  );

  return (
    <Panel className="p-5 sm:p-6" dark={dark}>
      <SectionHeading
        eyebrow="Membership activity"
        title="Registration history"
        dark={dark}
        action={
          <span
            className={`rounded-full px-3 py-2 text-[9px] font-bold ${
              dark
                ? "bg-white/[0.06] text-white/50"
                : "bg-white text-[#77766F]"
            }`}
          >
            Last 12 months
          </span>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        <div>
          <p
            className={`text-[9px] font-bold uppercase tracking-wider ${
              dark ? "text-white/35" : "text-[#85847D]"
            }`}
          >
            Total registrations
          </p>
          <p
            className={`mt-1 text-[25px] font-extrabold tracking-tight ${
              dark ? "text-white" : "text-[#191A1D]"
            }`}
          >
            {loading ? "—" : formatNumber(total)}
          </p>
        </div>

        <div>
          <p
            className={`text-[9px] font-bold uppercase tracking-wider ${
              dark ? "text-white/35" : "text-[#85847D]"
            }`}
          >
            Busiest month
          </p>
          <p
            className={`mt-1 text-[15px] font-extrabold ${
              dark ? "text-white" : "text-[#191A1D]"
            }`}
          >
            {loading ? "—" : peak.count ? peak.month : "—"}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: accent }}
          />
          <span
            className={`text-[9px] font-semibold ${
              dark ? "text-white/45" : "text-[#77766F]"
            }`}
          >
            New family records
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex h-[205px] items-end gap-2">
          {SHORT_MONTHS.map((month) => (
            <div
              key={month}
              className="flex flex-1 flex-col items-center gap-2"
            >
              <div
                className={`h-28 w-full animate-pulse rounded-t-lg ${
                  dark ? "bg-white/10" : "bg-black/[0.06]"
                }`}
              />
              <span
                className={`text-[8px] ${
                  dark ? "text-white/30" : "text-[#999890]"
                }`}
              >
                {month}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex h-[205px] items-end gap-1.5 sm:gap-3">
          {data.map((item, index) => {
            const height =
              item.count === 0
                ? 4
                : Math.max((item.count / maxValue) * 145, 8);

            const isCurrent = index === data.length - 1;

            return (
              <div
                key={`${item.month}-${index}`}
                className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <span
                  className={`text-[8px] font-extrabold sm:text-[9px] ${
                    dark ? "text-white/60" : "text-[#55554F]"
                  }`}
                >
                  {item.count || ""}
                </span>

                <div className="flex h-[145px] w-full items-end">
                  <div
                    className="w-full rounded-t-[7px] transition-all duration-500 group-hover:brightness-110"
                    style={{
                      height: `${height}px`,
                      backgroundColor: isCurrent
                        ? accent
                        : dark
                          ? "#55565A"
                          : "#C9C8C0",
                      opacity: isCurrent ? 1 : 0.8,
                    }}
                    title={`${item.month}: ${item.count} registrations`}
                  />
                </div>

                <span
                  className={`text-[8px] sm:text-[9px] ${
                    isCurrent
                      ? dark
                        ? "font-extrabold text-white"
                        : "font-extrabold text-[#191A1D]"
                      : dark
                        ? "text-white/35"
                        : "text-[#85847D]"
                  }`}
                >
                  {item.month}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function GroupDistribution({ fellowships, groups, loading, dark, accent }) {
  const total = fellowships + groups;
  const fellowshipPercent = total
    ? (fellowships / total) * 100
    : 0;
  const groupPercent = total
    ? (groups / total) * 100
    : 0;

  return (
    <Panel className="p-5 sm:p-6" dark={dark}>
      <SectionHeading
        eyebrow="Church communities"
        title="How we're organised"
        dark={dark}
        action={
          <Link
            to="/groups"
            className={`flex items-center gap-1 text-[10px] font-extrabold ${
              dark
                ? "text-white/55 hover:text-white"
                : "text-[#68675F] hover:text-[#191A1D]"
            }`}
          >
            View all <ArrowUpRight size={14} />
          </Link>
        }
      />

      {loading ? (
        <div
          className={`h-5 animate-pulse rounded-full ${
            dark ? "bg-white/10" : "bg-black/[0.06]"
          }`}
        />
      ) : (
        <>
          <div className="flex items-end gap-3">
            <p
              className={`text-[47px] font-extrabold leading-none tracking-[-2.5px] ${
                dark ? "text-white" : "text-[#191A1D]"
              }`}
            >
              {formatNumber(total)}
            </p>
            <p
              className={`pb-1 text-[10px] font-semibold ${
                dark ? "text-white/40" : "text-[#85847D]"
              }`}
            >
              active communities
            </p>
          </div>

          <div className="mt-7 flex h-[17px] w-full overflow-hidden rounded-full bg-black/[0.07]">
            <div
              className="h-full rounded-l-full transition-all"
              style={{
                width: `${fellowshipPercent}%`,
                backgroundColor: accent,
              }}
            />
            <div
              className="h-full transition-all"
              style={{
                width: `${groupPercent}%`,
                backgroundColor: dark ? "#78B7E8" : "#78AFCB",
              }}
            />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span
                  className={`text-[10px] font-bold ${
                    dark ? "text-white/55" : "text-[#77766F]"
                  }`}
                >
                  Fellowships
                </span>
              </div>
              <p
                className={`mt-2 text-[28px] font-extrabold ${
                  dark ? "text-white" : "text-[#191A1D]"
                }`}
              >
                {formatNumber(fellowships)}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#78B7E8]" />
                <span
                  className={`text-[10px] font-bold ${
                    dark ? "text-white/55" : "text-[#77766F]"
                  }`}
                >
                  Church groups
                </span>
              </div>
              <p
                className={`mt-2 text-[28px] font-extrabold ${
                  dark ? "text-white" : "text-[#191A1D]"
                }`}
              >
                {formatNumber(groups)}
              </p>
            </div>
          </div>
        </>
      )}
    </Panel>
  );
}

function MiniCalendar({ events, loading, dark, accent }) {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const today = new Date();
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventDays = useMemo(() => {
    const map = new Map();

    events.forEach((event) => {
      if (!event.event_date) return;
      const day = Number(event.event_date.slice(8, 10));
      map.set(day, (map.get(day) || 0) + 1);
    });

    return map;
  }, [events]);

  const calendarCells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const isCurrentMonth =
    year === today.getFullYear() && month === today.getMonth();

  return (
    <Panel className="p-5 sm:p-6" dark={dark}>
      <SectionHeading
        eyebrow="This month"
        title="Church calendar"
        dark={dark}
        action={
          <Link
            to="/events/church-calendar"
            aria-label="Open full church calendar"
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
              dark
                ? "bg-white/[0.06] text-white/70 hover:bg-white/10"
                : "bg-white text-[#55554F] hover:bg-[#EFEEE8]"
            }`}
          >
            <ArrowUpRight size={16} />
          </Link>
        }
      />

      <div className="mb-4 flex items-center justify-between">
        <div>
          <p
            className={`text-[18px] font-extrabold tracking-[-0.6px] ${
              dark ? "text-white" : "text-[#191A1D]"
            }`}
          >
            {MONTHS[month]} {year}
          </p>
          <p
            className={`mt-0.5 text-[9px] ${
              dark ? "text-white/40" : "text-[#85847D]"
            }`}
          >
            {loading
              ? "Loading events..."
              : `${events.length} event${events.length === 1 ? "" : "s"} this month`}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setVisibleMonth(new Date(year, month - 1, 1))
            }
            aria-label="Previous month"
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              dark
                ? "text-white/55 hover:bg-white/[0.08]"
                : "text-[#77766F] hover:bg-white"
            }`}
          >
            <ChevronLeft size={16} />
          </button>

          <button
            type="button"
            onClick={() =>
              setVisibleMonth(new Date(year, month + 1, 1))
            }
            aria-label="Next month"
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              dark
                ? "text-white/55 hover:bg-white/[0.08]"
                : "text-[#77766F] hover:bg-white"
            }`}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-2 text-center">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
          <span
            key={`${day}-${index}`}
            className={`pb-2 text-[9px] font-extrabold ${
              dark ? "text-white/30" : "text-[#999890]"
            }`}
          >
            {day}
          </span>
        ))}

        {calendarCells.map((day, index) => {
          if (!day) {
            return <span key={`blank-${index}`} />;
          }

          const isToday =
            isCurrentMonth && day === today.getDate();
          const hasEvent = eventDays.has(day);
          const eventCount = eventDays.get(day) || 0;

          return (
            <Link
              key={day}
              to="/events/church-calendar"
              title={
                hasEvent
                  ? `${eventCount} event${eventCount === 1 ? "" : "s"} on ${day} ${MONTHS[month]}`
                  : `Open calendar for ${day} ${MONTHS[month]}`
              }
              className={`relative mx-auto flex h-9 w-9 flex-col items-center justify-center rounded-[12px] text-[11px] font-bold transition sm:h-10 sm:w-10 ${
                isToday
                  ? "text-[#17181B]"
                  : dark
                    ? "text-white/70 hover:bg-white/[0.08]"
                    : "text-[#55554F] hover:bg-white"
              }`}
              style={
                isToday
                  ? { backgroundColor: accent }
                  : undefined
              }
            >
              {day}
              {hasEvent && (
                <span
                  className={`absolute bottom-[4px] h-[4px] w-[4px] rounded-full ${
                    isToday ? "bg-[#17181B]" : ""
                  }`}
                  style={
                    isToday
                      ? undefined
                      : { backgroundColor: accent }
                  }
                />
              )}
            </Link>
          );
        })}
      </div>

      <div
        className={`mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4 ${
          dark ? "border-white/[0.07]" : "border-[#EAE8E2]"
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: accent }}
          />
          <span
            className={`text-[9px] font-semibold ${
              dark ? "text-white/40" : "text-[#85847D]"
            }`}
          >
            Scheduled events
          </span>
        </div>

        <Link
          to="/events/church-calendar"
          className={`text-[9px] font-extrabold ${
            dark ? "text-white/65 hover:text-white" : "text-[#55554F]"
          }`}
        >
          Open calendar <ArrowRight size={12} className="ml-1 inline" />
        </Link>
      </div>
    </Panel>
  );
}

function UpcomingEvents({ events, loading, dark }) {
  return (
    <Panel className="p-5 sm:p-6" dark={dark}>
      <SectionHeading
        eyebrow="Don't miss these"
        title="Coming up"
        dark={dark}
        action={
          <Link
            to="/events/church-calendar"
            className={`flex items-center gap-1 text-[10px] font-extrabold ${
              dark
                ? "text-white/55 hover:text-white"
                : "text-[#68675F] hover:text-[#191A1D]"
            }`}
          >
            All events <ArrowUpRight size={14} />
          </Link>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className={`h-[65px] animate-pulse rounded-2xl ${
                dark ? "bg-white/[0.06]" : "bg-black/[0.05]"
              }`}
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex min-h-[150px] flex-col items-center justify-center text-center">
          <CalendarDays
            size={25}
            className={dark ? "text-white/30" : "text-[#9A9991]"}
          />
          <p
            className={`mt-3 text-[12px] font-extrabold ${
              dark ? "text-white" : "text-[#191A1D]"
            }`}
          >
            Nothing scheduled just yet.
          </p>
          <p
            className={`mt-1 text-[10px] ${
              dark ? "text-white/40" : "text-[#85847D]"
            }`}
          >
            New events will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {events.slice(0, 4).map((event) => {
            const date = new Date(`${event.event_date}T00:00:00`);

            return (
              <Link
                key={event.id}
                to="/events/church-calendar"
                className={`flex min-w-0 items-center gap-3 rounded-[16px] p-3 transition ${
                  dark
                    ? "bg-white/[0.045] hover:bg-white/[0.08]"
                    : "bg-white hover:bg-[#F0EFE9]"
                }`}
              >
                <div
                  className={`flex h-[47px] w-[47px] shrink-0 flex-col items-center justify-center rounded-[13px] ${
                    dark ? "bg-[#303136]" : "bg-[#EDECE6]"
                  }`}
                >
                  <span
                    className={`text-[18px] font-extrabold leading-none ${
                      dark ? "text-white" : "text-[#191A1D]"
                    }`}
                  >
                    {date.getDate()}
                  </span>
                  <span
                    className={`mt-1 text-[8px] font-extrabold uppercase ${
                      dark ? "text-white/40" : "text-[#77766F]"
                    }`}
                  >
                    {date.toLocaleDateString("en-IN", {
                      month: "short",
                    })}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-[11px] font-extrabold ${
                      dark ? "text-white" : "text-[#191A1D]"
                    }`}
                  >
                    {event.title}
                  </p>

                  <div
                    className={`mt-1 flex min-w-0 items-center gap-2 text-[9px] ${
                      dark ? "text-white/40" : "text-[#85847D]"
                    }`}
                  >
                    <Clock3 size={11} className="shrink-0" />
                    <span className="shrink-0">
                      {event.start_time?.slice(0, 5) || "Time not set"}
                    </span>
                    {event.location && (
                      <>
                        <span>·</span>
                        <MapPin size={10} className="shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </>
                    )}
                  </div>
                </div>

                <ChevronRight
                  size={15}
                  className={`shrink-0 ${
                    dark ? "text-white/30" : "text-[#AAA99F]"
                  }`}
                />
              </Link>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function RecentMemberships({ memberships, loading, dark }) {
  return (
    <Panel className="p-5 sm:p-6" dark={dark}>
      <SectionHeading
        eyebrow="Fresh from the directory"
        title="Recently added"
        dark={dark}
        action={
          <Link
            to="/membership"
            className={`flex items-center gap-1 text-[10px] font-extrabold ${
              dark
                ? "text-white/55 hover:text-white"
                : "text-[#68675F] hover:text-[#191A1D]"
            }`}
          >
            Open directory <ArrowUpRight size={14} />
          </Link>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className={`h-11 animate-pulse rounded-xl ${
                dark ? "bg-white/[0.06]" : "bg-black/[0.05]"
              }`}
            />
          ))}
        </div>
      ) : memberships.length === 0 ? (
        <div
          className={`py-10 text-center text-[11px] ${
            dark ? "text-white/40" : "text-[#85847D]"
          }`}
        >
          No recent membership records available.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left">
            <thead>
              <tr
                className={`border-b text-[9px] font-extrabold uppercase tracking-[0.1em] ${
                  dark
                    ? "border-white/[0.08] text-white/35"
                    : "border-[#E6E4DE] text-[#89887F]"
                }`}
              >
                <th className="pb-3 pr-3">Number</th>
                <th className="pb-3 pr-3">Family head</th>
                <th className="pb-3 pr-3">Area</th>
                <th className="pb-3 text-right">Added</th>
              </tr>
            </thead>

            <tbody>
              {memberships.map((item) => (
                <tr
                  key={item.id}
                  className={`border-b last:border-0 ${
                    dark ? "border-white/[0.06]" : "border-[#EAE8E2]"
                  }`}
                >
                  <td className="py-3 pr-3">
                    <Link
                      to={`/memberships/${item.id}`}
                      className={`text-[11px] font-extrabold ${
                        dark
                          ? "text-white hover:text-[var(--accent)]"
                          : "text-[#191A1D] hover:text-[var(--accent-dark)]"
                      }`}
                    >
                      {item.membership_number || "—"}
                    </Link>
                  </td>

                  <td
                    className={`max-w-[150px] truncate py-3 pr-3 text-[10px] font-bold ${
                      dark ? "text-white/70" : "text-[#55554F]"
                    }`}
                  >
                    {item.head_name || "Not assigned"}
                  </td>

                  <td
                    className={`max-w-[110px] truncate py-3 pr-3 text-[10px] ${
                      dark ? "text-white/40" : "text-[#85847D]"
                    }`}
                  >
                    {item.area || "—"}
                  </td>

                  <td
                    className={`whitespace-nowrap py-3 text-right text-[9px] ${
                      dark ? "text-white/40" : "text-[#85847D]"
                    }`}
                  >
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString(
                          "en-IN",
                          {
                            day: "2-digit",
                            month: "short",
                          },
                        )
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function QuickLink({ to, icon: Icon, title, description, accent, dark }) {
  return (
    <Link
      to={to}
      className={`group flex min-w-0 items-center gap-3 rounded-[18px] border p-4 transition-all duration-200 hover:-translate-y-0.5 ${
        dark
          ? "border-white/[0.07] bg-[#191A1D] hover:bg-[#222328]"
          : "border-[#E4E2DC] bg-[#F8F7F3] hover:bg-white hover:shadow-md"
      }`}
    >
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"
        style={{
          backgroundColor: `${accent}24`,
          color: accent,
        }}
      >
        <Icon size={19} strokeWidth={2.1} />
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-[11px] font-extrabold ${
            dark ? "text-white" : "text-[#191A1D]"
          }`}
        >
          {title}
        </p>
        <p
          className={`mt-1 truncate text-[9px] ${
            dark ? "text-white/40" : "text-[#85847D]"
          }`}
        >
          {description}
        </p>
      </div>

      <ArrowUpRight
        size={15}
        className={`shrink-0 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${
          dark ? "text-white/35" : "text-[#85847D]"
        }`}
      />
    </Link>
  );
}

export default function DashboardPage() {
  const {
    user,
    profile,
    role,
    permissions,
    assignedFellowshipIds = [],
    assignedFellowships = [],
  } = useAuth();

  const { theme, isDark } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [stats, setStats] = useState({
    memberships: 0,
    people: 0,
    fellowships: 0,
    groups: 0,
    events: 0,
    leadership: 0,
  });

  const [registrations, setRegistrations] = useState([]);
  const [recentMemberships, setRecentMemberships] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [monthEvents, setMonthEvents] = useState([]);

  const membershipAccess = permissions.getAccess("membership");
  const groupsAccess = permissions.getAccess("groups");
  const eventsAccess = permissions.getAccess("events");
  const leadershipAccess = permissions.getAccess("leadership");

  const canSeeMembership =
    membershipAccess === "full" || membershipAccess === "read";

  const isAssignedMembership = membershipAccess === "assigned";

  const canSeeGroups =
    groupsAccess === "full" ||
    groupsAccess === "read" ||
    groupsAccess === "assigned";

  const canSeeEvents =
    eventsAccess === "full" || eventsAccess === "read";

  const canSeeLeadership =
    leadershipAccess === "full" || leadershipAccess === "read";

  const canSeeCommunications = permissions.canAccess("communications");
  const canSeeReports = permissions.canAccess("reports");
  const canManageUsers = permissions.canAccess("administration");

  const firstName =
    profile?.first_name ||
    profile?.name ||
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "there";

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const now = new Date();
      const today = dateKey(now);

      const monthStart = dateKey(
        new Date(now.getFullYear(), now.getMonth(), 1),
      );

      const monthEnd = dateKey(
        new Date(now.getFullYear(), now.getMonth() + 1, 0),
      );

      const twelveMonthsAgo = new Date(
        now.getFullYear(),
        now.getMonth() - 11,
        1,
      );

      const chartStart = dateKey(twelveMonthsAgo);
      const tasks = [];

      if (canSeeMembership) {
        tasks.push(
          Promise.all([
            supabase
              .from("memberships")
              .select(
                "id, membership_number, head_member_id, membership_status, area, created_at, members!memberships_head_member_id_fkey(name)",
                { count: "exact" },
              )
              .order("created_at", { ascending: false })
              .limit(6),

            supabase
              .from("members")
              .select("id, status", { count: "exact", head: true }),

            supabase
              .from("memberships")
              .select("id", { count: "exact", head: true }),

            supabase
              .from("memberships")
              .select("id, created_at")
              .gte("created_at", chartStart)
              .lte("created_at", now.toISOString()),
          ]).then(([recent, people, memberships, chart]) => ({
            type: "membership",
            recent,
            people,
            memberships,
            chart,
          })),
        );
      }

      if (isAssignedMembership && assignedFellowshipIds.length > 0) {
        tasks.push(
          supabase
            .from("member_group_assignments")
            .select("member_id")
            .in("group_id", assignedFellowshipIds)
            .is("valid_until", null)
            .then((result) => ({
              type: "assigned-members",
              result,
            })),
        );
      }

      if (canSeeGroups) {
        tasks.push(
          supabase
            .from("church_groups")
            .select("id, group_type, group_status")
            .eq("group_status", "Active")
            .then((result) => ({
              type: "groups",
              result,
            })),
        );
      }

      if (canSeeEvents) {
        tasks.push(
          supabase
            .from("church_events")
            .select("id, title, event_date, start_time, location, event_type")
            .gte("event_date", today)
            .order("event_date", { ascending: true })
            .order("start_time", { ascending: true })
            .limit(5)
            .then((result) => ({
              type: "events",
              result,
            })),
        );

        tasks.push(
          supabase
            .from("church_events")
            .select("id, title, event_date, start_time, location, event_type")
            .gte("event_date", monthStart)
            .lte("event_date", monthEnd)
            .order("event_date", { ascending: true })
            .order("start_time", { ascending: true })
            .then((result) => ({
              type: "month-events",
              result,
            })),
        );
      }

      if (canSeeLeadership) {
        tasks.push(
          supabase
            .from("leadership_appointments")
            .select("id, valid_from, valid_until")
            .is("valid_until", null)
            .then((result) => ({
              type: "leadership",
              result,
            })),
        );
      }

      const results = await Promise.all(tasks);

      const nextStats = {
        memberships: 0,
        people: 0,
        fellowships: 0,
        groups: 0,
        events: 0,
        leadership: 0,
      };

      let nextRecent = [];
      let nextRegistrations = [];
      let nextEvents = [];
      let nextMonthEvents = [];

      for (const item of results) {
        if (item.type === "membership") {
          if (item.recent.error) throw item.recent.error;
          if (item.people.error) throw item.people.error;
          if (item.memberships.error) throw item.memberships.error;
          if (item.chart.error) throw item.chart.error;

          const recentRows = item.recent.data ?? [];
          const chartRows = item.chart.data ?? [];

          nextStats.memberships = item.memberships.count ?? 0;
          nextStats.people = item.people.count ?? 0;

          nextRecent = recentRows.map((row) => ({
            ...row,
            head_name: row.members?.name || "Not assigned",
          }));

          const monthCounts = new Map();

          for (let index = 0; index < 12; index += 1) {
            const date = new Date(
              now.getFullYear(),
              now.getMonth() - 11 + index,
              1,
            );

            const key = `${date.getFullYear()}-${String(
              date.getMonth() + 1,
            ).padStart(2, "0")}`;

            monthCounts.set(key, {
              month: SHORT_MONTHS[date.getMonth()],
              count: 0,
            });
          }

          for (const row of chartRows) {
            if (!row.created_at) continue;

            const date = new Date(row.created_at);
            const key = `${date.getFullYear()}-${String(
              date.getMonth() + 1,
            ).padStart(2, "0")}`;

            if (monthCounts.has(key)) {
              monthCounts.get(key).count += 1;
            }
          }

          nextRegistrations = [...monthCounts.values()];
        }

        if (item.type === "assigned-members") {
          if (item.result.error) throw item.result.error;

          nextStats.people = new Set(
            (item.result.data ?? []).map((row) => row.member_id),
          ).size;
        }

        if (item.type === "groups") {
          if (item.result.error) throw item.result.error;

          const activeGroups = item.result.data ?? [];

          nextStats.fellowships = activeGroups.filter(
            (group) => group.group_type === "fellowship",
          ).length;

          nextStats.groups = activeGroups.filter(
            (group) => group.group_type === "group",
          ).length;
        }

        if (item.type === "events") {
          if (item.result.error) throw item.result.error;

          nextEvents = item.result.data ?? [];
          nextStats.events = nextEvents.length;
        }

        if (item.type === "month-events") {
          if (item.result.error) throw item.result.error;
          nextMonthEvents = item.result.data ?? [];
        }

        if (item.type === "leadership") {
          if (item.result.error) throw item.result.error;
          nextStats.leadership = item.result.data?.length ?? 0;
        }
      }

      setStats(nextStats);
      setRecentMemberships(nextRecent);
      setRegistrations(nextRegistrations);
      setUpcomingEvents(nextEvents);
      setMonthEvents(nextMonthEvents);
    } catch (err) {
      console.error("Dashboard load failed:", err);
      setError(err.message || "Unable to load dashboard information.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    canSeeMembership,
    isAssignedMembership,
    assignedFellowshipIds,
    canSeeGroups,
    canSeeEvents,
    canSeeLeadership,
  ]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const quickLinks = useMemo(() => {
    const links = [];

    if (canSeeMembership) {
      links.push({
        to: "/membership",
        icon: Users,
        title: "Membership directory",
        description: "Browse family records",
      });
    }

    if (isAssignedMembership) {
      links.push({
        to: "/members",
        icon: Users,
        title: "My fellowship members",
        description: "View assigned members",
      });
    }

    if (canSeeGroups) {
      links.push({
        to: "/groups",
        icon: UsersRound,
        title: "Fellowships & groups",
        description: "Explore church communities",
      });
    }

    if (canSeeEvents) {
      links.push({
        to: "/events/church-calendar",
        icon: CalendarDays,
        title: "Church calendar",
        description: "View upcoming events",
      });
    }

    if (canSeeLeadership) {
      links.push({
        to: "/leadership",
        icon: Network,
        title: "Leadership",
        description: "Church organisation",
      });
    }

    if (canSeeCommunications) {
      links.push({
        to: "/communications",
        icon: Activity,
        title: "Communications",
        description: "Announcements and special days",
      });
    }

    if (canSeeReports) {
      links.push({
        to: "/reports",
        icon: ShieldCheck,
        title: "Reports",
        description: "Church records and insights",
      });
    }

    if (canManageUsers) {
      links.push({
        to: "/users",
        icon: UsersRound,
        title: "User management",
        description: "Manage access and accounts",
      });
    }

    return links;
  }, [
    canSeeMembership,
    isAssignedMembership,
    canSeeGroups,
    canSeeEvents,
    canSeeLeadership,
    canSeeCommunications,
    canSeeReports,
    canManageUsers,
  ]);

  const hasMembershipOverview =
    canSeeMembership || isAssignedMembership;

  const todayLabel = formatLongDate();
  const mutedText = isDark ? "text-white/45" : "text-[#77766F]";
  const pageText = isDark ? "text-white" : "text-[#191A1D]";

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6 lg:space-y-7">
      {/* Welcome */}
      <section
        className={`relative isolate overflow-hidden rounded-[25px] border p-5 sm:rounded-[28px] sm:p-7 lg:p-9 ${
          isDark
            ? "border-white/[0.07] bg-[#17181B]"
            : "border-[#E2E0D9] bg-[#EAE9E3]"
        }`}
      >
        <div
          className={`pointer-events-none absolute -right-20 -top-28 hidden h-[330px] w-[330px] rounded-full border-[44px] sm:block ${
            isDark ? "border-white/[0.035]" : "border-black/[0.035]"
          }`}
        />

        <div
          className={`pointer-events-none absolute -bottom-36 right-[24%] hidden h-[270px] w-[270px] rounded-full border-[38px] sm:block ${
            isDark ? "border-white/[0.035]" : "border-black/[0.035]"
          }`}
        />

        <div className="relative z-10 grid min-w-0 gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="min-w-0 max-w-[760px]">
            <div className="mb-6 flex items-center gap-3">
              <div className="min-w-0">
              </div>
            </div>

            <h1
              className={`text-[36px] font-extrabold leading-[1.02] tracking-[-1.8px] sm:text-[49px] lg:text-[60px] ${
                isDark ? "text-white" : "text-[#17181B]"
              }`}
            >
              {getGreeting()},
              <br />
              <span style={{ color: theme.accent }}>{firstName}.</span>
            </h1>

            <p
              className={`mt-4 max-w-[490px] text-[11px] font-medium leading-[1.8] sm:mt-5 sm:text-[13px] ${
                isDark ? "text-white/55" : "text-[#62625B]"
              }`}
            >
              Here's what's happening around your church. Your people,
              records and activities — all in one place.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-3.5 py-2 text-[9px] font-extrabold ${
                  isDark
                    ? "border-white/10 bg-white/[0.06] text-white/75"
                    : "border-black/[0.08] bg-white/65 text-[#484943]"
                }`}
              >
                {role || "Church Desk"}
              </span>

              {assignedFellowships.map((fellowship) => (
                <span
                  key={fellowship.id}
                  className="rounded-full px-3.5 py-2 text-[9px] font-extrabold"
                  style={{
                    backgroundColor: theme.accent,
                    color: "#17181B",
                  }}
                >
                  {fellowship.name}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-end">
            <div
              className={`min-w-0 rounded-[17px] border px-4 py-3 sm:px-5 sm:py-4 ${
                isDark
                  ? "border-white/10 bg-white/[0.055]"
                  : "border-black/[0.07] bg-white/65"
              }`}
            >
              <p
                className={`text-[8px] font-extrabold uppercase tracking-[0.16em] ${
                  isDark ? "text-white/40" : "text-[#85847D]"
                }`}
              >
                Today
              </p>
              <p
                className={`mt-1.5 text-[10px] font-extrabold sm:text-[12px] ${
                  isDark ? "text-white" : "text-[#191A1D]"
                }`}
              >
                {todayLabel}
              </p>
            </div>

            <button
              type="button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
              aria-label="Refresh dashboard"
              title="Refresh dashboard"
              className={`flex h-[45px] w-[45px] shrink-0 items-center justify-center rounded-[15px] border transition hover:rotate-[-20deg] disabled:opacity-50 ${
                isDark
                  ? "border-white/10 bg-white/[0.055] text-white hover:bg-white/10"
                  : "border-black/[0.07] bg-white/65 text-[#191A1D] hover:bg-white"
              }`}
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        <div
          className="absolute bottom-0 left-0 h-[4px] w-full"
          style={{
            background: `linear-gradient(90deg, ${theme.accent}, transparent 75%)`,
          }}
        />
      </section>

      {/* Error */}
      {error && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            isDark
              ? "border-red-400/20 bg-red-400/[0.07] text-red-300"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-extrabold">
              Some dashboard information could not be loaded.
            </p>
            <p className="mt-1 break-words text-[10px] opacity-80">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            className="shrink-0 text-[10px] font-extrabold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p
              className={`text-[9px] font-extrabold uppercase tracking-[0.17em] ${mutedText}`}
            >
              At a glance
            </p>
            <h2
              className={`mt-1 text-[23px] font-extrabold tracking-[-1px] sm:text-[26px] ${pageText}`}
            >
              Your church, in numbers.
            </h2>
          </div>

          <span
            className={`flex items-center gap-2 rounded-full border px-3 py-2 text-[9px] font-bold ${
              isDark
                ? "border-white/[0.07] bg-white/[0.04] text-white/45"
                : "border-[#E4E2DC] bg-[#F8F7F3] text-[#77766F]"
            }`}
          >
            <Activity size={12} />
            Live database figures
          </span>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {hasMembershipOverview && (
            <>
              <StatCard
                label={isAssignedMembership ? "Assigned members" : "Memberships"}
                value={isAssignedMembership ? stats.people : stats.memberships}
                description={
                  isAssignedMembership
                    ? "People in your fellowships"
                    : "Registered family records"
                }
                icon={Users}
                accent={theme.accent}
                to={isAssignedMembership ? "/members" : "/membership"}
                loading={loading}
                dark={isDark}
                variant={0}
              />

              <StatCard
                label={isAssignedMembership ? "My fellowships" : "People"}
                value={
                  isAssignedMembership
                    ? assignedFellowshipIds.length
                    : stats.people
                }
                description={
                  isAssignedMembership
                    ? "Your active fellowships"
                    : "People in the directory"
                }
                icon={UserRound}
                accent="#78B7E8"
                to={isAssignedMembership ? "/groups" : "/members"}
                loading={loading}
                dark={isDark}
                variant={1}
              />
            </>
          )}

          {canSeeGroups && (
            <>
              <StatCard
                label="Fellowships"
                value={
                  groupsAccess === "assigned"
                    ? assignedFellowshipIds.length
                    : stats.fellowships
                }
                description="Active church fellowships"
                icon={UsersRound}
                accent="#A7D957"
                to="/groups"
                loading={loading}
                dark={isDark}
                variant={2}
              />

              <StatCard
                label="Church groups"
                value={stats.groups}
                description="Active ministry groups"
                icon={Church}
                accent="#E9A477"
                to="/groups"
                loading={loading}
                dark={isDark}
                variant={3}
              />
            </>
          )}

          {canSeeEvents && (
            <StatCard
              label="Upcoming events"
              value={stats.events}
              description="Scheduled from today onwards"
              icon={CalendarDays}
              accent="#78B7E8"
              to="/events/church-calendar"
              loading={loading}
              dark={isDark}
              variant={1}
            />
          )}

          {canSeeLeadership && (
            <StatCard
              label="Active appointments"
              value={stats.leadership}
              description="Current leadership appointments"
              icon={Network}
              accent="#C29AE8"
              to="/leadership"
              loading={loading}
              dark={isDark}
              variant={2}
            />
          )}
        </div>
      </section>

      {/* Main dashboard grid */}
      <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)]">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {canSeeMembership && (
            <RegistrationChart
              data={registrations}
              loading={loading}
              dark={isDark}
              accent={theme.accent}
            />
          )}

          {canSeeGroups && (
            <GroupDistribution
              fellowships={stats.fellowships}
              groups={stats.groups}
              loading={loading}
              dark={isDark}
              accent={theme.accent}
            />
          )}

          {canSeeMembership && (
            <RecentMemberships
              memberships={recentMemberships}
              loading={loading}
              dark={isDark}
            />
          )}

          {!canSeeMembership && !canSeeGroups && (
            <Panel className="p-6" dark={isDark}>
              <SectionHeading
                eyebrow="Your workspace"
                title="Your assigned areas"
                dark={isDark}
              />
              <p
                className={`text-[12px] leading-7 ${
                  isDark ? "text-white/50" : "text-[#77766F]"
                }`}
              >
                Your dashboard displays information from the workspaces
                assigned to your account. Use the shortcuts below to access
                your available areas.
              </p>
            </Panel>
          )}
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
          {canSeeEvents && (
            <>
              <MiniCalendar
                events={monthEvents}
                loading={loading}
                dark={isDark}
                accent={theme.accent}
              />

              <UpcomingEvents
                events={upcomingEvents}
                loading={loading}
                dark={isDark}
              />
            </>
          )}
        </div>
      </section>

      {/* Quick access */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p
              className={`text-[9px] font-extrabold uppercase tracking-[0.17em] ${mutedText}`}
            >
              Your workspace
            </p>
            <h2
              className={`mt-1 text-[23px] font-extrabold tracking-[-1px] sm:text-[26px] ${pageText}`}
            >
              Pick up where you left off.
            </h2>
          </div>

          <span className={`text-[9px] font-semibold ${mutedText}`}>
            {quickLinks.length} available destinations
          </span>
        </div>

        {quickLinks.length > 0 ? (
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {quickLinks.map((link) => (
              <QuickLink
                key={link.to}
                {...link}
                accent={theme.accent}
                dark={isDark}
              />
            ))}
          </div>
        ) : (
          <Panel className="p-5" dark={isDark}>
            <p className={`text-[11px] ${mutedText}`}>
              No workspace shortcuts are currently available.
            </p>
          </Panel>
        )}
      </section>

      {/* Footer */}
      <footer
        className={`flex flex-wrap items-center justify-between gap-3 border-t pt-4 pb-2 ${
          isDark ? "border-white/[0.07]" : "border-[#E4E2DC]"
        }`}
      >
        <p className={`text-[9px] font-semibold ${mutedText}`}>
          CHURCH DESK <span className="px-1.5">/</span> ECI ST. STEPHEN'S CHURCH
        </p>

        <p
          className={`flex items-center gap-1.5 text-[9px] font-semibold ${mutedText}`}
        >
          <ShieldCheck size={12} />
          Role-based workspace
        </p>
      </footer>
    </div>
  );
}
