
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  Info,
  MessageCircle,
  Plus,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";

import {
  createAnnouncement,
  getAnnouncementHistory,
  getCommunicationGroups,
  getCommunicationRecipients,
  markAnnouncementOpened,
} from "../../services/communications/communicationsService";

const inputClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-light)]";

const TEMPLATES = [
  {
    id: "blank",
    label: "Blank Message",
    description: "Start from scratch",
    title: "",
    message: "",
    icon: FileText,
  },
  {
    id: "sunday",
    label: "Sunday Service",
    description: "Weekly service reminder",
    title: "Sunday Service Reminder",
    message:
      "Dear Church Family,\n\nThis is a reminder about our Sunday Worship Service.\n\nDate: [Date]\nTime: [Time]\nVenue: [Venue]\n\nWe warmly invite you and your family to join us for a time of worship and fellowship.\n\nGod bless you!",
    icon: BellRing,
  },
  {
    id: "event",
    label: "Special Event",
    description: "Church events and programmes",
    title: "Special Event Reminder",
    message:
      "Dear Church Family,\n\nWe are delighted to invite you to our upcoming event!\n\nEvent: [Event Name]\nDate: [Date]\nTime: [Time]\nVenue: [Venue]\n\nPlease make plans to attend and be part of this special occasion.\n\nWe look forward to seeing you!",
    icon: MessageCircle,
  },
  {
    id: "convention",
    label: "Convention",
    description: "Convention and conference notices",
    title: "Convention Announcement",
    message:
      "Dear Church Family,\n\nWe are pleased to announce our upcoming convention.\n\nConvention: [Convention Name]\nDates: [Dates]\nVenue: [Venue]\n\nWe encourage everyone to participate and invite friends and family.\n\nFurther details will be shared soon. Please keep this programme in your prayers.",
    icon: Users,
  },
  {
    id: "action",
    label: "Call for Action",
    description: "Volunteering and participation",
    title: "Church Family – Important Request",
    message:
      "Dear Church Family,\n\nWe kindly request your participation and support for the following:\n\n[Describe the request or activity]\n\nDate: [Date]\nTime: [Time]\nContact: [Contact Details]\n\nYour support and involvement will be greatly appreciated.\n\nThank you, and God bless you!",
    icon: CheckCircle2,
  },
];

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Panel({ children, className = "" }) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] ${className}`}
    >
      {children}
    </section>
  );
}

function getAudienceLabel(announcement) {
  if (announcement.audience_type === "all") return "All active members";
  if (announcement.audience_type === "groups") return "Selected groups";
  if (announcement.audience_type === "members") return "Selected members";
  return "Custom audience";
}

export default function AnnouncementsTab() {
  const [groups, setGroups] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [composerOpen, setComposerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audienceType, setAudienceType] = useState("all");
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [activeTemplate, setActiveTemplate] = useState("blank");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [groupRows, recipientRows, announcementRows] =
        await Promise.all([
          getCommunicationGroups(),
          getCommunicationRecipients(),
          getAnnouncementHistory(),
        ]);

      setGroups(groupRows);
      setRecipients(recipientRows);
      setHistory(announcementRows);
    } catch (err) {
      setError(err.message || "Unable to load Communications data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const targetedRecipients = useMemo(() => {
    if (audienceType === "all") return recipients;

    if (audienceType === "members") {
      const selected = new Set(selectedMemberIds);
      return recipients.filter((person) => selected.has(person.id));
    }

    const selected = new Set(selectedGroupIds);

    return recipients.filter((person) =>
      (person.groups ?? []).some((group) => selected.has(group.id)),
    );
  }, [
    recipients,
    audienceType,
    selectedGroupIds,
    selectedMemberIds,
  ]);

  const recipientsWithPhone = targetedRecipients.filter(
    (person) => person.whatsapp_phone,
  );

  const filteredMembers = useMemo(() => {
    const query = memberSearch.trim().toLowerCase();

    if (!query) return recipients;

    return recipients.filter((person) => {
      const searchable = [
        person.name,
        person.membership_number,
        person.phone_number,
        person.whatsapp_phone,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [recipients, memberSearch]);

  function toggleGroup(id) {
    setSelectedGroupIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  function toggleMember(id) {
    setSelectedMemberIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  function selectAllFilteredMembers() {
    const filteredIds = filteredMembers.map((person) => person.id);

    setSelectedMemberIds((current) => [
      ...new Set([...current, ...filteredIds]),
    ]);
  }

  function clearSelectedMembers() {
    setSelectedMemberIds([]);
  }

  function chooseTemplate(template) {
    setActiveTemplate(template.id);
    setTitle(template.title);
    setMessage(template.message);
  }

  function resetComposer() {
    setTitle("");
    setMessage("");
    setAudienceType("all");
    setSelectedGroupIds([]);
    setSelectedMemberIds([]);
    setMemberSearch("");
    setActiveTemplate("blank");
    setComposerOpen(false);
    setPreviewOpen(false);
  }

  async function saveAnnouncement() {
    setError("");
    setNotice("");

    if (!title.trim() || !message.trim()) {
      setError("Enter both an announcement title and a message.");
      return;
    }

    if (audienceType === "groups" && selectedGroupIds.length === 0) {
      setError("Select at least one fellowship or group.");
      return;
    }

    if (audienceType === "members" && selectedMemberIds.length === 0) {
      setError("Select at least one member.");
      return;
    }

    setSaving(true);

    try {
      const created = await createAnnouncement({
        title,
        message,
        audienceType,
        groupIds: selectedGroupIds,
        memberIds: selectedMemberIds,
      });

      setSelectedAnnouncement(created);
      setHistory((current) => [created, ...current]);

      setNotice(
        "Announcement saved successfully. WhatsApp delivery is not configured yet.",
      );

      resetComposer();
    } catch (err) {
      setError(err.message || "Unable to save the announcement.");
    } finally {
      setSaving(false);
    }
  }

  function recipientsForAnnouncement(announcement) {
    if (!announcement) return [];

    if (announcement.audience_type === "all") {
      return recipients;
    }

    if (announcement.audience_type === "members") {
      const ids = new Set(announcement.audience_member_ids ?? []);
      return recipients.filter((person) => ids.has(person.id));
    }

    const ids = new Set(announcement.audience_group_ids ?? []);

    return recipients.filter((person) =>
      (person.groups ?? []).some((group) => ids.has(group.id)),
    );
  }

  async function viewAudience(announcement) {
    setSelectedAnnouncement(announcement);
    setError("");
    setNotice("");

    try {
      await markAnnouncementOpened(announcement.id);
    } catch (err) {
      setError(err.message || "Could not update announcement status.");
    }
  }

  const savedAudience = recipientsForAnnouncement(selectedAnnouncement);

  return (
    <div className="space-y-6">
      {/* WhatsApp integration status */}
      <Panel>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
            <MessageCircle size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                WhatsApp Business
              </h3>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Not connected
              </span>
            </div>

            <p className="mt-1 text-sm leading-5 text-[var(--text-secondary)]">
              Connect the church's WhatsApp Business account to send
              announcements directly to members.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-muted)]">
            <Clock3 size={14} />
            Setup pending
          </div>
        </div>

        <div className="border-t border-[var(--border-soft)] bg-[var(--surface-subtle)] px-5 py-3">
          <p className="flex items-start gap-2 text-xs leading-5 text-[var(--text-muted)]">
            <Info size={14} className="mt-0.5 shrink-0" />
            Messages can be composed and saved now. No WhatsApp messages will
            be sent until the Business Platform is configured.
          </p>
        </div>
      </Panel>

      {/* Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Announcements
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create messages and choose their intended recipients.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError("");
            setNotice("");
            setComposerOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 py-3 text-sm font-semibold text-[var(--background)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
        >
          <Plus size={17} />
          New Announcement
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/5 px-4 py-3 text-sm text-[var(--danger)]"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[var(--success)]/30 bg-[var(--success)]/5 px-4 py-3 text-sm text-[var(--success)]"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          {notice}
        </div>
      )}

      {/* Audience preview */}
      {selectedAnnouncement && (
        <Panel>
          <div className="flex flex-col gap-3 border-b border-[var(--border)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Intended audience
              </p>

              <h3 className="mt-1 font-bold text-[var(--text-primary)]">
                {selectedAnnouncement.title}
              </h3>

              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {savedAudience.length} members ·{" "}
                {savedAudience.filter((person) => person.whatsapp_phone).length}{" "}
                with WhatsApp numbers
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedAnnouncement(null)}
              className="self-start rounded-lg border border-[var(--border)] p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)]"
              aria-label="Close audience"
            >
              <X size={16} />
            </button>
          </div>

          {savedAudience.length === 0 ? (
            <p className="p-5 text-sm text-[var(--text-muted)]">
              No members match this audience.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-soft)]">
              {savedAudience.map((person) => (
                <div
                  key={person.id}
                  className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {person.name}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Membership No. {person.membership_number || "—"} ·{" "}
                      {person.phone_number || "No phone recorded"}
                    </p>
                  </div>

                  <span className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-muted)]">
                    <MessageCircle size={13} />
                    {person.whatsapp_phone
                      ? "Number available"
                      : "No WhatsApp number"}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3">
            <p className="text-xs leading-5 text-[var(--text-muted)]">
              This is the intended recipient list only. Messages have not been
              sent or delivered.
            </p>
          </div>
        </Panel>
      )}

      {/* History */}
      <Panel>
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="rounded-xl bg-[var(--surface-subtle)] p-2 text-[var(--text-secondary)]">
            <BellRing size={18} />
          </div>

          <div>
            <h3 className="font-bold text-[var(--text-primary)]">
              Message History
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Previously saved announcements
            </p>
          </div>

          <span className="ml-auto rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
            {history.length}
          </span>
        </div>

        {loading ? (
          <p className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
            Loading announcements...
          </p>
        ) : history.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-muted)]">
              <BellRing size={21} />
            </div>
            <p className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
              No announcements yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Your saved announcements will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-soft)]">
            {history.map((item) => {
              const count = recipientsForAnnouncement(item).length;

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[var(--surface-subtle)] sm:flex-row sm:items-center"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                    <MessageCircle size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </p>
                    <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-[var(--text-secondary)]">
                      {item.message}
                    </p>
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      {formatDate(item.created_at)} ·{" "}
                      {getAudienceLabel(item)} · {count} recipients
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => viewAudience(item)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-subtle)]"
                  >
                    <Users size={15} />
                    View audience
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {/* Composer */}
      {composerOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/45 p-3 pt-5 backdrop-blur-[2px] sm:p-6">
          <section className="my-auto flex max-h-[94vh] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
            <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Compose Announcement
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Choose a template, customise your message, and select an audience.
                </p>
              </div>

              <button
                type="button"
                onClick={resetComposer}
                className="rounded-lg p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)]"
                aria-label="Close composer"
              >
                <X size={18} />
              </button>
            </header>

            <div className="space-y-6 overflow-y-auto p-5">
              {/* Templates */}
              <section className="space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Quick templates
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Choose a starting point. You can edit everything afterwards.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {TEMPLATES.map((template) => {
                    const Icon = template.icon;
                    const active = activeTemplate === template.id;

                    return (
                      <button
                        key={template.id}
                        type="button"
                        onClick={() => chooseTemplate(template)}
                        aria-pressed={active}
                        className={`flex min-w-0 flex-col items-start gap-2 rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-light)]"
                            : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <Icon
                            size={17}
                            className={
                              active
                                ? "text-[var(--accent-dark)]"
                                : "text-[var(--text-secondary)]"
                            }
                          />
                          {active && (
                            <Check
                              size={15}
                              className="text-[var(--accent-dark)]"
                            />
                          )}
                        </div>

                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {template.label}
                        </span>
                        <span className="text-[11px] leading-4 text-[var(--text-muted)]">
                          {template.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Message fields */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Message content
                  </h3>
                  <span className="text-xs text-[var(--text-muted)]">
                    Editable
                  </span>
                </div>

                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-[var(--text-secondary)]">
                    Announcement Title
                  </span>
                  <input
                    className={inputClass}
                    value={title}
                    onChange={(event) => {
                      setTitle(event.target.value);
                      setActiveTemplate("");
                    }}
                    placeholder="e.g. Sunday Service Reminder"
                    maxLength={180}
                  />
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-[var(--text-secondary)]">
                    Message
                  </span>
                  <textarea
                    className={`${inputClass} min-h-[180px] resize-y leading-6`}
                    value={message}
                    onChange={(event) => {
                      setMessage(event.target.value);
                      setActiveTemplate("");
                    }}
                    placeholder={"Dear Church Family,\n\nWrite your announcement here..."}
                  />
                </label>
              </section>

              {/* Audience selection */}
              <section className="space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Choose recipients
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Select who this announcement is intended for.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    {
                      id: "all",
                      label: "All Members",
                      description: "Entire active directory",
                      icon: Users,
                    },
                    {
                      id: "groups",
                      label: "Fellowships & Groups",
                      description: "Select group memberships",
                      icon: BellRing,
                    },
                    {
                      id: "members",
                      label: "Select Members",
                      description: "Choose individuals",
                      icon: CheckCircle2,
                    },
                  ].map((option) => {
                    const Icon = option.icon;
                    const active = audienceType === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setAudienceType(option.id)}
                        aria-pressed={active}
                        className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-light)]"
                            : "border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <Icon
                          size={18}
                          className={`mt-0.5 shrink-0 ${
                            active
                              ? "text-[var(--accent-dark)]"
                              : "text-[var(--text-muted)]"
                          }`}
                        />

                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-[var(--text-primary)]">
                            {option.label}
                          </span>
                          <span className="mt-1 block text-[11px] leading-4 text-[var(--text-muted)]">
                            {option.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Group selection */}
                {audienceType === "groups" && (
                  <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                    <div className="border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3">
                      <p className="text-xs font-semibold text-[var(--text-secondary)]">
                        Select one or more fellowships or groups
                      </p>
                    </div>

                    {groups.length === 0 ? (
                      <p className="p-4 text-sm text-[var(--text-muted)]">
                        No active groups are available.
                      </p>
                    ) : (
                      <div className="max-h-[240px] overflow-y-auto divide-y divide-[var(--border-soft)]">
                        {groups.map((group) => {
                          const count = recipients.filter((person) =>
                            (person.groups ?? []).some(
                              (item) => item.id === group.id,
                            ),
                          ).length;

                          return (
                            <label
                              key={group.id}
                              className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-[var(--surface-subtle)]"
                            >
                              <input
                                type="checkbox"
                                checked={selectedGroupIds.includes(group.id)}
                                onChange={() => toggleGroup(group.id)}
                                className="h-4 w-4 accent-[var(--text-primary)]"
                              />
                              <span className="min-w-0 flex-1 text-sm font-medium text-[var(--text-primary)]">
                                {group.name}
                              </span>
                              <span className="text-xs text-[var(--text-muted)]">
                                {count} members
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Individual member selection */}
                {audienceType === "members" && (
                  <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                    <div className="space-y-3 border-b border-[var(--border)] bg-[var(--surface-subtle)] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--text-secondary)]">
                          Select individual members
                        </p>

                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {selectedMemberIds.length} selected
                        </span>
                      </div>

                      <div className="relative">
                        <Search
                          size={16}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                        />
                        <input
                          value={memberSearch}
                          onChange={(event) =>
                            setMemberSearch(event.target.value)
                          }
                          placeholder="Search name, membership number or phone..."
                          className={`${inputClass} pl-9`}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={selectAllFilteredMembers}
                          className="text-xs font-semibold text-[var(--text-primary)] underline-offset-4 hover:underline"
                        >
                          Select visible members
                        </button>

                        <button
                          type="button"
                          onClick={clearSelectedMembers}
                          className="text-xs font-semibold text-[var(--text-muted)] underline-offset-4 hover:underline"
                        >
                          Clear selection
                        </button>
                      </div>
                    </div>

                    <div className="max-h-[280px] overflow-y-auto divide-y divide-[var(--border-soft)]">
                      {filteredMembers.length === 0 ? (
                        <p className="p-5 text-center text-sm text-[var(--text-muted)]">
                          No members found.
                        </p>
                      ) : (
                        filteredMembers.map((person) => {
                          const checked = selectedMemberIds.includes(person.id);

                          return (
                            <label
                              key={person.id}
                              className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-[var(--surface-subtle)]"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleMember(person.id)}
                                className="h-4 w-4 shrink-0 accent-[var(--text-primary)]"
                              />

                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
                                  {person.name}
                                </span>
                                <span className="mt-1 block truncate text-xs text-[var(--text-muted)]">
                                  {person.membership_number
                                    ? `Membership No. ${person.membership_number}`
                                    : "No membership number"}
                                  {" · "}
                                  {person.phone_number || "No phone recorded"}
                                </span>
                              </span>

                              {person.whatsapp_phone ? (
                                <MessageCircle
                                  size={15}
                                  className="shrink-0 text-[var(--text-muted)]"
                                />
                              ) : (
                                <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                                  No number
                                </span>
                              )}
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </section>

              {/* Summary */}
              <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)]">
                    <Users size={16} />
                    Recipient Summary
                  </span>
                  <span className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                    {targetedRecipients.length} members
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
                      {recipientsWithPhone.length}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      With WhatsApp numbers
                    </p>
                  </div>

                  <div>
                    <p className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
                      {targetedRecipients.length - recipientsWithPhone.length}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Without WhatsApp numbers
                    </p>
                  </div>
                </div>
              </section>

              <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] px-4 py-3">
                <Info
                  size={15}
                  className="mt-0.5 shrink-0 text-[var(--text-muted)]"
                />
                <p className="text-xs leading-5 text-[var(--text-muted)]">
                  Saving stores the announcement and its intended audience.
                  WhatsApp delivery will be enabled after the Business Platform
                  is connected.
                </p>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] px-5 py-4">
              <button
                type="button"
                onClick={resetComposer}
                className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-subtle)]"
              >
                <Eye size={15} />
                Preview
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={saveAnnouncement}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--background)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={15} />
                {saving ? "Saving..." : "Save Announcement"}
              </button>
            </footer>

            {/* Preview modal */}
            {previewOpen && (
              <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
                <section className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
                  <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                    <div>
                      <h3 className="font-bold text-[var(--text-primary)]">
                        Announcement Preview
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Review your message before saving
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewOpen(false)}
                      className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
                      aria-label="Close preview"
                    >
                      <X size={17} />
                    </button>
                  </header>

                  <div className="space-y-4 p-5">
                    <h4 className="font-bold text-[var(--text-primary)]">
                      {title || "Untitled announcement"}
                    </h4>

                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                      <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--text-primary)]">
                        {message || "Your message will appear here."}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>
                        {audienceType === "all"
                          ? "All active members"
                          : audienceType === "groups"
                            ? "Selected fellowships and groups"
                            : "Individually selected members"}
                      </span>
                      <span>{targetedRecipients.length} recipients</span>
                    </div>
                  </div>

                  <footer className="flex justify-end border-t border-[var(--border)] p-4">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(false)}
                      className="rounded-xl bg-[var(--text-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--background)] hover:opacity-85"
                    >
                      Back to editing
                    </button>
                  </footer>
                </section>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
