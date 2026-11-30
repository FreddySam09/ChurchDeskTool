import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { createPortal } from "react-dom";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  GitBranch,
  History,
  Mail,
  MapPin,
  Network,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Users,
  UserCog,
  UserRound,
  X,
} from "lucide-react";

import {
  changeMembershipHead,
  convertBranchToIndependent,
  getMembershipDetails,
  recordMemberRelationship,
} from "../../services/membershipService";

import { useAuth } from "../auth/AuthContext";
import MembershipHistory from "./MembershipHistory";
import AddMemberModal from "./AddMemberModal";
import EditMembershipModal from "./EditMembershipModal";
import CreateBranchFromMemberModal from "./CreateBranchFromMemberModal";
import { getMembershipHeadPhotoUrl } from "../../services/membership/membershipPhotoService";
import MembershipStructure from "./MembershipStructure";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#E5E4DF] dark:border-transparent bg-white dark:bg-[#1C1C1C] px-3.5 py-3 text-[13px] text-[#20211F] dark:text-[#F1F1EC] outline-none transition placeholder:text-[#A09F98] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10";

function formatDate(value) {
  if (!value) return "Not recorded";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function StatusBadge({ status }) {
  const styles = {
    Active: "border border-emerald-800/20 dark:border-emerald-300/20 bg-[#E7F1E9] dark:bg-[#173B2B] text-[#14532D] dark:text-[#86EFAC] membership-active-status",
    Inactive: "bg-[#EFEEE9] dark:bg-[#30312D] text-[#77766F] dark:text-[#A6A69E]",
    Deceased: "bg-[#F5E9E6] dark:bg-[#402A27] text-[#A65C50] dark:text-[#F0A69B]",
    Transferred: "bg-[#F4EEDF] dark:bg-[#3C3524] text-[#98783B] dark:text-[#E5C77D]",
    Closed: "bg-[#F5E9E6] dark:bg-[#402A27] text-[#A65C50] dark:text-[#F0A69B]",
    "Left Church": "bg-[#F4EEDF] dark:bg-[#3C3524] text-[#98783B] dark:text-[#E5C77D]",
    Removed: "bg-[#F5E9E6] dark:bg-[#402A27] text-[#A65C50] dark:text-[#F0A69B]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
        styles[status] || "bg-[#EFEEE9] dark:bg-[#30312D] text-[#77766F] dark:text-[#A6A69E]"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {status || "Unknown"}
    </span>
  );
}

function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.3px] text-[#292A26] dark:text-[#F1F1EC]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-[12px] leading-5 text-[#85857E] dark:text-[#A5A59D]">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function Panel({ children, className = "" }) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#1C1C1C] ${className}`}
    >
      {children}
    </section>
  );
}

