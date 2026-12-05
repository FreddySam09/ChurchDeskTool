
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Clock3,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
  Users,
} from "lucide-react";

import { useAuth } from "../auth/AuthContext";

import {
  createCarolDay,
  deleteCarolDay,
  getCarolDays,
  updateCarolDay,
} from "../../services/events/carolService";

const EMPTY_FORM = {
  name: "",
  visit_date: "",
  start_time: "18:00",
  end_time: "21:00",
  notes: "",
  status: "Scheduled",
};

const TABS = [
  { label: "Church Calendar", path: "/events/church-calendar" },
  { label: "Christmas Carols", path: "/events/christmas-carols" },
  { label: "Special Events", path: "/events/special-events" },
];

const INPUT =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10";

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--background)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40";

const SECONDARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40";

const SURFACE =
  "rounded-2xl border border-[var(--border)] bg-[var(--surface)]";

function formatDate(value) {
  if (!value) return "Date not set";

  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

function formatTime(value) {
  if (!value) return "";

  const [hours, minutes] = value.split(":").map(Number);

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2000, 0, 1, hours, minutes));
}

function statusStyles(status) {
  if (status === "Completed") {
    return {
      background: "rgba(67, 139, 100, 0.11)",
      color: "var(--success, #438b64)",
      border: "rgba(67, 139, 100, 0.2)",
    };
  }

  if (status === "Cancelled") {
    return {
      background: "rgba(220, 75, 75, 0.10)",
      color: "var(--danger, #dc4b4b)",
      border: "rgba(220, 75, 75, 0.2)",
    };
  }

  return {
    background: "rgba(104, 126, 232, 0.11)",
    color: "var(--accent)",
    border: "rgba(104, 126, 232, 0.2)",
  };
}

function StatusBadge({ status }) {
  const styles = statusStyles(status);

  return (
    <span
      className="inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold"
      style={{
        background: styles.background,
        color: styles.color,
        borderColor: styles.border,
      }}
    >
      {status || "Scheduled"}
    </span>
  );
}

function Field({ label, children }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="block text-xs font-semibold text-[var(--text-secondary)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function ModalShell({ title, description, onClose, saving, children }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/45 p-3 backdrop-blur-[3px] sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="carol-day-modal-title"
        className="my-auto max-h-[calc(100dvh-24px)] w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:max-h-[calc(100dvh-40px)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--border-soft)] px-5 py-4 sm:px-6">
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--text-muted)]">
              Christmas Carols
            </p>

            <h2
              id="carol-day-modal-title"
              className="text-lg font-semibold tracking-tight text-[var(--text-primary)]"
            >
              {title}
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </header>

        <div className="max-h-[calc(100dvh-130px)] overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>
      </section>
    </div>
  );
}

