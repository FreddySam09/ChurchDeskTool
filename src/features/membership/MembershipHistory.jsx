
import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  History,
  Clock3,
  Activity,
  ArrowRight,
  ChevronDown,
  FileText,
} from "lucide-react";
import { getMembershipHistory } from "../../services/membershipService";

function formatDateTime(value) {
  if (!value) return "Time unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Time unavailable";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatEventType(value) {
  if (!value) return "Membership update";

  return String(value)
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function humanizeKey(value) {
  return String(value)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    return value.length
      ? value.map(formatValue).join(", ")
      : "None";
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${humanizeKey(key)}: ${formatValue(item)}`)
      .join(" · ");
  }

  const text = String(value);

  if (/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(text)) {
    const date = new Date(text);

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }

  return text;
}

function getEventDetails(event) {
  const details =
    event.details ??
    event.description ??
    event.notes ??
    event.reason ??
    null;

  if (!details) return [];

  if (typeof details === "string") {
    try {
      const parsed = JSON.parse(details);

      if (parsed && typeof parsed === "object") {
        return flattenDetails(parsed);
      }
    } catch {
      return [{ label: "Details", value: details }];
    }

    return [{ label: "Details", value: details }];
  }

  if (typeof details === "object") {
    return flattenDetails(details);
  }

  return [{ label: "Details", value: formatValue(details) }];
}

function flattenDetails(details, prefix = "") {
  if (!details || typeof details !== "object") return [];

  const entries = [];

  Object.entries(details).forEach(([key, value]) => {
    const normalizedKey = key.toLowerCase();

    // Avoid exposing internal technical metadata.
    if (
      [
        "id",
        "membership_id",
        "member_id",
        "actor_user_id",
        "created_by",
        "updated_by",
        "deleted_at",
      ].includes(normalizedKey)
    ) {
      return;
    }

    const label = prefix
      ? `${prefix} · ${humanizeKey(key)}`
      : humanizeKey(key);

    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      // Recognize common before/after change formats.
      const keys = Object.keys(value).map((item) => item.toLowerCase());

      if (
        keys.includes("old") ||
        keys.includes("new") ||
        keys.includes("before") ||
        keys.includes("after")
      ) {
        const previous = value.old ?? value.before;
        const next = value.new ?? value.after;

        entries.push({
          label,
          previous: formatValue(previous),
          next: formatValue(next),
          isChange: true,
        });
      } else {
        entries.push(...flattenDetails(value, label));
      }

      return;
    }

    if (Array.isArray(value)) {
      entries.push({
        label,
        value: formatValue(value),
      });
      return;
    }

    entries.push({
      label,
      value: formatValue(value),
    });
  });

  return entries;
}

function getEventTitle(event) {
  return formatEventType(
    event.event_type ||
    event.event_name ||
    event.action ||
    event.title,
  );
}

function getEventDescription(event) {
  const value =
    event.summary ||
    event.message ||
    event.description_text ||
    null;

  return typeof value === "string" ? value : null;
}

function ChangeValue({ item }) {
  if (item.isChange) {
    return (
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="min-w-0 rounded-lg bg-[#F4F3F0] px-3 py-2 dark:bg-[#292929]">
          <p className="text-[9px] font-medium uppercase tracking-wider text-[#96958D] dark:text-[#999]">
            Previous
          </p>
          <p className="mt-1 break-words text-[11px] text-[#77786F] dark:text-[#B5B5B5]">
            {item.previous}
          </p>
        </div>

        <ArrowRight
          size={14}
          className="text-[#A29F96] dark:text-[#888]"
        />

        <div className="min-w-0 rounded-lg bg-[var(--accent-light)] px-3 py-2">
          <p className="text-[9px] font-medium uppercase tracking-wider text-[var(--accent-dark)]">
            Updated
          </p>
          <p className="mt-1 break-words text-[11px] font-medium text-[#4D4658] dark:text-[#DDD1EE]">
            {item.next}
          </p>
        </div>
      </div>
    );
  }

  return (
    <p className="mt-1 break-words text-[11.5px] leading-5 text-[#65665F] dark:text-[#C4C4BC]">
      {item.value}
    </p>
  );
}

function HistoryEvent({ event, index, isLast }) {
  const [expanded, setExpanded] = useState(false);

  const details = getEventDetails(event);
  const description = getEventDescription(event);
  const title = getEventTitle(event);

  return (
    <li className="relative flex gap-3">
      <div className="relative flex w-8 shrink-0 justify-center">
        {!isLast && (
          <span className="absolute bottom-[-25px] top-7 w-px bg-[#E6E4DC] dark:bg-[#3A3A3A]" />
        )}

        <span className="relative z-[1] flex h-8 w-8 items-center justify-center rounded-full bg-[#F0EEF5] text-[#77658E] dark:bg-[#302C35] dark:text-[#BBA8D7]">
          <Activity size={14} />
        </span>
      </div>

      <article className="min-w-0 flex-1 rounded-xl border border-[#EAE9E3] bg-white p-4 dark:border-transparent dark:bg-[#242424]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[12.5px] font-semibold text-[#292A26] dark:text-[#F0F0F0]">
              {title}
            </h3>

            {description && (
              <p className="mt-1 break-words text-[11px] leading-5 text-[#77786F] dark:text-[#B5B5B5]">
                {description}
              </p>
            )}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-[#929189] dark:text-[#999]">
            <Clock3 size={11} />
            {formatDateTime(event.created_at)}
          </span>
        </div>

        {details.length > 0 && (
          <div className="mt-3">
            <div className="space-y-3">
              {(expanded ? details : details.slice(0, 3)).map((item, itemIndex) => (
                <div key={`${item.label}-${itemIndex}`}>
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-[#929189] dark:text-[#999]">
                    {item.label}
                  </p>
                  <ChangeValue item={item} />
                </div>
              ))}
            </div>

            {details.length > 3 && (
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--accent-dark)] transition hover:opacity-75"
              >
                {expanded
                  ? "Show less"
                  : `Show all ${details.length} changes`}
                <ChevronDown
                  size={13}
                  className={`transition-transform ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            )}
          </div>
        )}

        {details.length === 0 && !description && (
          <p className="mt-2 text-[10.5px] text-[#A09F97] dark:text-[#929292]">
            No additional details were recorded for this event.
          </p>
        )}
      </article>
    </li>
  );
}

