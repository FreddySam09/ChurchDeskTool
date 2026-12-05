
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Cake,
  CalendarDays,
  FileSpreadsheet,
  FileText,
  Heart,
  LoaderCircle,
  Search,
} from "lucide-react";

import { getSpecialDays } from "../../services/communications/communicationsService";
import {
  exportSpecialDaysToExcel,
  exportSpecialDaysToPdf,
} from "./specialDaysExportService";

const MONTHS = [
  { value: "01", label: "January", days: 31 },
  { value: "02", label: "February", days: 29 },
  { value: "03", label: "March", days: 31 },
  { value: "04", label: "April", days: 30 },
  { value: "05", label: "May", days: 31 },
  { value: "06", label: "June", days: 30 },
  { value: "07", label: "July", days: 31 },
  { value: "08", label: "August", days: 31 },
  { value: "09", label: "September", days: 30 },
  { value: "10", label: "October", days: 31 },
  { value: "11", label: "November", days: 30 },
  { value: "12", label: "December", days: 31 },
];

const WEEK_OPTIONS = [
  { id: "previous", label: "Previous Week", offset: -1 },
  { id: "this", label: "This Week", offset: 0 },
  { id: "next", label: "Next Week", offset: 1 },
];

const inputClass =
  "min-h-[42px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-light)]";

function toMonthDay(date) {
  return {
    month: String(date.getMonth() + 1).padStart(2, "0"),
    day: String(date.getDate()).padStart(2, "0"),
  };
}

function monthDayToServiceDate(value) {
  // Leap year permits February 29. The service ignores the year.
  return `2000-${value.month}-${value.day}`;
}

function getWeekMonthDays(offset = 0) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay() + offset * 7);

  const saturday = new Date(sunday);
  saturday.setDate(sunday.getDate() + 6);

  return {
    from: toMonthDay(sunday),
    to: toMonthDay(saturday),
  };
}

function parseMonthDayParameter(value) {
  if (!value) return null;

  // Accept MM-DD and YYYY-MM-DD. The year is intentionally ignored.
  const match = String(value)
    .trim()
    .match(/^(?:\d{4}-)?(\d{2})-(\d{2})$/);

  if (!match) return null;

  const [, month, day] = match;
  const monthConfig = MONTHS.find((item) => item.value === month);

  if (!monthConfig) return null;

  const numericDay = Number(day);

  if (
    !Number.isInteger(numericDay) ||
    numericDay < 1 ||
    numericDay > monthConfig.days
  ) {
    return null;
  }

  return {
    month,
    day,
  };
}

function getRequestedRange(searchParams) {
  const from = parseMonthDayParameter(searchParams.get("from"));
  const to = parseMonthDayParameter(searchParams.get("to"));

  // Only use the requested range when both dates are valid.
  if (from && to) {
    return { from, to };
  }

  return getWeekMonthDays(0);
}