function CarolDayModal({ initialValue, onClose, onSave, saving }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(initialValue ?? {}),
    start_time:
      initialValue?.start_time?.slice(0, 5) || EMPTY_FORM.start_time,
    end_time:
      initialValue?.end_time?.slice(0, 5) || EMPTY_FORM.end_time,
  }));

  const [error, setError] = useState("");

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    try {
      await onSave(form);
    } catch (saveError) {
      setError(saveError.message || "Unable to save this Carol Day.");
    }
  }

  return (
    <ModalShell
      title={initialValue ? "Edit Carol Day" : "Create Carol Day"}
      description="Set the date and timing for a family visit round."
      onClose={onClose}
      saving={saving}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Carol Day name">
          <input
            className={INPUT}
            value={form.name}
            onChange={(event) => change("name", event.target.value)}
            placeholder="e.g. West Street — Day 1"
            maxLength={120}
            required
            autoFocus
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Visit date">
            <input
              type="date"
              className={INPUT}
              value={form.visit_date}
              onChange={(event) =>
                change("visit_date", event.target.value)
              }
              required
            />
          </Field>

          <Field label="Status">
            <select
              className={INPUT}
              value={form.status}
              onChange={(event) => change("status", event.target.value)}
            >
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </Field>

          <Field label="Start time">
            <input
              type="time"
              className={INPUT}
              value={form.start_time}
              onChange={(event) =>
                change("start_time", event.target.value)
              }
              required
            />
          </Field>

          <Field label="End time (optional)">
            <input
              type="time"
              className={INPUT}
              value={form.end_time}
              onChange={(event) =>
                change("end_time", event.target.value)
              }
            />
          </Field>
        </div>

        <Field label="Notes (optional)">
          <textarea
            className={`${INPUT} min-h-24 resize-y`}
            value={form.notes || ""}
            onChange={(event) => change("notes", event.target.value)}
            placeholder="Meeting point, route details or instructions"
            maxLength={2000}
            rows={3}
          />
        </Field>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-600 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        <footer className="flex flex-col-reverse gap-2 border-t border-[var(--border-soft)] pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className={SECONDARY_BUTTON}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className={PRIMARY_BUTTON}
          >
            {saving ? (
              <RefreshCw size={15} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}

            {saving
              ? "Saving..."
              : initialValue
                ? "Save changes"
                : "Create Carol Day"}
          </button>
        </footer>
      </form>
    </ModalShell>
  );
}

