
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
  Search,
  CalendarClock,
  ArrowUpRight,
} from 'lucide-react'

import {
  createChurchEvent,
  deleteChurchEvent,
  getChurchEvents,
  updateChurchEvent,
} from '../../services/events/eventService'

const TABS = [
  {
    label: 'Church Calendar',
    path: '/events/church-calendar',
    type: null,
  },
  {
    label: 'Christmas Carols',
    path: '/events/christmas-carols',
    type: 'carol',
  },
  {
    label: 'Special Events',
    path: '/events/special-events',
    type: 'special',
  },
]

const EVENT_TYPES = [
  { value: 'church', label: 'Church Event' },
  { value: 'carol', label: 'Christmas Carol' },
  { value: 'special', label: 'Special Event' },
]

const EMPTY_FORM = {
  title: '',
  event_type: 'special',
  event_date: '',
  start_time: '09:00',
  end_time: '',
  location: '',
  description: '',
}

const SURFACE =
  'rounded-2xl border border-[var(--border)] bg-[var(--surface)]'

const INPUT =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10'

const PRIMARY_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--background)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40'

const SECONDARY_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40'

function pad(value) {
  return String(value).padStart(2, '0')
}

function dateKey(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`
}

function todayKey() {
  const now = new Date()

  return dateKey(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  )
}

function formatDate(value) {
  if (!value) return 'Date not set'

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00`))
}

function formatLongDate(value) {
  if (!value) return 'Date not set'

  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00`))
}

function formatMonth(value) {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(value)
}

function formatTime(value) {
  if (!value) return 'Time not set'

  const [hours, minutes] = value.slice(0, 5).split(':').map(Number)
  const date = new Date(2000, 0, 1, hours, minutes)

  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function getEventStatus(event) {
  const now = new Date()
  const start = new Date(
    `${event.event_date}T${event.start_time || '00:00'}`,
  )

  const end = event.end_time
    ? new Date(`${event.event_date}T${event.end_time}`)
    : start

  if (now < start) return 'Upcoming'
  if (event.end_time && now < end) return 'Ongoing'

  return 'Completed'
}

function getTypeLabel(type) {
  return (
    EVENT_TYPES.find((item) => item.value === type)?.label ||
    'Church Event'
  )
}

function sortEvents(events) {
  return [...events].sort((a, b) => {
    const dateOrder = a.event_date.localeCompare(b.event_date)

    if (dateOrder !== 0) return dateOrder

    return (a.start_time || '').localeCompare(b.start_time || '')
  })
}

function getTypeStyles(type) {
  switch (type) {
    case 'carol':
      return {
        background: 'rgba(104, 126, 232, 0.12)',
        color: 'var(--accent)',
        border: 'rgba(104, 126, 232, 0.2)',
      }

    case 'special':
      return {
        background: 'rgba(67, 139, 100, 0.11)',
        color: 'var(--success, #438b64)',
        border: 'rgba(67, 139, 100, 0.2)',
      }

    default:
      return {
        background: 'var(--surface-subtle)',
        color: 'var(--text-secondary)',
        border: 'var(--border)',
      }
  }
}

function getStatusStyles(status) {
  if (status === 'Completed') {
    return {
      background: 'var(--surface-subtle)',
      color: 'var(--text-muted)',
    }
  }

  if (status === 'Ongoing') {
    return {
      background: 'rgba(67, 139, 100, 0.11)',
      color: 'var(--success, #438b64)',
    }
  }

  return {
    background: 'rgba(104, 126, 232, 0.11)',
    color: 'var(--accent)',
  }
}

function TypeBadge({ type }) {
  const styles = getTypeStyles(type)

  return (
    <span
      className="inline-flex w-fit items-center rounded-lg border px-2.5 py-1 text-[10px] font-semibold"
      style={{
        background: styles.background,
        color: styles.color,
        borderColor: styles.border,
      }}
    >
      {getTypeLabel(type)}
    </span>
  )
}

function StatusBadge({ status }) {
  const styles = getStatusStyles(status)

  return (
    <span
      className="inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[10px] font-semibold"
      style={{
        background: styles.background,
        color: styles.color,
      }}
    >
      {status}
    </span>
  )
}

function IconButton({ children, label, onClick, disabled, danger = false }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 transition disabled:opacity-40 ${
        danger
          ? 'text-rose-500 hover:bg-rose-500/10'
          : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
      }`}
    >
      {children}
    </button>
  )
}

