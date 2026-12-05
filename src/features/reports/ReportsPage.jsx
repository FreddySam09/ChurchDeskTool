
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Bookmark,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  Users,
  UsersRound,
  Wallet,
  X,
  Crown,
  House,
  ArrowDownAZ,
  ArrowUpAZ,
  Columns3,
  ListFilter,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../auth/AuthContext";
import { REPORT_SOURCES, PRESET_REPORTS } from "./config/reportSources";
import {
  applyReportDefinition,
  loadReportRows,
} from "./services/reportQueryService";
import {
  deleteSavedReport,
  getMyExportHistory,
  getSavedReports,
  recordReportExport,
  saveReportDefinition,
} from "./services/reportPersistenceService";
import {
  exportCsv,
  exportExcel,
  exportPdf,
} from "./services/reportExportService";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const ICONS = {
  Users,
  House,
  CalendarDays,
  UsersRound,
  Crown,
  Wallet,
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DEFAULT_FIELDS = {
  members: [
    "person_id",
    "name",
    "phone_number",
    "membership_number",
    "membership_area",
  ],
  memberships: [
    "membership_number",
    "head_name",
    "member_count",
    "area",
    "city",
    "membership_status",
  ],
  events: [
    "title",
    "event_type",
    "event_date",
    "start_time",
    "location",
  ],
  groups: ["name", "group_type", "group_status", "member_count"],
  leadership: [
    "member_name",
    "role_name",
    "group_name",
    "valid_from",
    "valid_until",
  ],
  finance: [],
};

const EMPTY_SORT = { field: "", direction: "asc" };

const EMPTY_FILTER = {
  field: "",
  operator: "contains",
  value: "",
};

const inputClass =
  "w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10";

const buttonPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--background)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40";

const buttonSecondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40";

const iconButton =
  "inline-flex items-center justify-center rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function newDefinition(source) {
  return {
    name: "Custom Report",
    source,
    fields: DEFAULT_FIELDS[source] ?? [],
    filters: [],
    sorts: [],
  };
}