function formatMonthDay(value) {
  if (!value?.month || !value?.day) return "—";

  return new Date(
    `2000-${value.month}-${String(value.day).padStart(2, "0")}T12:00:00`,
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function formatRange(from, to) {
  return `${formatMonthDay(from)} – ${formatMonthDay(to)}`;
}

function dateToMonthDay(dateValue) {
  if (!dateValue || String(dateValue).length < 10) return null;

  return {
    month: String(dateValue).slice(5, 7),
    day: String(dateValue).slice(8, 10),
  };
}

function MonthDayFilter({ label, value, onChange, idPrefix }) {
  const month =
    MONTHS.find((item) => item.value === value.month) ?? MONTHS[0];

  const days = Array.from({ length: month.days }, (_, index) =>
    String(index + 1).padStart(2, "0"),
  );

  return (
    <fieldset className="min-w-0 flex-1">
      <legend className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
        {label}
      </legend>

      <div className="grid grid-cols-2 gap-2">
        <label className="min-w-0">
          <span className="sr-only">{label} month</span>
          <select
            id={`${idPrefix}-month`}
            className={inputClass}
            value={value.month}
            onChange={(event) => {
              const nextMonth = MONTHS.find(
                (item) => item.value === event.target.value,
              );

              const nextDay = String(
                Math.min(Number(value.day), nextMonth.days),
              ).padStart(2, "0");

              onChange({
                month: nextMonth.value,
                day: nextDay,
              });
            }}
          >
            {MONTHS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="min-w-0">
          <span className="sr-only">{label} day</span>
          <select
            id={`${idPrefix}-day`}
            className={inputClass}
            value={value.day}
            onChange={(event) =>
              onChange({ ...value, day: event.target.value })
            }
          >
            {days.map((day) => (
              <option key={day} value={day}>
                {Number(day)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </fieldset>
  );
}

function SpecialDaysTable({ type, rows }) {
  const isBirthday = type === "birthday";

  const headers = [
    "Membership No.",
    isBirthday ? "Name" : "Couple",
    isBirthday ? "Birthday" : "Wedding Date",
    "Phone",
    "Membership",
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
        <div className="rounded-xl bg-[var(--surface-subtle)] p-2 text-[var(--text-secondary)]">
          {isBirthday ? <Cake size={19} /> : <Heart size={19} />}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-[var(--text-primary)]">
            {isBirthday ? "Birthdays" : "Wedding Anniversaries"}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {rows.length} {isBirthday ? "people" : "couples"}
          </p>
        </div>

        <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
          {rows.length}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)]">
            <tr>
              {headers.map((header) => (
                <th key={header} className="px-4 py-3 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--border-soft)]">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={headers.length}
                  className="px-4 py-10 text-center text-sm text-[var(--text-muted)]"
                >
                  No {isBirthday ? "birthdays" : "wedding anniversaries"} in
                  this date range.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id || row.person_id || row.name}
                  className="transition hover:bg-[var(--surface-subtle)]"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-[var(--text-primary)]">
                    {row.membership_number || "—"}
                  </td>

                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                    {isBirthday ? row.name : row.couple_name}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">
                    {formatMonthDay(
                      dateToMonthDay(
                        isBirthday
                          ? row.date_of_birth
                          : row.date_of_marriage,
                      ),
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">
                    {row.phone_number || "—"}
                  </td>

                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {row.membership_name || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function SpecialDaysTab() {
  const [searchParams] = useSearchParams();

  const [initialRange] = useState(() =>
    getRequestedRange(searchParams),
  );

  const [activeWeek, setActiveWeek] = useState(() => {
    const isCurrentWeek =
      formatRange(initialRange.from, initialRange.to) ===
      formatRange(getWeekMonthDays(0).from, getWeekMonthDays(0).to);

    return isCurrentWeek ? "this" : "";
  });

  const [fromDate, setFromDate] = useState(initialRange.from);
  const [toDate, setToDate] = useState(initialRange.to);

  const [data, setData] = useState({
    birthdays: [],
    anniversaries: [],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [appliedRange, setAppliedRange] = useState(null);

  const fetchDays = useCallback(async (from, to) => {
    setError("");
    setLoading(true);
    setLoaded(false);

    try {
      const result = await getSpecialDays({
        startDate: monthDayToServiceDate(from),
        endDate: monthDayToServiceDate(to),
      });

      setData({
        birthdays: result.birthdays ?? [],
        anniversaries: result.anniversaries ?? [],
      });

      setAppliedRange({ from, to });
      setLoaded(true);
    } catch (err) {
      setError(err.message || "Unable to load special days.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDays(initialRange.from, initialRange.to);
  }, [fetchDays, initialRange]);

  function chooseWeek(option) {
    const range = getWeekMonthDays(option.offset);

    setActiveWeek(option.id);
    setFromDate(range.from);
    setToDate(range.to);
    fetchDays(range.from, range.to);
  }

  function changeFrom(value) {
    setFromDate(value);
    setActiveWeek("");
  }

  function changeTo(value) {
    setToDate(value);
    setActiveWeek("");
  }

  function applyCustomRange(event) {
    event.preventDefault();
    fetchDays(fromDate, toDate);
  }

  function exportPdf() {
    if (!loaded || !appliedRange) return;

    exportSpecialDaysToPdf({
      startDate: monthDayToServiceDate(appliedRange.from),
      endDate: monthDayToServiceDate(appliedRange.to),
      ...data,
    });
  }

  function exportExcel() {
    if (!loaded || !appliedRange) return;

    exportSpecialDaysToExcel({
      startDate: monthDayToServiceDate(appliedRange.from),
      endDate: monthDayToServiceDate(appliedRange.to),
      ...data,
    });
  }

  const rangeLabel = appliedRange
    ? formatRange(appliedRange.from, appliedRange.to)
    : formatRange(fromDate, toDate);

  const total = data.birthdays.length + data.anniversaries.length;

  return (
    <div className="space-y-6">
      {/* Promise verse */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-[var(--accent)] opacity-[0.07] blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--accent)]">
            <CalendarDays size={22} />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              A word of encouragement
            </p>

            <h2 className="mt-2 text-base font-bold text-[var(--text-primary)]">
              Promise Verse for Greetings
            </h2>

            <p className="mt-2 max-w-3xl text-sm leading-7 text-[var(--text-secondary)]">
              “For I know the plans I have for you,” declares the Lord,
              “plans to prosper you and not to harm you, plans to give you
              hope and a future.” — Jeremiah 29:11
            </p>
          </div>
        </div>
      </section>

      {/* Date selection */}
      <section className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="font-bold text-[var(--text-primary)]">
            Select a date range
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Browse a week or choose a custom month-and-day range.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {WEEK_OPTIONS.map((option) => {
            const active = activeWeek === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => chooseWeek(option)}
                aria-pressed={active}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--background)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="border-t border-[var(--border)] pt-5">
          <form onSubmit={applyCustomRange} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <MonthDayFilter
                label="From date"
                idPrefix="special-days-from"
                value={fromDate}
                onChange={changeFrom}
              />

              <MonthDayFilter
                label="To date"
                idPrefix="special-days-to"
                value={toDate}
                onChange={changeTo}
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-[var(--text-muted)]">
                Select the month and day only. The year is not used for
                matching.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-5 text-sm font-semibold text-[var(--background)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Search size={16} />
                )}
                {loading ? "Fetching..." : "Apply date range"}
              </button>
            </div>
          </form>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/5 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {/* Results heading and exports */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Special Days
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {rangeLabel} · {total} occasions
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportPdf}
            disabled={!loaded || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText size={16} />
            Download PDF
          </button>

          <button
            type="button"
            onClick={exportExcel}
            disabled={!loaded || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet size={16} />
            Download Excel
          </button>
        </div>
      </section>

      {loading ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-14 text-center">
          <LoaderCircle
            size={25}
            className="mx-auto animate-spin text-[var(--text-secondary)]"
          />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            Loading birthdays and wedding anniversaries...
          </p>
        </div>
      ) : loaded ? (
        <>
          <SpecialDaysTable type="birthday" rows={data.birthdays} />

          <SpecialDaysTable
            type="anniversary"
            rows={data.anniversaries}
          />
        </>
      ) : null}
    </div>
  );
}