function FormField({ label, htmlFor, children, hint }) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
      >
        {label}
      </label>

      {children}

      {hint && (
        <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
          {hint}
        </p>
      )}
    </div>
  )
}

function ModalShell({
  title,
  eyebrow,
  description,
  onClose,
  children,
  maxWidth = 'max-w-lg',
  closeDisabled = false,
}) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/45 p-3 backdrop-blur-[3px] sm:p-5"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !closeDisabled
        ) {
          onClose()
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`my-auto w-full ${maxWidth} overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl outline-none`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--border-soft)] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {eyebrow && (
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--text-muted)]">
                {eyebrow}
              </p>
            )}

            <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h2>

            {description && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {description}
              </p>
            )}
          </div>

          <IconButton
            label="Close"
            onClick={onClose}
            disabled={closeDisabled}
          >
            <X size={18} />
          </IconButton>
        </header>

        <div className="max-h-[calc(100dvh-150px)] overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>
      </section>
    </div>
  )
}

function InlineError({ children }) {
  if (!children) return null

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-3 text-xs leading-relaxed text-rose-600 dark:text-rose-300"
    >
      {children}
    </div>
  )
}

function EventModal({
  event,
  defaultType,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(() => {
    if (event) {
      return {
        title: event.title || '',
        event_type: event.event_type || defaultType,
        event_date: event.event_date || todayKey(),
        start_time: event.start_time?.slice(0, 5) || '09:00',
        end_time: event.end_time?.slice(0, 5) || '',
        location: event.location || '',
        description: event.description || '',
      }
    }

    return {
      ...EMPTY_FORM,
      event_type: defaultType,
      event_date: todayKey(),
    }
  })

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function handleChange(e) {
    const { name, value } = e.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.title.trim()) {
      setError('Enter an event name.')
      return
    }

    if (!form.event_date || !form.start_time) {
      setError('Select the event date and start time.')
      return
    }

    if (
      form.end_time &&
      form.end_time <= form.start_time
    ) {
      setError('End time must be later than start time.')
      return
    }

    setSaving(true)

    try {
      const payload = {
        ...form,
        title: form.title.trim(),
      }

      const saved = event
        ? await updateChurchEvent(event.id, payload)
        : await createChurchEvent(payload)

      onSaved(saved)
    } catch (err) {
      setError(err.message || 'Unable to save the event.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell
      title={event ? 'Modify event' : 'Create event'}
      eyebrow="Event management"
      description="Event details are shared with the Church Calendar."
      onClose={onClose}
      closeDisabled={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Event name *" htmlFor="event-title">
          <input
            id="event-title"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            maxLength={150}
            placeholder="e.g. Church Anniversary"
            className={INPUT}
          />
        </FormField>

        <FormField label="Event category *" htmlFor="event-type">
          <select
            id="event-type"
            name="event_type"
            value={form.event_type}
            onChange={handleChange}
            required
            className={INPUT}
          >
            {EVENT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Event date *" htmlFor="event-date">
          <input
            id="event-date"
            type="date"
            name="event_date"
            value={form.event_date}
            onChange={handleChange}
            required
            className={INPUT}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Start time *" htmlFor="event-start-time">
            <input
              id="event-start-time"
              type="time"
              name="start_time"
              value={form.start_time}
              onChange={handleChange}
              required
              className={INPUT}
            />
          </FormField>

          <FormField label="End time" htmlFor="event-end-time">
            <input
              id="event-end-time"
              type="time"
              name="end_time"
              value={form.end_time}
              min={form.start_time}
              onChange={handleChange}
              className={INPUT}
            />
          </FormField>
        </div>

        <FormField label="Location" htmlFor="event-location">
          <input
            id="event-location"
            name="location"
            value={form.location}
            onChange={handleChange}
            maxLength={200}
            placeholder="e.g. Main Church Hall"
            className={INPUT}
          />
        </FormField>

        <FormField label="Description" htmlFor="event-description">
          <textarea
            id="event-description"
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            maxLength={5000}
            placeholder="Additional event details..."
            className={`${INPUT} resize-y`}
          />
        </FormField>

        <InlineError>{error}</InlineError>

        <div className="flex flex-col-reverse gap-2 border-t border-[var(--border-soft)] pt-4 sm:flex-row sm:justify-end">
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
              ? 'Saving...'
              : event
                ? 'Save changes'
                : 'Create event'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

function EventDetailsModal({
  event,
  onClose,
  onEdit,
  onDelete,
  canManage,
}) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    if (!canManage || !onDelete) return

    if (
      !window.confirm(
        `Delete "${event.title}"? This cannot be undone.`,
      )
    ) {
      return
    }

    setDeleting(true)
    setError('')

    try {
      await onDelete(event)
    } catch (err) {
      setError(err.message || 'Unable to delete this event.')
      setDeleting(false)
    }
  }

  return (
    <ModalShell
      title="Event details"
      eyebrow="Event information"
      onClose={onClose}
      closeDisabled={deleting}
    >
      <div className="space-y-5">
        <div>
          <TypeBadge type={event.event_type} />

          <h3 className="mt-3 text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {event.title}
          </h3>

          <div className="mt-3">
            <StatusBadge status={getEventStatus(event)} />
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--text-secondary)]">
              <CalendarDays size={17} />
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                Date
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                {formatLongDate(event.event_date)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--text-secondary)]">
              <Clock3 size={17} />
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                Time
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                {formatTime(event.start_time)}
                {event.end_time
                  ? ` – ${formatTime(event.end_time)}`
                  : ''}
              </p>
            </div>
          </div>

          {event.location && (
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--text-secondary)]">
                <MapPin size={17} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Location
                </p>
                <p className="mt-1 break-words text-sm font-semibold text-[var(--text-primary)]">
                  {event.location}
                </p>
              </div>
            </div>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
            Description
          </p>

          <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--text-secondary)]">
            {event.description || 'No description provided.'}
          </p>
        </div>

        <InlineError>{error}</InlineError>

        <div className="flex flex-col-reverse gap-2 border-t border-[var(--border-soft)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          {canManage ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-40"
            >
              <Trash2 size={15} />
              {deleting ? 'Deleting...' : 'Delete event'}
            </button>
          ) : (
            <span className="text-xs text-[var(--text-muted)]">
              Read-only view
            </span>
          )}

          <div className="flex gap-2">
            {canManage && (
              <button
                type="button"
                onClick={() => onEdit(event)}
                disabled={deleting}
                className={PRIMARY_BUTTON}
              >
                <Pencil size={14} />
                Modify
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className={SECONDARY_BUTTON}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  )
}