function formatValue(value) {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function createRangeId() {
  return `range-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getField(fields, key) {
  return fields.find((field) => field.key === key);
}

function isRangeFilter(filter) {
  return Boolean(filter.rangeId);
}

function getFilterOptions(field) {
  if (!field) return [];

  if (field.type === "number") {
    return [
      { value: "equals", label: "Is equal to" },
      { value: "not_equals", label: "Is not equal to" },
      { value: "greater_than", label: "Is greater than" },
      { value: "greater_or_equal", label: "Is at least" },
      { value: "less_than", label: "Is less than" },
      { value: "less_or_equal", label: "Is at most" },
      { value: "between", label: "Is between" },
      { value: "is_empty", label: "Has no value" },
      { value: "is_not_empty", label: "Has a value" },
    ];
  }

  if (field.type === "date") {
    return [
      { value: "equals", label: "Is on" },
      { value: "on_or_after", label: "Is on or after" },
      { value: "on_or_before", label: "Is on or before" },
      { value: "before", label: "Is before" },
      { value: "after", label: "Is after" },
      { value: "between", label: "Falls between" },
      { value: "in_month", label: "Falls in a month" },
      { value: "is_empty", label: "Has no date" },
      { value: "is_not_empty", label: "Has a date" },
    ];
  }

  if (field.key === "group_names") {
    return [
      { value: "in_any_group", label: "Includes any selected group" },
      { value: "in_all_groups", label: "Includes all selected groups" },
      { value: "contains", label: "Contains" },
      { value: "not_contains", label: "Does not contain" },
      { value: "is_empty", label: "Has no group" },
      { value: "is_not_empty", label: "Has a group" },
    ];
  }

  return [
    { value: "equals", label: "Is exactly" },
    { value: "not_equals", label: "Is not" },
    { value: "contains", label: "Contains" },
    { value: "not_contains", label: "Does not contain" },
    { value: "starts_with", label: "Starts with" },
    { value: "is_empty", label: "Is empty" },
    { value: "is_not_empty", label: "Is not empty" },
  ];
}

function getOperatorLabel(field, operator) {
  return (
    getFilterOptions(field).find((item) => item.value === operator)?.label ??
    operator
  );
}

function getFilterSummary(filter, fields) {
  const field = getField(fields, filter.field);
  if (!field) return "Incomplete condition";

  const value = formatValue(filter.value);
  const label = field.label;
  const operator = filter.operator;

  if (operator === "is_empty") return `${label} has no value`;
  if (operator === "is_not_empty") return `${label} has a value`;
  if (operator === "in_month") return `${label} falls in ${value}`;
  if (operator === "in_all_groups") return `Includes all of: ${value}`;
  if (operator === "in_any_group") return `Includes any of: ${value}`;

  const phrases = {
    equals: "is",
    not_equals: "is not",
    contains: "contains",
    not_contains: "does not contain",
    starts_with: "starts with",
    greater_than: "is greater than",
    greater_or_equal: "is at least",
    less_than: "is less than",
    less_or_equal: "is at most",
    on_or_after: "is on or after",
    on_or_before: "is on or before",
    before: "is before",
    after: "is after",
  };

  return `${label} ${phrases[operator] ?? "matches"} ${value}`;
}

function buildFilterGroups(filters) {
  const groups = [];
  const consumed = new Set();

  filters.forEach((filter, index) => {
    if (consumed.has(index)) return;

    if (filter.rangeId) {
      const matching = filters
        .map((item, itemIndex) => ({ item, itemIndex }))
        .filter(({ item }) => item.rangeId === filter.rangeId);

      matching.forEach(({ itemIndex }) => consumed.add(itemIndex));

      groups.push({
        type: "range",
        rangeId: filter.rangeId,
        filters: matching.map(({ item }) => item),
      });

      return;
    }

    consumed.add(index);
    groups.push({
      type: "single",
      filter,
      index,
    });
  });

  return groups;
}

/* -------------------------------------------------------------------------- */
/* Reusable components                                                        */
/* -------------------------------------------------------------------------- */

function Section({ number, title, description, children, action, className = "" }) {
  return (
    <section
      className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-soft)] px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          {number && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-xs font-semibold text-[var(--text-secondary)]">
              {number}
            </span>
          )}

          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                {description}
              </p>
            )}
          </div>
        </div>

        {action}
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function FieldSelect({ fields, value, onChange, placeholder = "Choose a field" }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={inputClass}
    >
      <option value="">{placeholder}</option>
      {fields.map((field) => (
        <option key={field.key} value={field.key}>
          {field.label}
        </option>
      ))}
    </select>
  );
}

function EmptyState({ icon: Icon = Filter, title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border-strong)] px-5 py-10 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--text-secondary)]">
        <Icon size={19} />
      </div>

      <p className="text-sm font-medium text-[var(--text-primary)]">
        {title}
      </p>

      {description && (
        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[var(--text-secondary)]">
          {description}
        </p>
      )}

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function ReportTable({ rows, fields }) {
  if (!rows.length) {
    return (
      <EmptyState
        icon={Search}
        title="No matching records"
        description="Try adjusting your conditions or search."
      />
    );
  }

  return (
    <div className="max-h-[540px] overflow-auto rounded-xl border border-[var(--border)]">
      <table className="w-full min-w-max border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 bg-[var(--surface-muted)]">
          <tr>
            {fields.map((field) => (
              <th
                key={field.key}
                className="whitespace-nowrap border-b border-[var(--border)] px-4 py-3 text-xs font-semibold text-[var(--text-secondary)]"
              >
                {field.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr
              key={`${index}-${row.id ?? row.person_id ?? row.membership_id ?? ""}`}
              className="border-b border-[var(--border-soft)] last:border-0 hover:bg-[var(--surface-subtle)]"
            >
              {fields.map((field) => (
                <td
                  key={field.key}
                  className="max-w-[300px] whitespace-pre-wrap break-words px-4 py-3 text-[13px] text-[var(--text-primary)]"
                >
                  {formatValue(row[field.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Filter builder                                                             */
/* -------------------------------------------------------------------------- */

function FilterValueInput({
  field,
  filter,
  onChange,
}) {
  const operator = filter.operator;

  if (["is_empty", "is_not_empty"].includes(operator)) {
    return (
      <div className="flex h-full min-h-10 items-center rounded-lg bg-[var(--surface-muted)] px-3 text-xs text-[var(--text-secondary)]">
        This condition does not need a value.
      </div>
    );
  }

  if (operator === "in_month") {
    return (
      <select
        value={filter.value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      >
        <option value="">Choose a month</option>
        {MONTHS.map((month, index) => (
          <option key={month} value={month}>
            {month}
          </option>
        ))}
      </select>
    );
  }

  const inputType =
    field?.type === "date"
      ? "date"
      : field?.type === "number"
        ? "number"
        : "text";

  return (
    <input
      type={inputType}
      value={filter.value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      placeholder={
        field?.key === "group_names"
          ? "Enter group names, separated by commas"
          : field?.type === "number"
            ? "Enter a number"
            : field?.type === "date"
              ? "Choose a date"
              : "Enter a value"
      }
      className={inputClass}
    />
  );
}

function FilterCard({
  filter,
  fields,
  onChange,
  onRemove,
  rangeFilters,
  onRangeChange,
}) {
  const field = getField(fields, filter.field);
  const options = getFilterOptions(field);
  const noValue = ["is_empty", "is_not_empty"].includes(filter.operator);

  const isRange = filter.operator === "between" || Boolean(filter.rangeId);

  const range = rangeFilters ?? [];
  const lower = range.find((item) =>
    ["greater_or_equal", "on_or_after"].includes(item.operator),
  );
  const upper = range.find((item) =>
    ["less_or_equal", "on_or_before"].includes(item.operator),
  );

  function updateRangeValue(target, value) {
    if (!onRangeChange) return;

    onRangeChange(
      target === "lower"
        ? { lowerValue: value }
        : { upperValue: value },
    );
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--surface-muted)] text-[11px] font-semibold text-[var(--text-secondary)]">
            <ListFilter size={13} />
          </span>
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Filter condition
          </span>
        </div>

        <button
          type="button"
          onClick={onRemove}
          title="Remove condition"
          aria-label="Remove condition"
          className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-red-500/10 hover:text-red-600"
        >
          <Trash2 size={15} />
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_1fr_1.2fr]">
        <div className="min-w-0">
          <label className="mb-1.5 block text-[11px] font-medium text-[var(--text-secondary)]">
            When this information
          </label>

          <FieldSelect
            fields={fields}
            value={filter.field}
            onChange={(value) => onChange({ field: value, operator: "", value: "" })}
          />
        </div>

        <div className="min-w-0">
          <label className="mb-1.5 block text-[11px] font-medium text-[var(--text-secondary)]">
            Matches this condition
          </label>

          <select
            value={filter.operator}
            onChange={(event) => onChange({ operator: event.target.value, value: "" })}
            disabled={!field}
            className={inputClass}
          >
            <option value="">Choose a condition</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label className="mb-1.5 block text-[11px] font-medium text-[var(--text-secondary)]">
            Value
          </label>

          {isRange ? (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <input
                type={field?.type === "date" ? "date" : "number"}
                value={lower?.value ?? ""}
                onChange={(event) => updateRangeValue("lower", event.target.value)}
                placeholder="From"
                className={inputClass}
              />

              <span className="text-xs text-[var(--text-muted)]">to</span>

              <input
                type={field?.type === "date" ? "date" : "number"}
                value={upper?.value ?? ""}
                onChange={(event) => updateRangeValue("upper", event.target.value)}
                placeholder="To"
                className={inputClass}
              />
            </div>
          ) : (
            <FilterValueInput
              field={field}
              filter={filter}
              onChange={(value) => onChange({ value })}
            />
          )}
        </div>
      </div>

      {field && filter.operator && (
        <div className="mt-3 rounded-lg bg-[var(--surface-muted)] px-3 py-2">
          <p className="text-xs leading-5 text-[var(--text-secondary)]">
            <span className="font-medium text-[var(--text-primary)]">
              Preview:
            </span>{" "}
            {isRange
              ? `${field.label} is between ${lower?.value || "…"} and ${upper?.value || "…"}`
              : getFilterSummary(filter, fields)}
          </p>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main page                                                                  */
/* -------------------------------------------------------------------------- */

export default function ReportsPage() {
  const { user } = useAuth();

  const [definition, setDefinition] = useState(() => newDefinition("members"));
  const [rawRows, setRawRows] = useState([]);
  const [savedReports, setSavedReports] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [activeTab, setActiveTab] = useState("builder");
  const [builderStep, setBuilderStep] = useState("source");

  const [editingSavedId, setEditingSavedId] = useState(null);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saveName, setSaveName] = useState("");

  const [columnSearch, setColumnSearch] = useState("");
  const [previewSearch, setPreviewSearch] = useState("");
  const [savedSearch, setSavedSearch] = useState("");
  const [showSorting, setShowSorting] = useState(false);

  const sourceConfig = REPORT_SOURCES[definition.source];
  const fields = sourceConfig?.fields ?? [];

  const selectedFields = useMemo(
    () => fields.filter((field) => definition.fields.includes(field.key)),
    [fields, definition.fields],
  );

  const previewRows = useMemo(
    () => applyReportDefinition(rawRows, definition),
    [rawRows, definition],
  );

  const visiblePreviewRows = useMemo(() => {
    const query = previewSearch.trim().toLocaleLowerCase();

    if (!query) return previewRows;

    return previewRows.filter((row) =>
      selectedFields.some((field) =>
        String(row[field.key] ?? "").toLocaleLowerCase().includes(query),
      ),
    );
  }, [previewRows, previewSearch, selectedFields]);

  const visibleFields = useMemo(() => {
    const query = columnSearch.trim().toLocaleLowerCase();

    if (!query) return fields;

    return fields.filter((field) =>
      field.label.toLocaleLowerCase().includes(query),
    );
  }, [fields, columnSearch]);

  const filterGroups = useMemo(
    () => buildFilterGroups(definition.filters),
    [definition.filters],
  );

  const activeFilterCount = filterGroups.length;

  const refreshSavedReports = useCallback(async () => {
    try {
      setSavedReports(await getSavedReports());
    } catch (loadError) {
      console.warn("Saved reports could not be loaded:", loadError.message);
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    try {
      setHistory(await getMyExportHistory());
    } catch (loadError) {
      console.warn("Export history could not be loaded:", loadError.message);
    }
  }, []);

  const runReport = useCallback(async (source = definition.source) => {
    if (REPORT_SOURCES[source]?.disabled) {
      setError("Financial reports will be available after the Finance workspace is implemented.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      setRawRows(await loadReportRows(source));
    } catch (loadError) {
      setRawRows([]);
      setError(loadError.message || "Could not load report data.");
    } finally {
      setLoading(false);
    }
  }, [definition.source]);

  useEffect(() => {
    runReport(definition.source);
  }, [definition.source, runReport]);

  useEffect(() => {
    refreshSavedReports();
    refreshHistory();
  }, [refreshSavedReports, refreshHistory]);

  /* ------------------------------ Definitions ----------------------------- */

  function updateDefinition(patch) {
    setDefinition((current) => ({ ...current, ...patch }));
  }

  function changeSource(source) {
    setDefinition(newDefinition(source));
    setEditingSavedId(null);
    setColumnSearch("");
    setPreviewSearch("");
    setBuilderStep("columns");
    setError("");
    setNotice("");
  }

  function toggleField(fieldKey) {
    setDefinition((current) => {
      const exists = current.fields.includes(fieldKey);

      return {
        ...current,
        fields: exists
          ? current.fields.filter((field) => field !== fieldKey)
          : [...current.fields, fieldKey],
      };
    });
  }

  function selectAllFields() {
    updateDefinition({ fields: fields.map((field) => field.key) });
  }

  function clearAllFields() {
    updateDefinition({ fields: [] });
  }

  /* ------------------------------- Filters -------------------------------- */

  function addFilter() {
    const firstField = fields[0];

    if (!firstField) return;

    const defaultOperator =
      getFilterOptions(firstField)[0]?.value ?? "contains";

    setDefinition((current) => ({
      ...current,
      filters: [
        ...current.filters,
        {
          ...EMPTY_FILTER,
          field: firstField.key,
          operator: defaultOperator,
        },
      ],
    }));
  }

  function addRangeFilter() {
    const numericField = fields.find((field) => field.type === "number");
    const dateField = fields.find((field) => field.type === "date");
    const selectedField = numericField ?? dateField;

    if (!selectedField) {
      setError("There are no number or date fields available for a range filter.");
      return;
    }

    const rangeId = createRangeId();

    const lowerOperator =
      selectedField.type === "date" ? "on_or_after" : "greater_or_equal";

    const upperOperator =
      selectedField.type === "date" ? "on_or_before" : "less_or_equal";

    setDefinition((current) => ({
      ...current,
      filters: [
        ...current.filters,
        {
          field: selectedField.key,
          operator: lowerOperator,
          value: "",
          rangeId,
        },
        {
          field: selectedField.key,
          operator: upperOperator,
          value: "",
          rangeId,
        },
      ],
    }));
  }

  function updateFilter(index, patch) {
    setDefinition((current) => ({
      ...current,
      filters: current.filters.map((filter, filterIndex) => {
        if (filterIndex !== index) return filter;

        const updated = { ...filter, ...patch };

        if (patch.field) {
          const selectedField = getField(fields, patch.field);
          const firstOperator = getFilterOptions(selectedField)[0]?.value ?? "";

          updated.operator = firstOperator;
          updated.value = "";
          delete updated.rangeId;
        }

        if (patch.operator === "between") {
          const rangeId = createRangeId();
          const selectedField = getField(fields, filter.field);

          const lowerOperator =
            selectedField?.type === "date" ? "on_or_after" : "greater_or_equal";

          const upperOperator =
            selectedField?.type === "date" ? "on_or_before" : "less_or_equal";

          return {
            ...updated,
            operator: lowerOperator,
            rangeId,
          };
        }

        return updated;
      }),
    }));
  }

  function updateRange(rangeId, patch) {
    setDefinition((current) => {
      const matching = current.filters.filter(
        (filter) => filter.rangeId === rangeId,
      );

      const lower = matching.find((filter) =>
        ["greater_or_equal", "on_or_after"].includes(filter.operator),
      );

      const upper = matching.find((filter) =>
        ["less_or_equal", "on_or_before"].includes(filter.operator),
      );

      return {
        ...current,
        filters: current.filters.map((filter) => {
          if (filter.rangeId !== rangeId) return filter;

          if (patch.lowerValue !== undefined && filter === lower) {
            return { ...filter, value: patch.lowerValue };
          }

          if (patch.upperValue !== undefined && filter === upper) {
            return { ...filter, value: patch.upperValue };
          }

          return filter;
        }),
      };
    });
  }

  function removeFilter(index) {
    setDefinition((current) => {
      const target = current.filters[index];

      return {
        ...current,
        filters: current.filters.filter((filter, filterIndex) => {
          if (target?.rangeId) return filter.rangeId !== target.rangeId;
          return filterIndex !== index;
        }),
      };
    });
  }

  function removeRange(rangeId) {
    setDefinition((current) => ({
      ...current,
      filters: current.filters.filter(
        (filter) => filter.rangeId !== rangeId,
      ),
    }));
  }

  /* -------------------------------- Sorting ------------------------------- */

  function addSort() {
    if (!fields.length) return;

    setDefinition((current) => ({
      ...current,
      sorts: [
        ...current.sorts,
        { ...EMPTY_SORT, field: fields[0].key },
      ],
    }));
  }

  function updateSort(index, patch) {
    setDefinition((current) => ({
      ...current,
      sorts: current.sorts.map((sort, sortIndex) =>
        sortIndex === index ? { ...sort, ...patch } : sort,
      ),
    }));
  }

  function removeSort(index) {
    setDefinition((current) => ({
      ...current,
      sorts: current.sorts.filter((_, sortIndex) => sortIndex !== index),
    }));
  }

  /* ------------------------------- Presets -------------------------------- */

  function loadPreset(preset) {
    const config = REPORT_SOURCES[preset.source];

    if (!config || config.disabled) return;

    setDefinition({
      name: preset.name,
      source: preset.source,
      fields: preset.fields.filter((key) =>
        config.fields.some((field) => field.key === key),
      ),
      filters: preset.filters.map((filter) => ({ ...filter })),
      sorts: preset.sorts.map((sort) => ({ ...sort })),
    });

    setEditingSavedId(null);
    setColumnSearch("");
    setPreviewSearch("");
    setBuilderStep("columns");
    setActiveTab("builder");
  }

  function loadSavedReport(saved) {
    const savedDefinition = saved.definition;

    if (!savedDefinition || !REPORT_SOURCES[savedDefinition.source]) {
      setError("This saved report has an invalid configuration.");
      return;
    }

    const config = REPORT_SOURCES[savedDefinition.source];

    setDefinition({
      name: saved.name,
      source: savedDefinition.source,
      fields: (savedDefinition.fields ?? []).filter((key) =>
        config.fields.some((field) => field.key === key),
      ),
      filters: savedDefinition.filters ?? [],
      sorts: savedDefinition.sorts ?? [],
    });

    setEditingSavedId(saved.id);
    setColumnSearch("");
    setPreviewSearch("");
    setBuilderStep("columns");
    setActiveTab("builder");
  }

  /* -------------------------------- Saving -------------------------------- */

  async function saveCurrentReport() {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const saved = await saveReportDefinition({
        id: editingSavedId,
        name: saveName,
        source: definition.source,
        fields: definition.fields,
        filters: definition.filters,
        sorts: definition.sorts,
      });

      setEditingSavedId(saved.id);
      setDefinition((current) => ({
        ...current,
        name: saveName.trim(),
      }));

      setShowSaveDialog(false);
      setNotice("Report configuration saved.");
      await refreshSavedReports();
    } catch (saveError) {
      setError(
        saveError.message ||
          "Could not save the report. Confirm the Reports SQL migration has been applied.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeSavedReport(saved) {
    if (!window.confirm(`Delete the saved report "${saved.name}"?`)) return;

    setError("");
    setNotice("");

    try {
      await deleteSavedReport(saved.id);

      if (editingSavedId === saved.id) {
        setEditingSavedId(null);
      }

      await refreshSavedReports();
      setNotice("Saved report deleted.");
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete the saved report.");
    }
  }

  /* -------------------------------- Export -------------------------------- */

  async function handleExport(format) {
    if (!selectedFields.length) {
      setError("Select at least one output column before exporting.");
      return;
    }

    setExporting(true);
    setError("");
    setNotice("");

    try {
      const freshRows = await loadReportRows(definition.source);
      const filteredRows = applyReportDefinition(freshRows, definition);
      const exportedAt = new Date().toISOString();
      const exportedBy = user?.email || user?.id || "Signed-in user";
      const reportName = definition.name || sourceConfig.label;

      const payload = {
        rows: filteredRows,
        fields: selectedFields,
        reportName,
        exportedBy,
        exportedAt: formatDateTime(exportedAt),
        source: definition.source,
      };

      if (format === "csv") exportCsv(payload);
      if (format === "xlsx") exportExcel(payload);
      if (format === "pdf") exportPdf(payload);

      try {
        await recordReportExport({
          source: definition.source,
          reportName,
          format,
          filters: definition.filters,
          fields: definition.fields,
          sorts: definition.sorts,
          rowCount: filteredRows.length,
        });

        await refreshHistory();

        setNotice(
          `${format.toUpperCase()} report exported and added to export history.`,
        );
      } catch (auditError) {
        setNotice(
          `${format.toUpperCase()} report exported, but export history could not be recorded: ${auditError.message}`,
        );
      }
    } catch (exportError) {
      setError(exportError.message || "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  function resetDefinition() {
    setDefinition(newDefinition(definition.source));
    setEditingSavedId(null);
    setColumnSearch("");
    setPreviewSearch("");
    setShowSorting(false);
    setBuilderStep("source");
    setError("");
    setNotice("");
  }

  /* ------------------------------------------------------------------------ */
  /* UI                                                                       */
  /* ------------------------------------------------------------------------ */

  const steps = [
    { id: "source", number: "1", label: "Data source" },
    { id: "columns", number: "2", label: "Columns" },
    { id: "filters", number: "3", label: "Filters" },
    { id: "sorting", number: "4", label: "Sorting" },
    { id: "preview", number: "5", label: "Preview & export" },
  ];

  const savedReportsFiltered = savedReports.filter((saved) =>
    `${saved.name} ${REPORT_SOURCES[saved.source]?.label ?? saved.source}`
      .toLocaleLowerCase()
      .includes(savedSearch.trim().toLocaleLowerCase()),
  );

  return (
    <main className="min-h-full bg-[var(--background)] px-4 py-6 text-[var(--text-primary)] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px]">

        {/* Header */}
        <header className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <BarChart3 size={14} />
              Church Desk / Reports
            </div>

            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Reports
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
              Create reports from church records, choose exactly what you need,
              and export the results.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runReport()}
              disabled={loading}
              className={buttonSecondary}
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh data
            </button>

            <button
              type="button"
              onClick={() => {
                setSaveName(definition.name || "Custom Report");
                setShowSaveDialog(true);
              }}
              className={buttonPrimary}
            >
              <Save size={15} />
              Save report
            </button>
          </div>
        </header>

        {/* Messages */}
        {(error || notice) && (
          <div
            className={`mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
              error
                ? "border-red-500/20 bg-red-500/5 text-red-600"
                : "border-emerald-500/20 bg-emerald-500/5 text-emerald-700"
            }`}
          >
            {error ? (
              <X size={17} className="mt-0.5 shrink-0" />
            ) : (
              <Check size={17} className="mt-0.5 shrink-0" />
            )}

            <span className="flex-1">{error || notice}</span>

            <button
              type="button"
              onClick={() => {
                setError("");
                setNotice("");
              }}
              aria-label="Dismiss message"
              className="opacity-60 hover:opacity-100"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Overview */}
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: "Matching records",
              value: loading ? "—" : previewRows.length.toLocaleString("en-IN"),
              description: "Based on current conditions",
              icon: Users,
            },
            {
              label: "Selected columns",
              value: selectedFields.length,
              description: "Information in your report",
              icon: Columns3,
            },
            {
              label: "Saved reports",
              value: savedReports.length,
              description: "Your saved configurations",
              icon: Bookmark,
            },
            {
              label: "Recent exports",
              value: history.length,
              description: "Latest export records",
              icon: Download,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[var(--text-secondary)]">
                    {item.label}
                  </p>
                  <Icon size={16} className="text-[var(--text-muted)]" />
                </div>

                <p className="mt-3 text-2xl font-semibold tabular-nums">
                  {item.value}
                </p>

                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Main tabs */}
        <div className="mb-6 flex gap-6 overflow-x-auto border-b border-[var(--border)]">
          {[
            { id: "builder", label: "Create a report", icon: SlidersHorizontal },
            { id: "saved", label: "Saved reports", icon: Bookmark },
            { id: "history", label: "Export history", icon: Clock3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-1 pb-3 text-sm font-medium transition ${
                  active
                    ? "border-[var(--text-primary)] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Builder */}
        {activeTab === "builder" && (
          <div className="space-y-5">

            {/* Step navigation */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">
                    Build your report
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Follow these steps. You can return to any step whenever you need.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={resetDefinition}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Start over
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {steps.map((step) => {
                  const active = builderStep === step.id;
                  const completed =
                    steps.findIndex((item) => item.id === builderStep) >
                    steps.findIndex((item) => item.id === step.id);

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setBuilderStep(step.id)}
                      className={`flex min-w-0 items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition ${
                        active
                          ? "border-[var(--text-primary)] bg-[var(--surface-muted)]"
                          : "border-[var(--border-soft)] hover:bg-[var(--surface-subtle)]"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold ${
                          active
                            ? "bg-[var(--text-primary)] text-[var(--background)]"
                            : completed
                              ? "bg-emerald-500/10 text-emerald-700"
                              : "bg-[var(--surface-muted)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {completed ? <Check size={13} /> : step.number}
                      </span>

                      <span className="truncate text-xs font-medium">
                        {step.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 1: Source */}
            {builderStep === "source" && (
              <Section
                number="1"
                title="What would you like to report on?"
                description="Choose the type of church records you want to work with."
              >
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {Object.entries(REPORT_SOURCES).map(([key, source]) => {
                    const Icon = ICONS[source.icon] || FileSpreadsheet;
                    const active = definition.source === key;

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={source.disabled}
                        onClick={() => changeSource(key)}
                        className={`flex min-h-[120px] items-start gap-3 rounded-xl border p-4 text-left transition ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)]/10"
                            : "border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--text-secondary)]">
                          <Icon size={19} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                            {source.label}

                            {source.disabled && (
                              <span className="rounded-md bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                                Coming soon
                              </span>
                            )}
                          </span>

                          <span className="mt-1 block text-xs leading-5 text-[var(--text-secondary)]">
                            {source.description}
                          </span>
                        </span>

                        {active && (
                          <Check
                            size={17}
                            className="shrink-0 text-[var(--accent)]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setBuilderStep("columns")}
                    className={buttonPrimary}
                  >
                    Continue
                    <ChevronRight size={15} />
                  </button>
                </div>
              </Section>
            )}

            {/* Step 2: Columns */}
            {builderStep === "columns" && (
              <Section
                number="2"
                title="What information should appear?"
                description="Choose the columns you want to see in your report. You can select as many as you need."
                action={
                  <span className="rounded-lg bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    {definition.fields.length} selected
                  </span>
                }
              >
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative w-full sm:max-w-sm">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                    />
                    <input
                      type="search"
                      value={columnSearch}
                      onChange={(event) => setColumnSearch(event.target.value)}
                      placeholder="Search available information..."
                      className={`${inputClass} pl-9`}
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={selectAllFields}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Select all
                    </button>

                    <button
                      type="button"
                      onClick={clearAllFields}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Clear selection
                    </button>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleFields.map((field) => {
                    const checked = definition.fields.includes(field.key);

                    return (
                      <label
                        key={field.key}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-3 transition ${
                          checked
                            ? "border-[var(--accent)] bg-[var(--accent)]/10"
                            : "border-[var(--border-soft)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleField(field.key)}
                          className="h-4 w-4 rounded accent-[var(--accent)]"
                        />

                        <span className="min-w-0 flex-1 text-sm text-[var(--text-primary)]">
                          {field.label}
                        </span>

                        {checked && (
                          <Check
                            size={14}
                            className="shrink-0 text-[var(--accent)]"
                          />
                        )}
                      </label>
                    );
                  })}
                </div>

                {visibleFields.length === 0 && (
                  <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                    No columns match your search.
                  </p>
                )}

                <div className="mt-6 flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setBuilderStep("source")}
                    className={buttonSecondary}
                  >
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={() => setBuilderStep("filters")}
                    className={buttonPrimary}
                  >
                    Continue
                    <ChevronRight size={15} />
                  </button>
                </div>
              </Section>
            )}

            {/* Step 3: Filters */}
            {builderStep === "filters" && (
              <Section
                number="3"
                title="Which records should be included?"
                description="Add conditions to narrow down your report. Leave this section empty if you want every record."
                action={
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={addRangeFilter}
                      className={buttonSecondary}
                    >
                      <SlidersHorizontal size={14} />
                      Add a range
                    </button>

                    <button
                      type="button"
                      onClick={addFilter}
                      className={buttonPrimary}
                    >
                      <Plus size={14} />
                      Add condition
                    </button>
                  </div>
                }
              >
                <div className="mb-5 rounded-xl bg-[var(--surface-subtle)] p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-[var(--text-secondary)]">
                      <Sparkles size={16} />
                    </span>

                    <div>
                      <p className="text-sm font-medium">
                        Think of filters as questions
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                        For example: "Show members whose age is between 18 and
                        30" or "Show events taking place after January 1."
                        Each condition you add must match.
                      </p>
                    </div>
                  </div>
                </div>

                {filterGroups.length === 0 ? (
                  <EmptyState
                    icon={Filter}
                    title="Your report currently includes everyone"
                    description="Add a condition if you want to narrow down the results. You can filter by text, numbers, dates, groups, and more."
                    action={
                      <button
                        type="button"
                        onClick={addFilter}
                        className={buttonSecondary}
                      >
                        <Plus size={14} />
                        Add your first condition
                      </button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {filterGroups.map((group, index) => {
                      if (group.type === "range") {
                        const lower = group.filters.find((item) =>
                          ["greater_or_equal", "on_or_after"].includes(item.operator),
                        );

                        const upper = group.filters.find((item) =>
                          ["less_or_equal", "on_or_before"].includes(item.operator),
                        );

                        const filterIndex = definition.filters.findIndex(
                          (item) => item.rangeId === group.rangeId,
                        );

                        return (
                          <FilterCard
                            key={group.rangeId}
                            filter={{
                              ...lower,
                              operator: "between",
                            }}
                            fields={fields}
                            rangeFilters={group.filters}
                            onChange={(patch) => {
                              if (patch.field) {
                                const selectedField = getField(fields, patch.field);
                                const newRangeId = createRangeId();

                                setDefinition((current) => ({
                                  ...current,
                                  filters: [
                                    ...current.filters.filter(
                                      (item) => item.rangeId !== group.rangeId,
                                    ),
                                    {
                                      field: patch.field,
                                      operator:
                                        selectedField?.type === "date"
                                          ? "on_or_after"
                                          : "greater_or_equal",
                                      value: "",
                                      rangeId: newRangeId,
                                    },
                                    {
                                      field: patch.field,
                                      operator:
                                        selectedField?.type === "date"
                                          ? "on_or_before"
                                          : "less_or_equal",
                                      value: "",
                                      rangeId: newRangeId,
                                    },
                                  ],
                                }));
                              }
                            }}
                            onRangeChange={(patch) =>
                              updateRange(group.rangeId, patch)
                            }
                            onRemove={() => removeRange(group.rangeId)}
                          />
                        );
                      }

                      return (
                        <FilterCard
                          key={`filter-${group.index}`}
                          filter={group.filter}
                          fields={fields}
                          onChange={(patch) =>
                            updateFilter(group.index, patch)
                          }
                          onRemove={() => removeFilter(group.index)}
                        />
                      );
                    })}
                  </div>
                )}

                {filterGroups.length > 0 && (
                  <div className="mt-5 rounded-xl border border-[var(--border-soft)] p-4">
                    <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                      Your conditions
                    </p>

                    <div className="space-y-2">
                      {filterGroups.map((group, index) => {
                        if (group.type === "range") {
                          const lower = group.filters.find((item) =>
                            ["greater_or_equal", "on_or_after"].includes(item.operator),
                          );

                          const upper = group.filters.find((item) =>
                            ["less_or_equal", "on_or_before"].includes(item.operator),
                          );

                          const field = getField(fields, lower?.field);

                          return (
                            <p
                              key={group.rangeId}
                              className="text-xs text-[var(--text-secondary)]"
                            >
                              <span className="mr-2 font-semibold text-[var(--text-muted)]">
                                {index + 1}.
                              </span>
                              {field?.label ?? "Field"} is between{" "}
                              <strong className="font-medium text-[var(--text-primary)]">
                                {lower?.value || "not set"}
                              </strong>{" "}
                              and{" "}
                              <strong className="font-medium text-[var(--text-primary)]">
                                {upper?.value || "not set"}
                              </strong>
                            </p>
                          );
                        }

                        return (
                          <p
                            key={group.index}
                            className="text-xs text-[var(--text-secondary)]"
                          >
                            <span className="mr-2 font-semibold text-[var(--text-muted)]">
                              {index + 1}.
                            </span>
                            {getFilterSummary(group.filter, fields)}
                          </p>
                        );
                      })}
                    </div>

                    <p className="mt-3 border-t border-[var(--border-soft)] pt-3 text-[11px] text-[var(--text-muted)]">
                      All conditions must match for a record to appear.
                    </p>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setBuilderStep("columns")}
                    className={buttonSecondary}
                  >
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={() => setBuilderStep("sorting")}
                    className={buttonPrimary}
                  >
                    Continue
                    <ChevronRight size={15} />
                  </button>
                </div>
              </Section>
            )}

            {/* Step 4: Sorting */}
            {builderStep === "sorting" && (
              <Section
                number="4"
                title="How should the results be arranged?"
                description="Choose the order in which records appear. This step is optional."
                action={
                  <button
                    type="button"
                    onClick={addSort}
                    className={buttonSecondary}
                  >
                    <Plus size={14} />
                    Add sorting rule
                  </button>
                }
              >
                {definition.sorts.length === 0 ? (
                  <EmptyState
                    icon={ArrowDownAZ}
                    title="No sorting rules added"
                    description="Your report will use the default order. You can add sorting rules if you want names alphabetically, dates chronologically, or numbers from highest to lowest."
                    action={
                      <button
                        type="button"
                        onClick={addSort}
                        className={buttonSecondary}
                      >
                        <Plus size={14} />
                        Add sorting rule
                      </button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {definition.sorts.map((sort, index) => (
                      <div
                        key={`sort-${index}`}
                        className="grid items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 sm:grid-cols-[auto_1fr_1fr_auto]"
                      >
                        <span className="text-xs font-medium text-[var(--text-muted)]">
                          {index === 0 ? "Sort by" : "Then by"}
                        </span>

                        <FieldSelect
                          fields={fields}
                          value={sort.field}
                          onChange={(value) =>
                            updateSort(index, { field: value })
                          }
                        />

                        <select
                          value={sort.direction}
                          onChange={(event) =>
                            updateSort(index, { direction: event.target.value })
                          }
                          className={inputClass}
                        >
                          <option value="asc">Ascending — A to Z / lowest first</option>
                          <option value="desc">Descending — Z to A / highest first</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => removeSort(index)}
                          aria-label="Remove sorting rule"
                          className={iconButton}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setBuilderStep("filters")}
                    className={buttonSecondary}
                  >
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={() => setBuilderStep("preview")}
                    className={buttonPrimary}
                  >
                    Preview report
                    <ChevronRight size={15} />
                  </button>
                </div>
              </Section>
            )}

            {/* Step 5: Preview and export */}
            {builderStep === "preview" && (
              <Section
                number="5"
                title="Preview and export your report"
                description="Review the matching records before downloading your report."
                action={
                  <span className="rounded-lg bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                    {loading
                      ? "Loading..."
                      : `${previewRows.length.toLocaleString("en-IN")} records`}
                  </span>
                }
              >
                <div className="mb-5 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {definition.name || "Custom Report"}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {sourceConfig.label} · {selectedFields.length} columns ·{" "}
                        {activeFilterCount} filter conditions
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSaveName(definition.name || "Custom Report");
                        setShowSaveDialog(true);
                      }}
                      className={buttonSecondary}
                    >
                      <Save size={14} />
                      Save this report
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={loading || exporting || !selectedFields.length}
                      onClick={() => handleExport("pdf")}
                      className={buttonPrimary}
                    >
                      {exporting ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <FileText size={14} />
                      )}
                      Download PDF
                    </button>

                    <button
                      type="button"
                      disabled={loading || exporting || !selectedFields.length}
                      onClick={() => handleExport("xlsx")}
                      className={buttonSecondary}
                    >
                      <FileSpreadsheet size={14} />
                      Download Excel
                    </button>

                    <button
                      type="button"
                      disabled={loading || exporting || !selectedFields.length}
                      onClick={() => handleExport("csv")}
                      className={buttonSecondary}
                    >
                      <Download size={14} />
                      Download CSV
                    </button>
                  </div>
                </div>

                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">Report preview</p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {previewSearch.trim()
                        ? `${visiblePreviewRows.length} of ${previewRows.length} records shown`
                        : `${previewRows.length} matching records`}
                    </p>
                  </div>

                  <div className="relative w-full sm:max-w-xs">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                    />
                    <input
                      type="search"
                      value={previewSearch}
                      onChange={(event) => setPreviewSearch(event.target.value)}
                      placeholder="Search preview..."
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>

                {loading ? (
                  <div className="flex items-center justify-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] py-16 text-sm text-[var(--text-secondary)]">
                    <LoaderCircle size={18} className="animate-spin" />
                    Loading report records...
                  </div>
                ) : selectedFields.length === 0 ? (
                  <EmptyState
                    icon={Columns3}
                    title="No columns selected"
                    description="Go back to the Columns step and choose at least one column."
                    action={
                      <button
                        type="button"
                        onClick={() => setBuilderStep("columns")}
                        className={buttonSecondary}
                      >
                        Choose columns
                      </button>
                    }
                  />
                ) : (
                  <ReportTable
                    rows={visiblePreviewRows.slice(0, 250)}
                    fields={selectedFields}
                  />
                )}

                {!loading && visiblePreviewRows.length > 250 && (
                  <p className="mt-3 text-xs text-[var(--text-muted)]">
                    Showing the first 250 matching records. Downloads include
                    every record matching your report conditions.
                  </p>
                )}

                <div className="mt-6 flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setBuilderStep("sorting")}
                    className={buttonSecondary}
                  >
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={() => setBuilderStep("source")}
                    className={buttonSecondary}
                  >
                    Modify report
                  </button>
                </div>
              </Section>
            )}

            {/* Quick report presets */}
            <Section
              title="Start with a ready-made report"
              description="Use one of these templates as a starting point. You can change every part of it afterwards."
            >
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PRESET_REPORTS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-4 text-left transition hover:bg-[var(--surface-subtle)]"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">
                        {preset.name}
                      </span>
                      <span className="mt-1 block text-xs text-[var(--text-secondary)]">
                        {REPORT_SOURCES[preset.source]?.label ?? preset.source}
                      </span>
                    </span>

                    <ChevronRight
                      size={16}
                      className="shrink-0 text-[var(--text-muted)]"
                    />
                  </button>
                ))}
              </div>
            </Section>
          </div>
        )}

        {/* Saved reports */}
        {activeTab === "saved" && (
          <Section
            title="Saved reports"
            description="Open a saved report to continue editing it, or remove reports you no longer need."
          >
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="search"
                  value={savedSearch}
                  onChange={(event) => setSavedSearch(event.target.value)}
                  placeholder="Search saved reports..."
                  className={`${inputClass} pl-9`}
                />
              </div>

              <button
                type="button"
                onClick={refreshSavedReports}
                className={buttonSecondary}
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>

            {savedReportsFiltered.length === 0 ? (
              <EmptyState
                icon={Bookmark}
                title={savedReports.length ? "No reports found" : "No saved reports yet"}
                description={
                  savedReports.length
                    ? "Try a different search."
                    : "Create a report and save it to access it here later."
                }
                action={
                  <button
                    type="button"
                    onClick={() => setActiveTab("builder")}
                    className={buttonSecondary}
                  >
                    Create a report
                  </button>
                }
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {savedReportsFiltered.map((saved) => (
                  <div
                    key={saved.id}
                    className="rounded-xl border border-[var(--border)] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold">
                          {saved.name}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {REPORT_SOURCES[saved.source]?.label ?? saved.source}
                        </p>
                      </div>

                      <Bookmark
                        size={16}
                        className="shrink-0 text-[var(--text-muted)]"
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
                      <span className="rounded-md bg-[var(--surface-muted)] px-2 py-1">
                        {(saved.definition?.fields ?? []).length} columns
                      </span>
                      <span className="rounded-md bg-[var(--surface-muted)] px-2 py-1">
                        {(saved.definition?.filters ?? []).length} conditions
                      </span>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => loadSavedReport(saved)}
                        className={`${buttonPrimary} flex-1`}
                      >
                        Open report
                      </button>

                      <button
                        type="button"
                        onClick={() => removeSavedReport(saved)}
                        aria-label={`Delete ${saved.name}`}
                        className={buttonSecondary}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        )}

        {/* Export history */}
        {activeTab === "history" && (
          <Section
            title="Export history"
            description="Review your recent report downloads, including their format, record count, and export time."
            action={
              <button
                type="button"
                onClick={refreshHistory}
                className={buttonSecondary}
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            }
          >
            {history.length === 0 ? (
              <EmptyState
                icon={Clock3}
                title="No export history"
                description="Your successful report exports will appear here."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-[var(--surface-muted)] text-xs text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Report</th>
                      <th className="px-4 py-3 font-semibold">Data source</th>
                      <th className="px-4 py-3 font-semibold">Format</th>
                      <th className="px-4 py-3 font-semibold">Records</th>
                      <th className="px-4 py-3 font-semibold">Exported at</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-t border-[var(--border-soft)]"
                      >
                        <td className="px-4 py-3 font-medium">
                          {entry.report_name}
                        </td>

                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {REPORT_SOURCES[entry.source]?.label ?? entry.source}
                        </td>

                        <td className="px-4 py-3 uppercase text-[var(--text-secondary)]">
                          {entry.export_format}
                        </td>

                        <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                          {entry.row_count}
                        </td>

                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {formatDateTime(entry.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        )}

        {/* Save dialog */}
        {showSaveDialog && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Save report</h2>
                  <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                    Give this report a name so you can find and reuse it later.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSaveDialog(false)}
                  className={iconButton}
                  aria-label="Close dialog"
                >
                  <X size={17} />
                </button>
              </div>

              <label className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                Report name
              </label>

              <input
                autoFocus
                value={saveName}
                onChange={(event) => setSaveName(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    saveName.trim() &&
                    !saving
                  ) {
                    saveCurrentReport();
                  }
                }}
                placeholder="e.g. Members in Chennai"
                className={inputClass}
              />

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSaveDialog(false)}
                  className={buttonSecondary}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={saving || !saveName.trim()}
                  onClick={saveCurrentReport}
                  className={buttonPrimary}
                >
                  {saving ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  Save report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