export default function MembershipHistory({ membershipRowId }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    if (!membershipRowId) {
      setHistory([]);
      setError("Membership record ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const events = await getMembershipHistory({ membershipRowId });
      setHistory(Array.isArray(events) ? events : []);
    } catch (err) {
      setError(err.message || "Unable to load membership history.");
    } finally {
      setLoading(false);
    }
  }, [membershipRowId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <section className="w-full">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0EEF5] text-[#77658E] dark:bg-[#302C35] dark:text-[#BBA8D7]">
            <History size={18} />
          </span>

          <div>
            <h3 className="text-[14px] font-semibold text-[#292A26] dark:text-[#F0F0F0]">
              Activity timeline
            </h3>
            <p className="mt-0.5 text-[11px] text-[#85857E] dark:text-[#A5A59D]">
              Changes and events recorded for this membership
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadHistory}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E5E4DD] bg-white px-3 py-2 text-[11px] font-semibold text-[#53564F] transition hover:bg-[#F7F6F2] disabled:cursor-not-allowed disabled:opacity-50 dark:border-transparent dark:bg-[#292929] dark:text-[#D0D0C8] dark:hover:bg-[#333]"
        >
          <RefreshCw
            size={13}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </header>

      {!loading && !error && history.length > 0 && (
        <div className="mb-5 flex items-center justify-between rounded-xl bg-[#F5F4F0] px-4 py-3 dark:bg-[#252525]">
          <div className="flex items-center gap-2 text-[#77786F] dark:text-[#B5B5B5]">
            <FileText size={14} />
            <span className="text-[11px]">Recorded activity</span>
          </div>

          <span className="text-[12px] font-semibold tabular-nums text-[#292A26] dark:text-[#F0F0F0]">
            {history.length} {history.length === 1 ? "event" : "events"}
          </span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex gap-3 animate-pulse"
            >
              <div className="h-8 w-8 shrink-0 rounded-full bg-[#ECEBE6] dark:bg-[#333]" />
              <div className="h-24 flex-1 rounded-xl bg-[#F1F0EC] dark:bg-[#292929]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12px] leading-5 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
          <button
            type="button"
            onClick={loadHistory}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      ) : history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E3E1D9] px-5 py-12 text-center dark:border-[#3A3A3A]">
          <History
            size={24}
            className="mx-auto mb-3 text-[#AAA99F] dark:text-[#85867D]"
          />
          <p className="text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
            No history recorded yet
          </p>
          <p className="mt-1 text-[11px] text-[#92939B] dark:text-[#A5A59D]">
            Membership changes and recorded events will appear here.
          </p>
        </div>
      ) : (
        <ol className="space-y-5">
          {history.map((event, index) => (
            <HistoryEvent
              key={event.id || `${event.created_at}-${index}`}
              event={event}
              index={index}
              isLast={index === history.length - 1}
            />
          ))}
        </ol>
      )}
    </section>
  );
}