function CalendarEvent({ event, onClick }) {
  const styles = getTypeStyles(event.event_type)

  return (
    <button
      type="button"
      onClick={() => onClick(event)}
      title={`${formatTime(event.start_time)} — ${event.title}`}
      className="block w-full truncate rounded-md border px-1.5 py-1 text-left text-[10px] font-medium leading-4 transition hover:brightness-95 sm:text-[11px]"
      style={{
        background: styles.background,
        color: styles.color,
        borderColor: styles.border,
      }}
    >
      <span className="mr-1 opacity-70">
        {formatTime(event.start_time)}
      </span>
      {event.title}
    </button>
  )
}

function ChurchCalendar({ events, loading, month, setMonth, onSelect }) {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstDay = new Date(year, monthIndex, 1).getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()

  const cells = []

  for (let i = 0; i < firstDay; i += 1) {
    cells.push({ key: `empty-${i}`, day: null })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      key: dateKey(year, monthIndex, day),
      day,
      date: dateKey(year, monthIndex, day),
    })
  }

  while (cells.length % 7 !== 0) {
    cells.push({ key: `end-${cells.length}`, day: null })
  }

  const eventsByDate = {}

  for (const event of events) {
    if (!eventsByDate[event.event_date]) {
      eventsByDate[event.event_date] = []
    }

    eventsByDate[event.event_date].push(event)
  }

  const today = todayKey()

  return (
    <section className={`${SURFACE} overflow-hidden`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] px-4 py-4 sm:px-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Calendar view
          </p>

          <h2 className="mt-1 text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {formatMonth(month)}
          </h2>

          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            All church events, ordered by date and time
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const now = new Date()
              setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
            }}
            className={SECONDARY_BUTTON}
          >
            Today
          </button>

          <button
            type="button"
            onClick={() =>
              setMonth((current) =>
                new Date(
                  current.getFullYear(),
                  current.getMonth() - 1,
                  1,
                ),
              )
            }
            aria-label="Previous month"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)]"
          >
            <ChevronLeft size={17} />
          </button>

          <button
            type="button"
            onClick={() =>
              setMonth((current) =>
                new Date(
                  current.getFullYear(),
                  current.getMonth() + 1,
                  1,
                ),
              )
            }
            aria-label="Next month"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)]"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
          <RefreshCw size={16} className="animate-spin" />
          Loading calendar...
        </div>
      ) : (
        <div className="p-2 sm:p-4">
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
              (day) => (
                <div
                  key={day}
                  className="py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)] sm:text-xs"
                >
                  {day}
                </div>
              ),
            )}

            {cells.map((cell) => {
              const dayEvents = cell.date
                ? eventsByDate[cell.date] || []
                : []

              const isToday = cell.date === today

              return (
                <div
                  key={cell.key}
                  className={`min-h-[82px] min-w-0 rounded-lg border p-1 transition sm:min-h-[122px] sm:rounded-xl sm:p-2 ${
                    cell.day === null
                      ? 'border-transparent bg-[var(--surface-subtle)]/40'
                      : 'border-[var(--border-soft)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)]/50'
                  }`}
                >
                  {cell.day !== null && (
                    <>
                      <div className="mb-1 flex items-center justify-between sm:mb-2">
                        <span
                          className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[10px] font-semibold sm:text-xs ${
                            isToday
                              ? 'bg-[var(--text-primary)] text-[var(--background)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {cell.day}
                        </span>

                        {dayEvents.length > 0 && (
                          <span className="text-[9px] tabular-nums text-[var(--text-muted)]">
                            {dayEvents.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        {dayEvents.map((event) => (
                          <CalendarEvent
                            key={event.id}
                            event={event}
                            onClick={onSelect}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <footer className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--border-soft)] px-4 py-3 text-[11px] text-[var(--text-secondary)] sm:px-6">
        {EVENT_TYPES.map((type) => {
          const styles = getTypeStyles(type.value)

          return (
            <span
              key={type.value}
              className="inline-flex items-center gap-2"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm border"
                style={{
                  background: styles.background,
                  borderColor: styles.border,
                }}
              />
              {type.label}
            </span>
          )
        })}
      </footer>
    </section>
  )
}

function SpecialEventsTable({ events, onSelect, canManage }) {
  if (!events.length) {
    return (
      <div className={`${SURFACE} px-5 py-16 text-center`}>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-muted)]">
          <CalendarDays size={22} />
        </div>

        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          No special events yet
        </h3>

        <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
          {canManage
            ? 'Create a special event to add it to the list and calendar.'
            : 'There are no special events to display.'}
        </p>
      </div>
    )
  }

  return (
    <div className={`${SURFACE} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] px-4 py-4 sm:px-5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Special events
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {events.length} scheduled {events.length === 1 ? 'event' : 'events'}
          </p>
        </div>

        <span className="rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--text-secondary)]">
          Special events
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="bg-[var(--surface-subtle)] text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">
              <th className="px-5 py-3.5">Event</th>
              <th className="px-5 py-3.5">Status</th>
              {canManage && (
                <th className="px-5 py-3.5 text-right">Actions</th>
              )}
            </tr>
          </thead>

          <tbody>
            {events.map((event) => {
              const status = getEventStatus(event)

              return (
                <tr
                  key={event.id}
                  className="border-t border-[var(--border-soft)] transition hover:bg-[var(--surface-subtle)]/50"
                >
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onSelect(event)}
                      className="text-left text-sm font-semibold text-[var(--text-primary)] transition hover:underline"
                    >
                      {event.title}
                    </button>

                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {formatDate(event.event_date)}
                      {' · '}
                      {formatTime(event.start_time)}
                      {event.end_time
                        ? ` – ${formatTime(event.end_time)}`
                        : ''}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={status} />
                  </td>

                  {canManage && (
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <IconButton
                          label="Modify event"
                          onClick={() => onSelect(event, true)}
                        >
                          <Pencil size={15} />
                        </IconButton>

                        <IconButton
                          label="Delete event"
                          danger
                          onClick={() => onSelect(event, 'delete')}
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </div>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EventList({ events, loading, canManage, onSelect }) {
  if (loading) {
    return (
      <div className={`${SURFACE} flex min-h-64 items-center justify-center gap-2 text-sm text-[var(--text-secondary)]`}>
        <RefreshCw size={16} className="animate-spin" />
        Loading Christmas carols...
      </div>
    )
  }

  if (!events.length) {
    return (
      <div className={`${SURFACE} px-5 py-16 text-center`}>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-muted)]">
          <CalendarDays size={22} />
        </div>

        <p className="text-sm font-semibold text-[var(--text-primary)]">
          No Christmas carol events yet
        </p>

        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
          {canManage
            ? 'Create a carol event to add it to the calendar.'
            : 'There are no Christmas carol events to display.'}
        </p>
      </div>
    )
  }

  return (
    <div className={`${SURFACE} overflow-hidden`}>
      <header className="border-b border-[var(--border-soft)] px-4 py-4 sm:px-5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Christmas carol events
        </h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {events.length} scheduled {events.length === 1 ? 'event' : 'events'}
        </p>
      </header>

      <div className="divide-y divide-[var(--border-soft)]">
        {events.map((event) => (
          <div
            key={event.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 transition hover:bg-[var(--surface-subtle)]/50 sm:px-5"
          >
            <button
              type="button"
              onClick={() => onSelect(event)}
              className="group flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                <CalendarDays size={17} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:underline">
                  {event.title}
                </p>

                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {formatDate(event.event_date)}
                  {' · '}
                  {formatTime(event.start_time)}
                </p>
              </div>

              <ArrowUpRight
                size={15}
                className="ml-auto hidden shrink-0 text-[var(--text-muted)] sm:block"
              />
            </button>

            <div className="flex items-center gap-2">
              <StatusBadge status={getEventStatus(event)} />

              {canManage && (
                <>
                  <IconButton
                    label={`Modify ${event.title}`}
                    onClick={() => onSelect(event, true)}
                  >
                    <Pencil size={15} />
                  </IconButton>

                  <IconButton
                    label={`Delete ${event.title}`}
                    danger
                    onClick={() => onSelect(event, 'delete')}
                  >
                    <Trash2 size={15} />
                  </IconButton>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function EventsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { permissions } = useAuth()

  const canManageEvents = permissions.canWrite('events')

  const activeTab =
    TABS.find((tab) => tab.path === location.pathname) || TABS[0]

  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [modalEvent, setModalEvent] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [detailsEvent, setDetailsEvent] = useState(null)
  const [formType, setFormType] = useState('special')

  const loadEvents = useCallback(async (refresh = false) => {
    setError('')

    if (refresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    try {
      const data = await getChurchEvents()
      setEvents(sortEvents(data || []))
    } catch (err) {
      setError(err.message || 'Unable to load events.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  const visibleEvents = useMemo(
    () =>
      events.filter(
        (event) =>
          !activeTab.type || event.event_type === activeTab.type,
      ),
    [events, activeTab.type],
  )

  function openCreateForm() {
    if (!canManageEvents) return

    setDetailsEvent(null)
    setModalEvent(null)
    setFormType(activeTab.type || 'church')
    setShowForm(true)
  }

  function openModifyForm(event) {
    if (!canManageEvents) return

    setDetailsEvent(null)
    setModalEvent(event)
    setFormType(event.event_type)
    setShowForm(true)
  }

  function handleSaved(savedEvent) {
    if (!canManageEvents) return

    setEvents((current) => {
      const exists = current.some((event) => event.id === savedEvent.id)

      return sortEvents(
        exists
          ? current.map((event) =>
              event.id === savedEvent.id ? savedEvent : event,
            )
          : [...current, savedEvent],
      )
    })

    setShowForm(false)
    setModalEvent(null)
    setDetailsEvent(null)

    const [year, monthNumber] = savedEvent.event_date
      .split('-')
      .map(Number)

    setMonth(new Date(year, monthNumber - 1, 1))
  }

  async function handleDelete(event) {
    if (!canManageEvents) {
      throw new Error('You do not have permission to delete events.')
    }

    await deleteChurchEvent(event.id)

    setEvents((current) =>
      current.filter((item) => item.id !== event.id),
    )

    setDetailsEvent(null)
  }

  function handleSelect(event, action = false) {
    if (action === 'delete') {
      if (!canManageEvents) return
      setDetailsEvent(event)
      return
    }

    if (action === true) {
      if (!canManageEvents) return
      openModifyForm(event)
      return
    }

    setDetailsEvent(event)
  }

  return (
    <div className="min-w-0 text-[var(--text-primary)]">
      {/* Page heading */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
            Church administration
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Events
          </h1>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {canManageEvents
              ? 'Manage church events and their schedules.'
              : 'View church events and their schedules.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadEvents(true)}
            disabled={refreshing || loading}
            className={SECONDARY_BUTTON}
          >
            <RefreshCw
              size={15}
              className={refreshing ? 'animate-spin' : ''}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {canManageEvents && (
            <button
              type="button"
              onClick={openCreateForm}
              className={PRIMARY_BUTTON}
            >
              <Plus size={16} />
              Create event
            </button>
          )}
        </div>
      </div>

      {!canManageEvents && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          <CalendarClock size={15} />
          You have read-only access to the Events workspace.
        </div>
      )}

      {/* Workspace navigation */}
      <div className="mb-6 border-b border-[var(--border)]">
        <nav
          aria-label="Event workspaces"
          className="flex gap-1 overflow-x-auto overflow-y-hidden"
        >
          {TABS.map((tab) => {
            const selected = tab.path === activeTab.path

            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => navigate(tab.path)}
                aria-current={selected ? 'page' : undefined}
                className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition ${
                  selected
                    ? 'border-[var(--text-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300"
        >
          <span>{error}</span>

          <button
            type="button"
            onClick={() => loadEvents(true)}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Active workspace */}
      {activeTab.path === '/events/church-calendar' ? (
        <ChurchCalendar
          events={events}
          loading={loading}
          month={month}
          setMonth={setMonth}
          onSelect={handleSelect}
        />
      ) : activeTab.path === '/events/special-events' ? (
        loading ? (
          <div className={`${SURFACE} flex min-h-64 items-center justify-center gap-2 text-sm text-[var(--text-secondary)]`}>
            <RefreshCw size={16} className="animate-spin" />
            Loading special events...
          </div>
        ) : (
          <SpecialEventsTable
            events={visibleEvents}
            onSelect={handleSelect}
            canManage={canManageEvents}
          />
        )
      ) : (
        <EventList
          events={visibleEvents}
          loading={loading}
          canManage={canManageEvents}
          onSelect={handleSelect}
        />
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span>
          {activeTab.label}
          {' · '}
          {visibleEvents.length} events
        </span>

        <span>All dates and times are shown in your local timezone.</span>
      </div>

      {showForm && canManageEvents && (
        <EventModal
          key={modalEvent?.id || `new-${formType}`}
          event={modalEvent}
          defaultType={formType}
          onClose={() => {
            setShowForm(false)
            setModalEvent(null)
          }}
          onSaved={handleSaved}
        />
      )}

      {detailsEvent && (
        <EventDetailsModal
          event={detailsEvent}
          canManage={canManageEvents}
          onClose={() => setDetailsEvent(null)}
          onEdit={openModifyForm}
          onDelete={handleDelete}
        />
      )}
    </div>
  )
}