function DetailItem({ icon: Icon, label, value, onClick }) {
  const content = (
    <>
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1F0EC] dark:bg-[#2A2A2A] text-[#777970] dark:text-[#A5A59D]">
        <Icon size={15} strokeWidth={1.7} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium text-[#929189] dark:text-[#A5A59D]">
          {label}
        </span>
        <span className="mt-1 block break-words text-[13px] font-medium leading-[1.55] text-[#383933] dark:text-[#E1E1DA]">
          {value || "Not recorded"}
        </span>
      </span>
      {onClick && (
        <ArrowUpRight
          size={14}
          className="mt-1 shrink-0 text-[#A09F98] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-dark)]"
        />
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group flex w-full min-w-0 items-start gap-3 rounded-xl p-2.5 text-left transition hover:bg-[#F8F7F4] dark:hover:bg-[#2A2A2A]"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl p-2.5">
      {content}
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  disabled = false,
  primary = false,
  type = "button",
  className = "",
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-[12px] font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
        primary
          ? "border-[var(--accent)] bg-[var(--accent)] text-white hover:brightness-[0.96]"
          : "border-[#E5E4DE] dark:border-transparent bg-white dark:bg-[#242424] text-[#55564F] dark:text-[#D0D0C8] hover:border-[#D7D6CF] dark:hover:border-[#55564F] hover:bg-[#F8F7F4] dark:hover:bg-[#2A2A2A]"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function IconButton({ children, onClick, label, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#242424] text-[#686960] dark:text-[#C4C5BC] transition hover:border-[#D7D6CF] dark:hover:border-[#55564F] hover:bg-[#F8F7F4] dark:hover:bg-[#2A2A2A] hover:text-[#292A26] dark:hover:text-[#F1F1EC] disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function PersonRow({ member, membershipRowId }) {
  const navigate = useNavigate();

  function openMember() {
    navigate(`/members/${member.id}`, {
      state: {
        returnTo: `/memberships/${membershipRowId}`,
      },
    });
  }

  return (
    <button
      type="button"
      onClick={openMember}
      className="group flex w-full min-w-0 items-center gap-3 rounded-xl px-2.5 py-3 text-left transition hover:bg-[#F8F7F4] dark:hover:bg-[#2A2A2A]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E8E7E1] dark:border-transparent bg-[#F0EFEB] dark:bg-[#2A2A2A] text-[13px] font-semibold text-[#686960] dark:text-[#C4C5BC]">
        {(member.name || "?").trim().charAt(0).toUpperCase()}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate text-[13px] font-semibold text-[#30312C] dark:text-[#E8E8E1]">
            {member.name || "Unnamed member"}
          </span>
          {member.is_head && (
            <span className="rounded-md bg-[var(--accent-light)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-dark)]">
              Head
            </span>
          )}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-[#85857E] dark:text-[#A5A59D]">
          {member.relationship_to_head || "Member"}
          {member.marital_status && (
            <>
              <span className="text-[#C4C3BC] dark:text-[#77786F]">·</span>
              {member.marital_status}
            </>
          )}
        </span>
      </span>

      <span className="flex shrink-0 items-center gap-2">
        <StatusBadge status={member.status} />
        <ChevronRight
          size={15}
          className="text-[#B5B4AD] dark:text-[#85867D] transition group-hover:translate-x-0.5 group-hover:text-[#686960] dark:group-hover:text-[#C4C5BC]"
        />
      </span>
    </button>
  );
}

function Dialog({ title, onClose, children, wide = false }) {
  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-[#24251F]/35 dark:bg-[#080908]/70 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="membership-dialog-title"
        className={`my-auto w-full ${
          wide ? "max-w-2xl" : "max-w-lg"
        } overflow-hidden rounded-xl border border-white/70 dark:border-transparent bg-[#FCFBF9]/95 dark:bg-[#1C1C1C]/95 shadow-[0_12px_32px_rgba(25,25,20,0.16)] backdrop-blur-xl`}
      >
        <header className="flex items-center justify-between gap-3 border-b border-[#EAE9E3] dark:border-transparent px-5 py-4 sm:px-6">
          <h2
            id="membership-dialog-title"
            className="text-[16px] font-semibold tracking-[-0.3px] text-[#292A26] dark:text-[#F1F1EC]"
          >
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </header>
        <div className="p-5 sm:p-6">{children}</div>
      </section>
    </div>,
    document.body,
  );
}

function SideDrawer({ title, subtitle, onClose, children }) {
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    };
  }, []);

  const handleClose = () => {
    if (closing) return;

    setClosing(true);
    closeTimer.current = setTimeout(() => {
      onClose();
    }, 260);
  };

  return createPortal(
    <>
      <style>
        {`
          @keyframes membership-drawer-overlay-in {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes membership-drawer-overlay-out {
            from { opacity: 1; }
            to { opacity: 0; }
          }

          @keyframes membership-drawer-panel-in {
            from { transform: translateX(36px); opacity: 0.65; }
            to { transform: translateX(0); opacity: 1; }
          }

          @keyframes membership-drawer-panel-out {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(36px); opacity: 0.65; }
          }

          .membership-drawer-overlay {
            animation: membership-drawer-overlay-in 260ms ease-out both;
          }

          .membership-drawer-overlay.closing {
            animation: membership-drawer-overlay-out 240ms ease-in both;
          }

          .membership-drawer-panel {
            animation: membership-drawer-panel-in 300ms cubic-bezier(.22, 1, .36, 1) both;
            will-change: transform, opacity;
          }

          .membership-drawer-panel.closing {
            animation: membership-drawer-panel-out 240ms cubic-bezier(.4, 0, 1, 1) both;
          }

          @media (prefers-reduced-motion: reduce) {
            .membership-drawer-overlay,
            .membership-drawer-overlay.closing,
            .membership-drawer-panel,
            .membership-drawer-panel.closing {
              animation-duration: 1ms;
            }
          }
        `}
      </style>

      <div
        className={`membership-drawer-overlay fixed inset-0 z-[9998] flex justify-end bg-[#24251F]/30 backdrop-blur-[2px] dark:bg-[#080908]/70 ${
          closing ? "closing" : ""
        }`}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) handleClose();
        }}
      >
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`membership-drawer-panel flex h-full w-full max-w-[600px] flex-col border-l border-white/70 bg-[#F7F6F2]/95 shadow-[-10px_0_30px_rgba(30,30,24,0.10)] backdrop-blur-xl dark:border-transparent dark:bg-[#1C1C1C]/95 ${
            closing ? "closing" : ""
          }`}
        >
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E7E6E0] bg-white/75 px-5 py-5 dark:border-transparent dark:bg-[#242424]/75 sm:px-7">
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.3px] text-[#292A26] dark:text-[#F1F1EC]">
                {title}
              </h2>

              {subtitle && (
                <p className="mt-1 text-[12px] leading-5 text-[#85857E] dark:text-[#A5A59D]">
                  {subtitle}
                </p>
              )}
            </div>

            <IconButton label="Close panel" onClick={handleClose}>
              <X size={16} />
            </IconButton>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            {children}
          </div>
        </aside>
      </div>
    </>,
    document.body,
  );
}

function MetaItem({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-[#77786F] dark:text-[#A5A59D]">
      <Icon size={14} strokeWidth={1.7} className="text-[#999990] dark:text-[#A5A59D]" />
      {children}
    </span>
  );
}

export default function MembershipDetailsPage() {
  const { membershipRowId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const branchId = searchParams.get("branchId");

  const { role, permissions } = useAuth();

  const isFellowshipLeader = role === "Fellowship Leader";
  const canManageMembership =
    !isFellowshipLeader && permissions.canWrite("membership");

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [editMembershipOpen, setEditMembershipOpen] = useState(false);
  const [drawer, setDrawer] = useState(null);

  const [relationshipOpen, setRelationshipOpen] = useState(false);
  const [savingRelationship, setSavingRelationship] = useState(false);
  const [relationshipError, setRelationshipError] = useState("");

  const [changeHeadOpen, setChangeHeadOpen] = useState(false);
  const [savingHeadChange, setSavingHeadChange] = useState(false);
  const [headChangeError, setHeadChangeError] = useState("");

  const [createBranchOpen, setCreateBranchOpen] = useState(false);
  const [convertBranchOpen, setConvertBranchOpen] = useState(false);
  const [conversionReason, setConversionReason] = useState("");
  const [convertingBranch, setConvertingBranch] = useState(false);
  const [conversionError, setConversionError] = useState("");

  const [relationshipForm, setRelationshipForm] = useState({
    member_id: "",
    related_member_id: "",
    relationship_type: "Spouse",
    date_of_marriage: "",
    notes: "",
  });

  const [newHeadId, setNewHeadId] = useState("");
  const [headReason, setHeadReason] = useState("");

  const loadDetails = useCallback(async () => {
    if (!membershipRowId) {
      setError("Membership record ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await getMembershipDetails(membershipRowId, branchId);
      setDetails(result);
    } catch (err) {
      setError(err.message || "Unable to load this membership.");
    } finally {
      setLoading(false);
    }
  }, [membershipRowId, branchId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const membership = details?.membership;
  const isBranchView = Boolean(details?.isBranchView);
  const selectedBranch = details?.selectedBranch || null;
  const head = details?.head || null;
  const members = details?.members || [];
  const branches = details?.branches || [];
  const relationships = details?.relationships || [];

  const allMembers = members.length
    ? members
    : head
      ? [{ ...head, is_head: true, branch_id: null }]
      : [];

  const people = details?.people || allMembers;

  const mainMembers =
    details?.mainMembers || members.filter((member) => !member.branch_id);

  const displayedRelationships =
    details?.displayedRelationships || relationships;

  const branchDisplayNumber = `${
    membership?.membership_number || "—"
  }${selectedBranch?.suffix || ""}`;

  const allBranches = details?.allBranches || branches;

  const address = [
    membership?.door_number,
    membership?.floor_number,
    membership?.apartment_name,
    membership?.block_number,
    membership?.street_name,
    membership?.area,
    membership?.city,
    membership?.pincode,
  ]
    .filter(
      (part) =>
        part !== null && part !== undefined && String(part).trim() !== "",
    )
    .join(", ");

  const eligibleHeads = useMemo(
    () =>
      allMembers.filter(
        (member) =>
          !member.branch_id && member.id !== membership?.head_member_id,
      ),
    [allMembers, membership?.head_member_id],
  );

  const membershipHeadName =
    details?.membershipHead?.name ||
    (membership?.head_member_id === head?.id ? head?.name : null);

  function navigateBack() {
    if (!isBranchView) {
      navigate("/membership");
      return;
    }

    if (location.state?.from === "membership-details") {
      navigate(location.state.parentPath);
      return;
    }

    navigate("/membership");
  }

  function navigateToAddress() {
    const mapsLink = membership?.google_maps_link?.trim();

    if (!mapsLink) {
      window.alert(
        "Google Maps link has not been provided for this membership.",
      );
      return;
    }

    try {
      const url = new URL(mapsLink);

      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("Invalid URL protocol");
      }

      window.open(url.href, "_blank", "noopener,noreferrer");
    } catch {
      window.alert("The Google Maps link for this membership is invalid.");
    }
  }

  async function handleSaveRelationship(event) {
    event.preventDefault();
    if (!canManageMembership) return;

    setRelationshipError("");

    if (!relationshipForm.member_id || !relationshipForm.related_member_id) {
      setRelationshipError("Select both people.");
      return;
    }

    if (relationshipForm.member_id === relationshipForm.related_member_id) {
      setRelationshipError("Choose two different people.");
      return;
    }

    if (
      relationshipForm.relationship_type === "Spouse" &&
      !relationshipForm.date_of_marriage
    ) {
      setRelationshipError("Enter the wedding date.");
      return;
    }

    setSavingRelationship(true);

    try {
      await recordMemberRelationship({
        memberId: relationshipForm.member_id,
        relatedMemberId: relationshipForm.related_member_id,
        relationshipType: relationshipForm.relationship_type,
        dateOfMarriage: relationshipForm.date_of_marriage || null,
        notes: relationshipForm.notes.trim() || null,
      });

      setRelationshipOpen(false);
      setRelationshipForm({
        member_id: "",
        related_member_id: "",
        relationship_type: "Spouse",
        date_of_marriage: "",
        notes: "",
      });

      await loadDetails();
    } catch (err) {
      setRelationshipError(err.message || "Could not save relationship.");
    } finally {
      setSavingRelationship(false);
    }
  }

  async function handleChangeHead(event) {
    event.preventDefault();
    if (!canManageMembership) return;

    setHeadChangeError("");

    if (!newHeadId) {
      setHeadChangeError("Select the new head.");
      return;
    }

    setSavingHeadChange(true);

    try {
      await changeMembershipHead({
        membershipRowId,
        newHeadMemberId: newHeadId,
        reason: headReason.trim() || null,
      });

      setChangeHeadOpen(false);
      setNewHeadId("");
      setHeadReason("");
      await loadDetails();
    } catch (err) {
      setHeadChangeError(err.message || "Could not change membership head.");
    } finally {
      setSavingHeadChange(false);
    }
  }

  async function handleConvertBranch(event) {
    event.preventDefault();
    if (!canManageMembership) return;

    setConversionError("");

    if (!selectedBranch?.id) {
      setConversionError("The branch record could not be identified.");
      return;
    }

    setConvertingBranch(true);

    try {
      const result = await convertBranchToIndependent({
        branchId: selectedBranch.id,
        reason: conversionReason.trim() || null,
      });

      if (!result?.membership_row_id) {
        throw new Error(
          "The conversion completed without returning the new membership ID.",
        );
      }

      navigate(`/memberships/${result.membership_row_id}`, {
        replace: true,
      });
    } catch (err) {
      setConversionError(err.message || "Could not convert this branch.");
    } finally {
      setConvertingBranch(false);
    }
  }

  if (isFellowshipLeader) {
    return (
      <section className="rounded-xl border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#1C1C1C] p-6 shadow-none">
        <h1 className="text-[20px] font-semibold text-[#292A26] dark:text-[#F1F1EC]">
          Membership profile unavailable
        </h1>
        <p className="mt-2 text-[13px] leading-6 text-[#777773] dark:text-[#A5A59D]">
          Fellowship Leaders do not have access to household membership
          profiles. You can view assigned members through the Members directory.
        </p>
        <ActionButton primary onClick={() => navigate("/members")} className="mt-4">
          Open Members
        </ActionButton>
      </section>
    );
  }

  if (loading && !details) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center text-[13px] text-[#777773] dark:text-[#A5A59D]">
        <RefreshCw className="mr-2 animate-spin" size={15} />
        Loading membership profile...
      </div>
    );
  }

  if (error && !details) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#1C1C1C] p-6 shadow-none">
        <h1 className="text-lg font-semibold text-[#292A26] dark:text-[#F1F1EC]">
          Could not open membership
        </h1>
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <ActionButton onClick={() => navigate("/membership")}>
            <ArrowLeft size={15} />
            Back to memberships
          </ActionButton>
          <ActionButton onClick={loadDetails}>
            <RefreshCw size={15} />
            Retry
          </ActionButton>
        </div>
      </div>
    );
  }

  if (!details || !membership) return null;

  const photoUrl = getMembershipHeadPhotoUrl(membership.head_photo_path);
  const displayName = isBranchView
    ? selectedBranch?.branch_name || `Branch ${selectedBranch?.suffix || ""}`
    : head?.name || "Membership profile";

  const memberCount = allMembers.length;

  return (
    <div
      className="membership-details-page relative mx-auto w-full max-w-[1500px] pb-8"
    >
      <style>{`
  html[data-mode="dark"] .membership-active-status {
    color: #86EFAC !important;
  }

  html:not([data-mode="dark"]) .membership-active-status {
    color: #14532D !important;
  }
`}</style>

      <button
        type="button"
        onClick={navigateBack}
        className="mb-4 inline-flex items-center gap-2 rounded-lg py-1.5 pr-2 text-[12px] font-medium text-[#77786F] dark:text-[#A5A59D] transition hover:text-[#292A26] dark:hover:text-[#F1F1EC]"
      >
        <ArrowLeft size={14} />
        {isBranchView && location.state?.from === "membership-details"
          ? "Back to parent membership"
          : "Back to memberships"}
      </button>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-[12px] text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {!canManageMembership && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#E7E6E0] dark:border-transparent bg-white/65 dark:bg-[#242424] px-4 py-3">
          <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A5A49B] dark:bg-[#77786F]" />
          <p className="text-[12px] leading-5 text-[#77786F] dark:text-[#A5A59D]">
            Read-only view. Membership details, member assignments, family
            relationships, and structure cannot be changed with your current
            permissions.
          </p>
        </div>
      )}

      {/* Profile header */}
      <Panel className="mb-5 overflow-hidden">
        <div className="relative">
          <div className="relative grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-8 lg:p-6">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-[#E3E1DA] dark:border-transparent bg-[#EAE9E5] dark:bg-[#2A2A2A] sm:w-[250px] lg:w-[280px]">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={`Head of membership: ${head?.name || "Unknown"}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#EAE9E5,#F5F4F0)] dark:bg-[#2A2A2A] text-[#929189] dark:text-[#A5A59D]">
                    <UserRound size={42} strokeWidth={1.25} />
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/[0.04]" />
              </div>

              <div className="min-w-0 flex-1 py-1">
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <StatusBadge status={membership.membership_status} />
                  {!isBranchView && (
                    <span className="text-[11px] font-medium text-[#77786F] dark:text-[#A5A59D]">
                      Head of membership
                    </span>
                  )}
                  {isBranchView && (
                    <span className="text-[11px] font-medium text-[#8B7954] dark:text-[#D8C28D]">
                      Branch membership
                    </span>
                  )}
                </div>

                <h1 className="break-words text-[25px] font-semibold leading-[1.15] tracking-[-0.9px] text-[#292A26] dark:text-[#F1F1EC] sm:text-[30px] lg:text-[34px]">
                  {displayName}
                </h1>

                <div className="mt-3 inline-flex max-w-full flex-col rounded-lg border border-[var(--accent)]/20 bg-[var(--accent-light)] px-4 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#77786F] dark:text-[#A5A59D]">
                    Membership No.
                  </span>
                  <span className="mt-0.5 break-all text-[20px] font-bold leading-tight tracking-[-0.5px] text-[var(--accent-dark)] sm:text-[22px]">
                    {isBranchView
                      ? branchDisplayNumber
                      : membership.membership_number || "Not assigned"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E8E7E1]/80 dark:border-transparent pt-3">
                  <MetaItem icon={Users}>
                    {memberCount} {memberCount === 1 ? "member" : "members"}
                  </MetaItem>
                  {membership.year_joined && (
                    <MetaItem icon={CalendarDays}>
                      Joined {membership.year_joined}
                    </MetaItem>
                  )}
                  {membership.area && (
                    <MetaItem icon={MapPin}>{membership.area}</MetaItem>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#E8E7E1]/80 dark:border-transparent pt-4 lg:justify-end lg:border-0 lg:pt-0">
              <IconButton
                label="Refresh membership"
                onClick={loadDetails}
                disabled={loading}
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
              </IconButton>

              {!isBranchView && (
                <ActionButton onClick={navigateToAddress}>
                  <MapPin size={14} />
                  Navigate
                </ActionButton>
              )}

              {canManageMembership && !isBranchView && (
                <>
                  <ActionButton onClick={() => setEditMembershipOpen(true)}>
                    <Pencil size={13} />
                    Edit
                  </ActionButton>
                  <ActionButton primary onClick={() => setAddMemberOpen(true)}>
                    <Plus size={14} />
                    Add member
                  </ActionButton>
                </>
              )}

              {canManageMembership && isBranchView && (
                <ActionButton
                  primary
                  onClick={() => {
                    setConversionError("");
                    setConversionReason("");
                    setConvertBranchOpen(true);
                  }}
                >
                  <GitBranch size={14} />
                  Convert branch
                </ActionButton>
              )}
            </div>
          </div>
        </div>
      </Panel>

      {/* Main content */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(390px,0.95fr)]">
        {/* Membership information */}
        <Panel className="p-5 sm:p-6">
          <SectionHeading
            title={isBranchView ? "Parent membership details" : "Membership details"}
            subtitle={
              isBranchView
                ? "Contact and address information for the parent membership."
                : "Household address and contact information."
            }
            action={
              canManageMembership && !isBranchView ? (
                <button
                  type="button"
                  onClick={() => setEditMembershipOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[var(--accent-dark)] transition hover:bg-[var(--accent-light)]"
                >
                  <Pencil size={12} />
                  Edit
                </button>
              ) : null
            }
          />

          <div className="grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2">
            <DetailItem
              icon={MapPin}
              label="Address"
              value={address}
              onClick={membership.google_maps_link ? navigateToAddress : null}
            />
            <DetailItem
              icon={Phone}
              label="Primary phone"
              value={membership.primary_phone_number}
            />
            <DetailItem
              icon={Phone}
              label="Alternate phone"
              value={membership.alternate_phone_number}
            />
            <DetailItem
              icon={Mail}
              label="Email address"
              value={membership.email}
            />
            <DetailItem
              icon={CalendarDays}
              label="Year joined"
              value={membership.year_joined}
            />
            {isBranchView && (
              <DetailItem
                icon={GitBranch}
                label="Branch number"
                value={branchDisplayNumber}
              />
            )}
            <DetailItem
              icon={UserRound}
              label={isBranchView ? "Person assigned to branch" : "Head of membership"}
              value={
                isBranchView
                  ? selectedBranch?.member?.name || head?.name
                  : membershipHeadName
              }
            />
          </div>

          {isBranchView && (
            <div className="mt-4 border-t border-[#EFEEE9] dark:border-transparent pt-4">
              <ActionButton
                onClick={() => navigate(`/memberships/${membershipRowId}`)}
              >
                <ArrowLeft size={14} />
                Return to parent membership
              </ActionButton>
            </div>
          )}
        </Panel>

        {/* Household members */}
        <Panel className="p-5 sm:p-6">
          <SectionHeading
            title={
              isBranchView
                ? `Branch assignment (${memberCount})`
                : `Members (${memberCount})`
            }
            subtitle={
              isBranchView
                ? "The person currently assigned to this branch."
                : "Select a person to view their full member profile."
            }
            action={
              canManageMembership && !isBranchView ? (
                <button
                  type="button"
                  onClick={() => {
                    setHeadChangeError("");
                    setChangeHeadOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[#696A62] dark:text-[#C4C5BC] transition hover:bg-[#F3F2EE] dark:hover:bg-[#2A2A2A]"
                >
                  <UserCog size={13} />
                  Change head
                </button>
              ) : null
            }
          />

          {memberCount === 0 ? (
            <div className="py-8 text-center">
              <Users size={23} className="mx-auto mb-2 text-[#B5B4AD] dark:text-[#85867D]" />
              <p className="text-[12px] text-[#85857E] dark:text-[#A5A59D]">
                {isBranchView
                  ? "No members are assigned to this branch."
                  : "No member assignments were found."}
              </p>
              {canManageMembership && !isBranchView && (
                <ActionButton
                  primary
                  onClick={() => setAddMemberOpen(true)}
                  className="mt-4"
                >
                  <Plus size={14} />
                  Add first member
                </ActionButton>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#EFEEE9] dark:divide-transparent">
              {allMembers.map((member) => (
                <PersonRow
                  key={member.id}
                  member={member}
                  membershipRowId={membershipRowId}
                />
              ))}
            </div>
          )}

          {memberCount > 0 && canManageMembership && !isBranchView && (
            <button
              type="button"
              onClick={() => setAddMemberOpen(true)}
              className="mt-3 inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold text-[var(--accent-dark)] transition hover:bg-[var(--accent-light)]"
            >
              <Plus size={14} />
              Add another member
            </button>
          )}
        </Panel>
      </div>

      {/* Secondary actions */}
      {!isBranchView && (
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#E7E6E0] dark:border-transparent bg-white/65 dark:bg-[#242424] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0EFEB] dark:bg-[#2A2A2A] text-[#77786F] dark:text-[#A5A59D]">
              <Clock3 size={15} />
            </span>
            <div>
              <p className="text-[12px] font-semibold text-[#44453F] dark:text-[#E1E1DA]">
                Membership records
              </p>
              <p className="text-[11px] text-[#929189] dark:text-[#A5A59D]">
                Additional information and activity
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDrawer("relationships")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-[11px] font-medium text-[#65665E] dark:text-[#C4C5BC] transition hover:bg-[#F1F0EC] dark:hover:bg-[#2A2A2A] hover:text-[#292A26] dark:hover:text-[#F1F1EC]"
            >
              <Network size={13} />
              Relationships
              {displayedRelationships.length > 0 && (
                <span className="ml-0.5 text-[10px] text-[#929189] dark:text-[#A5A59D]">
                  {displayedRelationships.length}
                </span>
              )}
            </button>
            <span className="hidden h-4 w-px bg-[#E6E5DF] dark:bg-[#3A3B35] sm:block" />
            <button
              type="button"
              onClick={() => setDrawer("structure")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-[11px] font-medium text-[#65665E] dark:text-[#C4C5BC] transition hover:bg-[#F1F0EC] dark:hover:bg-[#2A2A2A] hover:text-[#292A26] dark:hover:text-[#F1F1EC]"
            >
              <GitBranch size={13} />
              Structure
            </button>
            <span className="hidden h-4 w-px bg-[#E6E5DF] dark:bg-[#3A3B35] sm:block" />
            <button
              type="button"
              onClick={() => setDrawer("history")}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-[11px] font-medium text-[#65665E] dark:text-[#C4C5BC] transition hover:bg-[#F1F0EC] dark:hover:bg-[#2A2A2A] hover:text-[#292A26] dark:hover:text-[#F1F1EC]"
            >
              <History size={13} />
              History
            </button>
            {canManageMembership && (
              <>
                <span className="hidden h-4 w-px bg-[#E6E5DF] dark:bg-[#3A3B35] sm:block" />
                <button
                  type="button"
                  onClick={() => setCreateBranchOpen(true)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-[11px] font-medium text-[var(--accent-dark)] transition hover:bg-[var(--accent-light)]"
                >
                  <Plus size={13} />
                  Create branch
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Add member */}
      {addMemberOpen && canManageMembership && !isBranchView && (
        <AddMemberModal
          membership={membership}
          membershipRowId={membership.id}
          branches={branches}
          relationships={relationships}
          headMarriageDate={head?.date_of_marriage || ""}
          onClose={() => setAddMemberOpen(false)}
          onCreated={async () => {
            await loadDetails();
            setAddMemberOpen(false);
          }}
        />
      )}

      {/* Edit membership */}
      {editMembershipOpen && canManageMembership && !isBranchView && (
        <EditMembershipModal
          membership={membership}
          onClose={() => setEditMembershipOpen(false)}
          onSaved={async () => {
            await loadDetails();
            setEditMembershipOpen(false);
          }}
        />
      )}

      {/* Create branch */}
      {createBranchOpen && canManageMembership && !isBranchView && (
        <CreateBranchFromMemberModal
          membership={membership}
          members={allMembers}
          branches={allBranches}
          onClose={() => setCreateBranchOpen(false)}
          onCreated={async () => {
            setCreateBranchOpen(false);
            await loadDetails();
          }}
        />
      )}

      {/* Relationships drawer */}
      {drawer === "relationships" && !isBranchView && (
        <SideDrawer
          title="Family relationships"
          subtitle="Relationships between people, independent of membership and branch assignments."
          onClose={() => setDrawer(null)}
        >
          {canManageMembership && (
            <div className="mb-4 flex justify-end">
              <ActionButton
                primary
                onClick={() => {
                  setRelationshipError("");
                  setRelationshipForm({
                    member_id: "",
                    related_member_id: "",
                    relationship_type: "Spouse",
                    date_of_marriage: "",
                    notes: "",
                  });
                  setRelationshipOpen(true);
                }}
              >
                <Plus size={14} />
                Add relationship
              </ActionButton>
            </div>
          )}

          {displayedRelationships.length === 0 ? (
            <div className="rounded-xl border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#1C1C1C] px-5 py-10 text-center">
              <Network size={24} className="mx-auto mb-3 text-[#A8A79F] dark:text-[#898A81]" />
              <p className="text-[13px] font-semibold text-[#45463F] dark:text-[#E1E1DA]">
                No relationships recorded
              </p>
              <p className="mt-1 text-[12px] text-[#92928B] dark:text-[#A5A59D]">
                Family relationships will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {displayedRelationships.map((relationship) => (
                <article
                  key={relationship.id}
                  className="rounded-xl border border-[#E7E6E0] dark:border-transparent bg-white dark:bg-[#1C1C1C] p-4"
                >
                  <p className="break-words text-[13px] font-semibold text-[#30312D] dark:text-[#E8E8E1]">
                    {relationship.member_name}
                    <span className="mx-2 text-[#AAA99F] dark:text-[#898A81]">↔</span>
                    {relationship.related_member_name}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[var(--accent-light)] px-2 py-1 text-[10px] font-semibold text-[var(--accent-dark)]">
                      {relationship.relationship_type || "Relationship"}
                    </span>
                    {relationship.date_of_marriage && (
                      <span className="text-[11px] text-[#85857E] dark:text-[#A5A59D]">
                        Married {formatDate(relationship.date_of_marriage)}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </SideDrawer>
      )}

      {/* Structure drawer */}
      {drawer === "structure" && !isBranchView && (
        <SideDrawer
          title="Membership structure"
          subtitle="Main household members and linked branches."
          onClose={() => setDrawer(null)}
        >
          <MembershipStructure
  membership={membership}
  membershipRowId={membershipRowId}
  head={details?.membershipHead || head}
  mainMembers={mainMembers}
  branches={branches}
  relationships={relationships}
/>
        </SideDrawer>
      )}

      {/* History drawer */}
      {drawer === "history" && !isBranchView && (
        <SideDrawer
          title="Membership history"
          subtitle="Recorded events and changes for this membership."
          onClose={() => setDrawer(null)}
        >
          <MembershipHistory membershipRowId={membershipRowId} />
        </SideDrawer>
      )}

      {/* Change head */}
      {changeHeadOpen && canManageMembership && !isBranchView && (
        <Dialog
          title="Change head of membership"
          onClose={() => {
            if (!savingHeadChange) setChangeHeadOpen(false);
          }}
        >
          <form onSubmit={handleChangeHead} className="space-y-4">
            <label className="block text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
              New head of membership *
              <select
                required
                value={newHeadId}
                onChange={(event) => setNewHeadId(event.target.value)}
                className={inputClass}
              >
                <option value="">Select a main-household member</option>
                {eligibleHeads.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
              Reason (optional)
              <textarea
                rows={3}
                value={headReason}
                onChange={(event) => setHeadReason(event.target.value)}
                className={inputClass}
              />
            </label>

            <p className="rounded-xl border border-[#EAE9E3] dark:border-transparent bg-[#F5F4F0] dark:bg-[#2A2A2A] p-3 text-[11px] leading-5 text-[#777773] dark:text-[#A5A59D]">
              Changing the membership head updates the household structure
              only. It does not change spouse, parent, child, or other family
              relationships.
            </p>

            {headChangeError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 dark:bg-red-950/30 p-3 text-[12px] text-red-700 dark:text-red-300"
              >
                {headChangeError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-[#ECEBE5] dark:border-transparent pt-4">
              <ActionButton
                onClick={() => setChangeHeadOpen(false)}
                disabled={savingHeadChange}
              >
                Cancel
              </ActionButton>
              <ActionButton type="submit" primary disabled={savingHeadChange}>
                {savingHeadChange ? "Saving..." : "Confirm change"}
              </ActionButton>
            </div>
          </form>
        </Dialog>
      )}

      {/* Add relationship */}
      {relationshipOpen && canManageMembership && (
        <Dialog
          title="Add family relationship"
          onClose={() => {
            if (!savingRelationship) setRelationshipOpen(false);
          }}
        >
          <form onSubmit={handleSaveRelationship} className="space-y-4">
            <label className="block text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
              First member *
              <select
                required
                value={relationshipForm.member_id}
                onChange={(event) =>
                  setRelationshipForm((current) => ({
                    ...current,
                    member_id: event.target.value,
                  }))
                }
                className={inputClass}
              >
                <option value="">Select member</option>
                {people.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
              Related member *
              <select
                required
                value={relationshipForm.related_member_id}
                onChange={(event) =>
                  setRelationshipForm((current) => ({
                    ...current,
                    related_member_id: event.target.value,
                  }))
                }
                className={inputClass}
              >
                <option value="">Select member</option>
                {people.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
              Relationship
              <select
                value={relationshipForm.relationship_type}
                onChange={(event) =>
                  setRelationshipForm((current) => ({
                    ...current,
                    relationship_type: event.target.value,
                    date_of_marriage:
                      event.target.value === "Spouse"
                        ? current.date_of_marriage
                        : "",
                  }))
                }
                className={inputClass}
              >
                {["Spouse", "Parent", "Child", "Sibling", "Guardian", "Other"].map(
                  (value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ),
                )}
              </select>
            </label>

            {relationshipForm.relationship_type === "Spouse" && (
              <label className="block text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
                Wedding date *
                <input
                  required
                  type="date"
                  value={relationshipForm.date_of_marriage}
                  onChange={(event) =>
                    setRelationshipForm((current) => ({
                      ...current,
                      date_of_marriage: event.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </label>
            )}

            <label className="block text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
              Notes (optional)
              <textarea
                rows={3}
                value={relationshipForm.notes}
                onChange={(event) =>
                  setRelationshipForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
                className={inputClass}
              />
            </label>

            {relationshipError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 dark:bg-red-950/30 p-3 text-[12px] text-red-700 dark:text-red-300"
              >
                {relationshipError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-[#ECEBE5] dark:border-transparent pt-4">
              <ActionButton
                onClick={() => setRelationshipOpen(false)}
                disabled={savingRelationship}
              >
                Cancel
              </ActionButton>
              <ActionButton type="submit" primary disabled={savingRelationship}>
                {savingRelationship ? "Saving..." : "Save relationship"}
              </ActionButton>
            </div>
          </form>
        </Dialog>
      )}

      {/* Convert branch */}
      {convertBranchOpen &&
        canManageMembership &&
        isBranchView &&
        selectedBranch && (
          <Dialog
            title="Convert branch to independent membership"
            onClose={() => {
              if (!convertingBranch) setConvertBranchOpen(false);
            }}
            wide
          >
            <form onSubmit={handleConvertBranch} className="space-y-4">
              <div className="rounded-xl border border-[#E7E6E0] dark:border-transparent bg-[#F7F6F2] dark:bg-[#242424] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#929189] dark:text-[#A5A59D]">
                  Branch being converted
                </p>
                <p className="mt-1 text-[16px] font-semibold text-[#292A26] dark:text-[#F1F1EC]">
                  {selectedBranch.branch_name ||
                    `Branch ${selectedBranch.suffix}`}
                </p>
                <p className="mt-1 text-[12px] text-[#777773] dark:text-[#A5A59D]">
                  Membership number: {branchDisplayNumber}
                </p>
                <p className="mt-2 text-[12px] text-[#53564F] dark:text-[#D0D0C8]">
                  Person:{" "}
                  {selectedBranch.member?.name || head?.name || "Not recorded"}
                </p>
              </div>

              <div className="rounded-xl border border-[#DDE7DE] dark:border-[#355341] bg-[#F3F7F2] dark:bg-[#1B3024] p-4">
                <p className="text-[12px] font-semibold text-[#376447] dark:text-[#A7D6B5]">
                  What this conversion does
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[11.5px] leading-5 text-[#55735E] dark:text-[#B4D1BC]">
                  <li>Creates a new independent membership.</li>
                  <li>Retains the existing permanent Person ID.</li>
                  <li>Uses the existing person as the new membership head.</li>
                  <li>Preserves person-to-person family relationships.</li>
                  <li>
                    Closes the old branch assignment through the database
                    workflow.
                  </li>
                </ul>
              </div>

              <label className="block text-[12px] font-semibold text-[#53564F] dark:text-[#D0D0C8]">
                Reason for conversion (optional)
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={conversionReason}
                  onChange={(event) => setConversionReason(event.target.value)}
                  disabled={convertingBranch}
                  placeholder="Enter the reason for creating an independent membership."
                  className={inputClass}
                />
              </label>

              {conversionError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-[12px] text-red-700 dark:text-red-300"
                >
                  {conversionError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-[#E7E6E0] dark:border-transparent pt-4 sm:flex-row sm:justify-end">
                <ActionButton
                  onClick={() => setConvertBranchOpen(false)}
                  disabled={convertingBranch}
                >
                  Cancel
                </ActionButton>
                <ActionButton type="submit" primary disabled={convertingBranch}>
                  {convertingBranch ? "Converting..." : "Confirm conversion"}
                </ActionButton>
              </div>
            </form>
          </Dialog>
        )}
    </div>
  );
}