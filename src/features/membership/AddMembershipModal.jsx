import { X, UserRound, MapPin, Phone, Hash, ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Cropper from "cropperjs";
import "cropperjs/dist/cropper.css";

import {
  createMembershipWithHead,
  getNextMembershipNumber,
  updateMembership,
} from "../../services/membershipService";

import {
  uploadMembershipHeadPhoto,
  deleteMembershipHeadPhoto,
  validateMembershipHeadPhoto,
} from "../../services/membership/membershipPhotoService";

const initialForm = {
  membership_number: "",
  name: "",
  gender: "",
  date_of_birth: "",
  marital_status: "Unmarried",
  date_of_marriage: "",
  baptism_status: "Unknown",
  date_of_baptism: "",
  occupation_or_studying: "",
  phone_number: "",
  email: "",
  door_number: "",
  floor_number: "",
  apartment_name: "",
  block_number: "",
  street_name: "",
  area: "",
  city: "",
  pincode: "",
  landmark: "",
  primary_phone_number: "",
  alternate_phone_number: "",
  household_email: "",
  year_joined: "",
};

const inputClass =
  "mt-1.5 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10";

const labelClass =
  "block text-[12px] font-semibold text-[var(--text-secondary)]";

const primaryButtonClass =
  "rounded-[10px] bg-[var(--text-primary)] px-5 py-2.5 text-[12px] font-semibold text-[var(--background)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButtonClass =
  "rounded-[10px] border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-[12px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--surface-muted)] disabled:cursor-not-allowed disabled:opacity-50";

function Field({
  label,
  name,
  form,
  onChange,
  type = "text",
  required = false,
  placeholder = "",
  hint = "",
}) {
  return (
    <label className={labelClass}>
      {label}
      {required && <span className="ml-1 text-red-500">*</span>}

      <input
        name={name}
        type={type}
        value={form[name]}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        autoComplete="off"
        className={inputClass}
      />

      {hint && (
        <span className="mt-1 block text-[10px] font-normal leading-4 text-[var(--text-muted)]">
          {hint}
        </span>
      )}
    </label>
  );
}

function SelectField({
  label,
  name,
  form,
  onChange,
  options,
  required = false,
}) {
  return (
    <label className={labelClass}>
      {label}
      {required && <span className="ml-1 text-red-500">*</span>}

      <select
        name={name}
        value={form[name]}
        onChange={onChange}
        required={required}
        className={inputClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <section className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-light)] text-[var(--accent-dark)]">
          <Icon size={16} />
        </span>

        <h3 className="text-[13px] font-bold text-[var(--text-primary)]">
          {title}
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {children}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                         FAMILY PHOTO CROPPER                               */
/* -------------------------------------------------------------------------- */

function FamilyPhotoCropper({ image, onCancel, onConfirm }) {
  const imageRef = useRef(null);
  const cropperRef = useRef(null);

  const [ready, setReady] = useState(false);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!imageRef.current) return;

    const cropper = new Cropper(imageRef.current, {
      aspectRatio: 16 / 9,

      viewMode: 1,
      dragMode: "move",

      autoCropArea: 0.85,
      responsive: true,
      restore: false,

      movable: true,
      zoomable: true,
      zoomOnWheel: true,
      zoomOnTouch: true,

      cropBoxMovable: true,
      cropBoxResizable: true,

      toggleDragModeOnDblclick: false,

      guides: true,
      center: true,
      highlight: true,
      background: false,

      minCropBoxWidth: 100,
      minCropBoxHeight: 56,

      ready() {
        setReady(true);
      },
    });

    cropperRef.current = cropper;

    return () => {
      cropper.destroy();
      cropperRef.current = null;
    };
  }, [image]);

  function handleApply() {
    const cropper = cropperRef.current;

    if (!cropper || !ready || applying) return;

    setApplying(true);

    const canvas = cropper.getCroppedCanvas({
      width: 1600,
      height: 900,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: "high",
      fillColor: "#ffffff",
    });

    if (!canvas) {
      setApplying(false);
      onConfirm(null);
      return;
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setApplying(false);
          onConfirm(null);
          return;
        }

        const croppedFile = new File(
          [blob],
          "family-photo.jpg",
          {
            type: "image/jpeg",
            lastModified: Date.now(),
          },
        );

        setApplying(false);
        onConfirm(croppedFile);
      },
      "image/jpeg",
      0.92,
    );
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !applying) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="family-photo-crop-title"
        className="w-full max-w-[760px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)] shadow-2xl"
      >
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[var(--border-soft)] px-5 py-4 sm:px-6">
          <div>
            <h3
              id="family-photo-crop-title"
              className="text-[15px] font-bold text-[var(--text-primary)]"
            >
              Crop family photo
            </h3>

            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              Drag the image to reposition it. Drag the corner handles to
              resize the 16:9 frame.
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={applying}
            aria-label="Close crop window"
            className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        {/* Cropper */}
        <div className="space-y-4 p-4 sm:p-6">
          <style>{`
            .cropper-stage .cropper-view-box {
              outline: 1px solid rgba(255,255,255,.9);
              outline-color: rgba(255,255,255,.9);
            }

            .cropper-stage .cropper-line,
            .cropper-stage .cropper-point {
              background-color: #ffffff;
            }

            .cropper-stage .cropper-point {
              width: 9px;
              height: 9px;
              opacity: 1;
            }

            .cropper-stage .cropper-modal {
              background-color: #000;
              opacity: .58;
            }

            .cropper-stage .cropper-dashed {
              border-color: rgba(255,255,255,.55);
            }
          `}</style>

          <div className="cropper-stage overflow-hidden rounded-xl border border-[var(--border)] bg-[#171717]">
            <div className="h-[280px] w-full sm:h-[420px]">
              <img
                ref={imageRef}
                src={image}
                alt="Family photo to crop"
                className="block max-w-full"
              />
            </div>
          </div>

          {/* Instructions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-[var(--text-muted)]">
              <span>Drag image: reposition</span>
              <span>Corner handles: resize</span>
              <span>Mouse wheel: zoom</span>
            </div>

            <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[10px] font-semibold text-[var(--text-secondary)]">
              16:9 · 1600 × 900
            </span>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 border-t border-[var(--border-soft)] pt-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={applying}
              className={secondaryButtonClass}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleApply}
              disabled={!ready || applying}
              className={primaryButtonClass}
            >
              {applying ? "Applying..." : "Apply crop"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                          ADD MEMBERSHIP MODAL                              */
/* -------------------------------------------------------------------------- */

export default function AddMembershipModal({ onClose, onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const [numberLoading, setNumberLoading] = useState(true);

  // Family photo
  const [familyPhotoFile, setFamilyPhotoFile] = useState(null);
  const [familyPhotoPreview, setFamilyPhotoPreview] = useState(null);

  // Crop window
  const [cropSource, setCropSource] = useState(null);

  /* ---------------------------------------------------------------------- */
  /*                       LOAD NEXT MEMBERSHIP NUMBER                       */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    let cancelled = false;

    async function loadNextNumber() {
      setNumberLoading(true);

      try {
        const nextNumber = await getNextMembershipNumber();

        if (!cancelled) {
          setForm((current) => ({
            ...current,
            membership_number: current.membership_number || nextNumber,
          }));
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Could not determine the next membership number.",
          );
        }
      } finally {
        if (!cancelled) {
          setNumberLoading(false);
        }
      }
    }

    loadNextNumber();

    return () => {
      cancelled = true;
    };
  }, []);

  /* ---------------------------------------------------------------------- */
  /*                         CLEAN UP IMAGE URLS                             */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    return () => {
      if (cropSource?.startsWith("blob:")) {
        URL.revokeObjectURL(cropSource);
      }

      if (familyPhotoPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(familyPhotoPreview);
      }
    };
  }, [cropSource, familyPhotoPreview]);

  /* ---------------------------------------------------------------------- */
  /*                              FORM CHANGE                                */
  /* ---------------------------------------------------------------------- */

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: name === "membership_number" ? value.toUpperCase() : value,
    }));
  }

  /* ---------------------------------------------------------------------- */
  /*                         CREATE MEMBERSHIP                               */
  /* ---------------------------------------------------------------------- */

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      form.marital_status === "Married" &&
      !form.date_of_marriage
    ) {
      setError("Enter the wedding date for the head of membership.");
      return;
    }

    if (saving) return;

    setError("");
    setSaving(true);

    let uploadedPhotoPath = null;

    try {
      const result = await createMembershipWithHead({
        head: {
          name: form.name,
          gender: form.gender,
          date_of_birth: form.date_of_birth,
          marital_status: form.marital_status,
          date_of_marriage:
            form.marital_status === "Married"
              ? form.date_of_marriage || null
              : null,
          baptism_status: form.baptism_status,
          date_of_baptism: form.date_of_baptism,
          occupation_or_studying: form.occupation_or_studying,
          phone_number: form.phone_number,
          email: form.email,
        },

        membership: {
          membership_number: form.membership_number.trim(),
          door_number: form.door_number,
          floor_number: form.floor_number,
          apartment_name: form.apartment_name,
          block_number: form.block_number,
          street_name: form.street_name,
          area: form.area,
          city: form.city,
          pincode: form.pincode,
          landmark: form.landmark,

          primary_phone_number:
            form.primary_phone_number || form.phone_number,

          alternate_phone_number: form.alternate_phone_number,

          email: form.household_email || form.email,

          year_joined: form.year_joined.trim()
            ? Number(form.year_joined)
            : null,
        },
      });

      const membershipRowId = result?.membership_row_id;

      if (!membershipRowId) {
        throw new Error(
          "Membership was created, but its database record ID is missing.",
        );
      }

      // Upload the cropped family photo using the actual memberships.id UUID.
      if (familyPhotoFile) {
        uploadedPhotoPath = await uploadMembershipHeadPhoto(
          familyPhotoFile,
          membershipRowId,
        );

        try {
          await updateMembership(membershipRowId, {
            head_photo_path: uploadedPhotoPath,
          });
        } catch (photoSaveError) {
          await deleteMembershipHeadPhoto(uploadedPhotoPath).catch(
            (deleteError) => {
              console.error(
                "Could not remove the failed photo upload:",
                deleteError,
              );
            },
          );

          uploadedPhotoPath = null;
          throw photoSaveError;
        }
      }

      setCreated(result);

      await onCreated?.();
    } catch (err) {
      setError(err.message || "Could not create this membership.");
    } finally {
      setSaving(false);
    }
  }

  /* ---------------------------------------------------------------------- */
  /*                           FAMILY PHOTO                                 */
  /* ---------------------------------------------------------------------- */

  function handleFamilyPhotoChange(event) {
    const file = event.target.files?.[0];

    // Allow selecting the same file again.
    event.target.value = "";

    if (!file) return;

    try {
      validateMembershipHeadPhoto(file);

      const source = URL.createObjectURL(file);

      setCropSource((currentSource) => {
        if (currentSource?.startsWith("blob:")) {
          URL.revokeObjectURL(currentSource);
        }

        return source;
      });

      setError("");
    } catch (err) {
      setError(err.message || "Could not select this image.");
    }
  }

  function cancelCrop() {
    if (cropSource?.startsWith("blob:")) {
      URL.revokeObjectURL(cropSource);
    }

    setCropSource(null);
  }

  function confirmCrop(croppedFile) {
    if (!croppedFile) {
      setError("Could not process the cropped image. Please try again.");
      return;
    }

    try {
      validateMembershipHeadPhoto(croppedFile);

      setFamilyPhotoFile(croppedFile);

      setFamilyPhotoPreview((currentPreview) => {
        if (currentPreview?.startsWith("blob:")) {
          URL.revokeObjectURL(currentPreview);
        }

        return URL.createObjectURL(croppedFile);
      });

      cancelCrop();
    } catch (err) {
      setError(err.message || "Could not crop this image.");
    }
  }

  function clearFamilyPhoto() {
    setFamilyPhotoFile(null);

    setFamilyPhotoPreview((currentPreview) => {
      if (currentPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(currentPreview);
      }

      return null;
    });
  }

  /* ---------------------------------------------------------------------- */
  /*                                  UI                                    */
  /* ---------------------------------------------------------------------- */

  return (
    <>
      {/* Main modal */}
      <div
        className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/45 p-1.5 backdrop-blur-[2px] sm:p-3 lg:p-4"
        onMouseDown={(event) => {
          if (
            event.target === event.currentTarget &&
            !saving &&
            !cropSource
          ) {
            onClose();
          }
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-membership-title"
          className="my-auto w-full max-w-[790px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)] shadow-[0_28px_80px_rgba(0,0,0,0.2)]"
        >
          <header className="flex items-start justify-between border-b border-[var(--border-soft)] bg-[var(--surface)] px-5 py-5 sm:px-7">
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                Membership management
              </p>

              <h2
                id="add-membership-title"
                className="text-xl font-extrabold text-[var(--text-primary)]"
              >
                {created ? "Membership created" : "Add membership"}
              </h2>

              <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                {created
                  ? "Your membership has been added to the active register."
                  : "Enter the current register number and the head of membership details."}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={saving || !!cropSource}
              aria-label="Close"
              className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] disabled:opacity-50"
            >
              <X size={19} />
            </button>
          </header>

          {created ? (
            <div className="p-6 sm:p-8">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-5">
                <p className="text-sm font-bold text-emerald-600">
                  Saved successfully
                </p>

                <p className="mt-3 text-[12px] text-[var(--text-secondary)]">
                  Annual membership number
                </p>

                <p className="mt-1 font-mono text-3xl font-extrabold text-[var(--text-primary)]">
                  {created.membership_number}
                </p>

                <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                  Annual register: {created.annual_register_year}
                </p>

                <div className="mt-4 border-t border-emerald-500/20 pt-3">
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Permanent Membership ID
                  </p>

                  <p className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                    {created.membership_id}
                  </p>

                  <p className="mt-3 text-[12px] text-[var(--text-secondary)]">
                    Person ID: {created.person_id}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-[12px] leading-5 text-[var(--text-muted)]">
                The annual number belongs to this year's register.
                Permanent IDs remain unchanged if the annual number is
                revised in a future register.
              </p>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className={primaryButtonClass}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 p-4 sm:p-6"
            >
              {/* Annual register */}
              <Section icon={Hash} title="Annual register">
                <label className={labelClass}>
                  Membership number
                  <span className="ml-1 text-red-500">*</span>

                  <input
                    name="membership_number"
                    type="text"
                    value={form.membership_number}
                    onChange={handleChange}
                    required
                    autoComplete="off"
                    placeholder={
                      numberLoading
                        ? "Calculating next number..."
                        : "e.g. 1"
                    }
                    className={inputClass}
                  />

                  <span className="mt-1 block text-[10px] font-normal leading-4 text-[var(--text-muted)]">
                    {numberLoading
                      ? "Finding the next available number..."
                      : `Suggested next number: ${form.membership_number || "—"}. You can edit it if required.`}
                  </span>
                </label>

                <Field
                  label="Year joined"
                  name="year_joined"
                  form={form}
                  onChange={handleChange}
                  type="number"
                  placeholder="Optional"
                />
              </Section>

              {/* Head of membership */}
              <Section icon={UserRound} title="Head of membership">
                <Field
                  label="Full name"
                  name="name"
                  form={form}
                  onChange={handleChange}
                  required
                  placeholder="Enter full name"
                />

                <SelectField
                  label="Gender"
                  name="gender"
                  form={form}
                  onChange={handleChange}
                  required
                  options={[
                    { value: "", label: "Select gender" },
                    { value: "Male", label: "Male" },
                    { value: "Female", label: "Female" },
                    { value: "Other", label: "Other" },
                  ]}
                />

                <Field
                  label="Date of birth"
                  name="date_of_birth"
                  form={form}
                  onChange={handleChange}
                  type="date"
                />

                <SelectField
                  label="Marital status"
                  name="marital_status"
                  form={form}
                  onChange={handleChange}
                  options={[
                    { value: "Unmarried", label: "Unmarried" },
                    { value: "Married", label: "Married" },
                    { value: "Widowed", label: "Widowed" },
                    { value: "Divorced", label: "Divorced" },
                    { value: "Separated", label: "Separated" },
                    { value: "Unknown", label: "Unknown" },
                  ]}
                />

                {form.marital_status === "Married" && (
                  <div className="sm:col-span-2">
                    <Field
                      label="Date of Marriage"
                      name="date_of_marriage"
                      form={form}
                      onChange={handleChange}
                      type="date"
                      required
                      hint="This date will be suggested automatically when you add the spouse."
                    />
                  </div>
                )}

                <Field
                  label="Occupation / studying"
                  name="occupation_or_studying"
                  form={form}
                  onChange={handleChange}
                  placeholder="Occupation or course"
                />

                <Field
                  label="Personal phone"
                  name="phone_number"
                  form={form}
                  onChange={handleChange}
                  type="tel"
                />

                <Field
                  label="Personal email"
                  name="email"
                  form={form}
                  onChange={handleChange}
                  type="email"
                />
              </Section>

              {/* Household address */}
              <Section icon={MapPin} title="Household address">
                <Field
                  label="Door number"
                  name="door_number"
                  form={form}
                  onChange={handleChange}
                />

                <Field
                  label="Floor number"
                  name="floor_number"
                  form={form}
                  onChange={handleChange}
                />

                <Field
                  label="Apartment / house name"
                  name="apartment_name"
                  form={form}
                  onChange={handleChange}
                />

                <Field
                  label="Block number"
                  name="block_number"
                  form={form}
                  onChange={handleChange}
                />

                <Field
                  label="Street name"
                  name="street_name"
                  form={form}
                  onChange={handleChange}
                />

                <Field
                  label="Area"
                  name="area"
                  form={form}
                  onChange={handleChange}
                />

                <Field
                  label="City"
                  name="city"
                  form={form}
                  onChange={handleChange}
                />

                <Field
                  label="Pincode"
                  name="pincode"
                  form={form}
                  onChange={handleChange}
                />

                <Field
                  label="Landmark"
                  name="landmark"
                  form={form}
                  onChange={handleChange}
                />
              </Section>

              {/* Household contact */}
              <Section icon={Phone} title="Household contact">
                <Field
                  label="Primary phone"
                  name="primary_phone_number"
                  form={form}
                  onChange={handleChange}
                  type="tel"
                />

                <Field
                  label="Alternate phone"
                  name="alternate_phone_number"
                  form={form}
                  onChange={handleChange}
                  type="tel"
                />

                <Field
                  label="Household email"
                  name="household_email"
                  form={form}
                  onChange={handleChange}
                  type="email"
                />
              </Section>

              {/* Family photo */}
              <section className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-5">
                <div className="mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-light)] text-[var(--accent-dark)]">
                      <ImagePlus size={16} />
                    </span>

                    <h3 className="text-[13px] font-bold text-[var(--text-primary)]">
                      Family Photo
                    </h3>
                  </div>

                  <p className="mt-2 text-[11px] leading-5 text-[var(--text-muted)]">
                    Upload a family photograph. You can crop and
                    position it in a 16:9 landscape frame before
                    saving.
                  </p>
                </div>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="aspect-video w-full max-w-[240px] shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]">
                    {familyPhotoPreview ? (
                      <img
                        src={familyPhotoPreview}
                        alt="Family photo preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--text-muted)]">
                        <UserRound size={32} />
                        <span className="text-[10px]">
                          No family photo selected
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-[12px] font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-muted)]">
                      {familyPhotoFile
                        ? "Change family photo"
                        : "Choose family photo"}

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFamilyPhotoChange}
                        className="hidden"
                        disabled={saving}
                      />
                    </label>

                    {familyPhotoFile && (
                      <button
                        type="button"
                        onClick={clearFamilyPhoto}
                        disabled={saving}
                        className="rounded-lg px-3 py-2.5 text-[12px] font-semibold text-red-500 transition hover:bg-red-500/10 disabled:opacity-50"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-[10px] text-[var(--text-muted)]">
                  JPG, PNG or WebP · Maximum file size: 5 MB
                </p>
              </section>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-[12px] leading-5 text-red-500"
                >
                  {error}
                </div>
              )}

              {/* Footer */}
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
                <p className="max-w-[330px] text-[11px] leading-5 text-[var(--text-muted)]">
                  Permanent IDs are generated by the database.
                  The annual number is recorded in the active
                  register.
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className={secondaryButtonClass}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className={primaryButtonClass}
                  >
                    {saving ? "Saving..." : "Create membership"}
                  </button>
                </div>
              </footer>
            </form>
          )}
        </div>
      </div>

      {/* Interactive 16:9 family photo crop window */}
      {cropSource && (
        <FamilyPhotoCropper
          image={cropSource}
          onCancel={cancelCrop}
          onConfirm={confirmCrop}
        />
      )}
    </>
  );
}