function StatCard({ label, value, description, icon: Icon, subtle }) {
  return (
    <div className={`${SURFACE} min-w-0 p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-[var(--text-primary)]">
            {value}
          </p>

          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {description}
          </p>
        </div>

        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: subtle,
            color: "var(--text-secondary)",
          }}
        >
          <Icon size={17} />
        </div>
      </div>
    </div>
  );
}

function EmptyState({ hasDays, canManage, onCreate }) {
  return (
    <div className="px-6 py-16 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-muted)]">
        <CalendarDays size={22} />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
        {hasDays ? "No matching Carol Days" : "No Carol Days yet"}
      </h3>

      <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[var(--text-secondary)]">
        {hasDays
          ? "Try changing the search text or status filter."
          : "Create your first Carol Day to start organising family visits."}
      </p>

      {!hasDays && canManage && (
        <button
          type="button"
          onClick={onCreate}
          className={`${PRIMARY_BUTTON} mt-4`}
        >
          <Plus size={16} />
          Create Carol Day
        </button>
      )}
    </div>
  );
}

export default function ChristmasCarolsPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { permissions } = useAuth();
  const canManageEvents = permissions.canWrite("events");

  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDay, setEditingDay] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedYear, setSelectedYear] = useState(
    String(new Date().getFullYear()),
  );

  const activeTab =
    TABS.find((tab) => tab.path === location.pathname) || TABS[0];

  const loadDays = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const result = await getCarolDays();
      setDays(result || []);
    } catch (error) {
      setPageError(error.message || "Unable to load Carol Days.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDays();
  }, [loadDays]);

  const availableYears = useMemo(() => {
    return [
      ...new Set(
        days
          .map((day) => Number(String(day.visit_date || "").slice(0, 4)))
          .filter((year) => Number.isInteger(year) && year >= 1900),
      ),
    ].sort((a, b) => b - a);
  }, [days]);

  useEffect(() => {
    if (!availableYears.length) return;

    setSelectedYear((current) => {
      const year = Number(current);

      return availableYears.includes(year)
        ? current
        : String(availableYears[0]);
    });
  }, [availableYears]);

  const filteredDays = useMemo(() => {
    const query = search.trim().toLowerCase();

    return days
      .filter((day) => {
        const dayYear = String(day.visit_date || "").slice(0, 4);

        const matchesYear = !selectedYear || dayYear === selectedYear;

        const matchesSearch =
          !query ||
          day.name?.toLowerCase().includes(query) ||
          day.notes?.toLowerCase().includes(query);

        const matchesStatus =
          statusFilter === "All" || day.status === statusFilter;

        return matchesYear && matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateOrder = (b.visit_date || "").localeCompare(
          a.visit_date || "",
        );

        if (dateOrder !== 0) return dateOrder;

        return (a.start_time || "").localeCompare(b.start_time || "");
      });
  }, [days, search, statusFilter, selectedYear]);

  const stats = useMemo(
    () => ({
      total: days.length,
      scheduled: days.filter((day) => day.status === "Scheduled").length,
      completed: days.filter((day) => day.status === "Completed").length,
      cancelled: days.filter((day) => day.status === "Cancelled").length,
    }),
    [days],
  );

  function openCreate() {
    if (!canManageEvents) return;

    setEditingDay(null);
    setModalOpen(true);
  }

  function openEdit(day) {
    if (!canManageEvents) return;

    setEditingDay(day);
    setModalOpen(true);
  }

  async function saveDay(values) {
    if (!canManageEvents) {
      throw new Error("You do not have permission to manage Carol Days.");
    }

    setSaving(true);
    setPageError("");

    try {
      if (editingDay) {
        await updateCarolDay(editingDay.id, values);
      } else {
        await createCarolDay(values);
      }

      setModalOpen(false);
      setEditingDay(null);
      await loadDays();
    } finally {
      setSaving(false);
    }
  }

  async function removeDay(day) {
    if (!canManageEvents) return;

    const confirmed = window.confirm(
      `Delete "${day.name}"? This cannot be undone.`,
    );

    if (!confirmed) return;

    setPageError("");

    try {
      await deleteCarolDay(day.id);
      await loadDays();
    } catch (error) {
      setPageError(error.message || "Unable to delete this Carol Day.");
    }
  }

  return (
    <main className="min-w-0 space-y-6 text-[var(--text-primary)]">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            Events workspace
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Christmas Carols
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
            Organise visit rounds, manage family assignments and keep
            offering records in one place.
          </p>
        </div>

        {canManageEvents && (
          <button
            type="button"
            onClick={openCreate}
            className={`${PRIMARY_BUTTON} shrink-0`}
          >
            <Plus size={16} />
            Create Carol Day
          </button>
        )}
      </div>

      {/* Workspace navigation */}
      <div className="border-b border-[var(--border)]">
        <nav
          aria-label="Event workspaces"
          className="flex gap-1 overflow-x-auto overflow-y-hidden"
        >
          {TABS.map((tab) => {
            const selected = tab.path === activeTab.path;

            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => navigate(tab.path)}
                aria-current={selected ? "page" : undefined}
                className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition ${
                  selected
                    ? "border-[var(--text-primary)] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {!canManageEvents && (
        <div className={`${SURFACE} flex items-start gap-3 px-4 py-3.5`}>
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
            <Users size={17} />
          </div>

          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Read-only access
            </p>

            <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
              You can view Carol Days and their visit details. Only users
              with event management permission can create, edit or delete
              Carol Days.
            </p>
          </div>
        </div>
      )}

      {pageError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300"
        >
          <span className="min-w-0">{pageError}</span>

          <button
            type="button"
            onClick={() => setPageError("")}
            aria-label="Dismiss error"
            className="shrink-0 rounded-md p-1 transition hover:bg-rose-500/10"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Overview statistics */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Total Carol Days"
          value={stats.total}
          description="All visit rounds"
          icon={CalendarDays}
          subtle="var(--surface-subtle)"
        />

        <StatCard
          label="Scheduled"
          value={stats.scheduled}
          description="Upcoming visit rounds"
          icon={Clock3}
          subtle="rgba(104, 126, 232, 0.11)"
        />

        <StatCard
          label="Completed"
          value={stats.completed}
          description="Finished visit rounds"
          icon={Users}
          subtle="rgba(67, 139, 100, 0.11)"
        />

        <StatCard
          label="Cancelled"
          value={stats.cancelled}
          description="Cancelled visit rounds"
          icon={X}
          subtle="rgba(220, 75, 75, 0.10)"
        />
      </section>

      {/* Carol Day register */}
      <section className={`${SURFACE} overflow-hidden`}>
        <div className="flex flex-col gap-4 border-b border-[var(--border-soft)] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Carol Day register
            </h2>

            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {filteredDays.length} Carol Days
              {selectedYear ? ` in ${selectedYear}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
              aria-label="Filter Carol Days by year"
              className={`${INPUT} w-auto min-w-[100px]`}
            >
              {availableYears.map((year) => (
                <option key={year} value={String(year)}>
                  {year}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={loadDays}
              disabled={loading}
              className={SECONDARY_BUTTON}
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Search and filters */}
        <div className="grid grid-cols-1 gap-3 border-b border-[var(--border-soft)] p-3 sm:grid-cols-[minmax(0,1fr)_180px] sm:p-4">
          <input
            className={INPUT}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search Carol Days..."
            aria-label="Search Carol Days"
          />

          <select
            className={INPUT}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[var(--text-secondary)]">
            <RefreshCw size={17} className="animate-spin" />
            Loading Carol Days...
          </div>
        ) : filteredDays.length === 0 ? (
          <EmptyState
            hasDays={days.length > 0}
            canManage={canManageEvents}
            onCreate={openCreate}
          />
        ) : (
          <div className="grid grid-cols-1 items-start gap-3 bg-[var(--surface-subtle)]/50 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
            {filteredDays.map((day, index) => (
              <article
                key={day.id}
                className="flex min-w-0 flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)] sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                    <CalendarDays size={19} />
                  </div>

                  <StatusBadge status={day.status} />
                </div>

                <div className="mt-5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Carol Day {index + 1}
                  </p>

                  <h3 className="mt-2 break-words text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                    {day.name || "Untitled Carol Day"}
                  </h3>

                  <div className="mt-4 space-y-3 text-xs text-[var(--text-secondary)]">
                    <p className="flex items-center gap-2.5">
                      <CalendarDays
                        size={15}
                        className="shrink-0 text-[var(--text-muted)]"
                      />
                      <span>{formatDate(day.visit_date)}</span>
                    </p>

                    <p className="flex items-center gap-2.5">
                      <Clock3
                        size={15}
                        className="shrink-0 text-[var(--text-muted)]"
                      />
                      <span>
                        {formatTime(day.start_time)}
                        {day.end_time
                          ? ` – ${formatTime(day.end_time)}`
                          : ""}
                      </span>
                    </p>
                  </div>

                  {day.notes && (
                    <p className="mt-4 line-clamp-2 text-xs leading-5 text-[var(--text-secondary)]">
                      {day.notes}
                    </p>
                  )}
                </div>

                <div className="mt-auto pt-6">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/events/christmas-carols/${day.id}/visits`)
                    }
                    className={PRIMARY_BUTTON + " w-full"}
                  >
                    <Users size={16} />
                    Manage Visits
                  </button>

                  {canManageEvents && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(day)}
                        className={SECONDARY_BUTTON}
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => removeDay(day)}
                        aria-label={`Delete ${day.name}`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm font-medium text-rose-600 transition hover:border-rose-500/30 hover:bg-rose-500/10"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="flex items-start gap-2 text-xs leading-5 text-[var(--text-muted)]">
        <MapPin size={14} className="mt-0.5 shrink-0" />
        Family assignments, visit tracking and offerings are managed
        through the visit workspace. Deleting a day with assigned families
        is blocked to protect their records.
      </p>

      {modalOpen && canManageEvents && (
        <CarolDayModal
          initialValue={editingDay}
          saving={saving}
          onClose={() => {
            if (!saving) {
              setModalOpen(false);
              setEditingDay(null);
            }
          }}
          onSave={saveDay}
        />
      )}
    </main>
  );
}
