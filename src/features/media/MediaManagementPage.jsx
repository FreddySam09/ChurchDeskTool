import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { mediaApi, uploadMedia } from "./mediaService";
import { websiteMinistries } from "./websiteMinistries";
const publicationOf = (row) => Array.isArray(row.media_website_publications)
  ? row.media_website_publications[0] : row.media_website_publications;
const control =
  "rounded-xl border border-[var(--text-muted)]/30 bg-[var(--background)] p-2";
export default function MediaManagementPage() {
  const { permissions } = useAuth();
  const write = permissions.canWrite("media");
  const [ministries, setMinistries] = useState([]),
    [ministryId, setMinistry] = useState(""),
    [month, setMonth] = useState(new Date().getMonth() + 1),
    [year, setYear] = useState(new Date().getFullYear()),
    [page, setPage] = useState(0),
    [items, setItems] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false),
    [refresh, setRefresh] = useState(0),
    [preview, setPreview] = useState(null),
    [edit, setEdit] = useState(null),
    [publication, setPublication] = useState(null),
    [progress, setProgress] = useState("");
  const period = { ministryId, month, year };
  const active = ministries.some(
    (m) => String(m.id) === ministryId && m.group_status === "Active",
  );
  useEffect(() => {
    let live = true;
    mediaApi("/ministries")
      .then((m) => {
        if (live) {
          setMinistries(m);
          setMinistry(
            String(
              (m.find((g) => g.group_status === "Active") || m[0])?.id || "",
            ),
          );
        }
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!ministryId) return;
    let live = true;
    setLoading(true);
    setItems([]);
    setPreview(null);
    mediaApi("?" + new URLSearchParams({ ministryId, month, year, page }))
      .then(async (rows) =>
        Promise.all(
          rows.map(async (r) => {
            if (!r.mime_type.startsWith("image/")) return r;
            try {
              return { ...r, url: (await mediaApi(`/${r.id}/view-url`)).url };
            } catch {
              return r;
            }
          }),
        ),
      )
      .then((r) => live && setItems(r))
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [ministryId, month, year, page, refresh]);
  async function run(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      setProgress("");
    }
  }
  const reload = () => setRefresh((x) => x + 1);
  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Media Management</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Ministry archive · {write ? "Full access" : "Read only"}
        </p>
      </header>
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Ministry"
          className={control}
          value={ministryId}
          disabled={busy}
          onChange={(e) => {
            setMinistry(e.target.value);
            setPage(0);
          }}
        >
          {ministries.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
              {m.group_status === "Inactive" ? " (Inactive)" : ""}
            </option>
          ))}
        </select>
        <select
          aria-label="Month"
          className={control}
          value={month}
          disabled={busy}
          onChange={(e) => {
            setMonth(+e.target.value);
            setPage(0);
          }}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i + 1}>
              {new Date(2000, i, 1).toLocaleString("en", { month: "long" })}
            </option>
          ))}
        </select>
        <input
          aria-label="Year"
          type="number"
          min="1900"
          max="2100"
          className={control}
          value={year}
          disabled={busy}
          onChange={(e) => {
            setYear(+e.target.value);
            setPage(0);
          }}
        />
        {write && active && (
          <label className={control}>
            Upload files
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
              disabled={busy || !ministryId}
              onChange={(e) => {
                const files = [...e.target.files];
                e.target.value = "";
                run(async () => {
                  let errors = [];
                  for (const [i, file] of files.entries()) {
                    setProgress(`${i + 1}/${files.length}: ${file.name}`);
                    try {
                      await uploadMedia(file, period);
                    } catch (err) {
                      errors.push(`${file.name}: ${err.message}`);
                    }
                  }
                  reload();
                  if (errors.length) throw new Error(errors.join("; "));
                });
              }}
            />
          </label>
        )}
      </div>
      {error && (
        <p role="alert" className="text-red-500">
          {error}
        </p>
      )}
      {progress && <p role="status">{progress}</p>}
      {loading ? (
        <p>Loading media…</p>
      ) : !items.length ? (
        <p>No media in this period.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((r) => {
            const published = publicationOf(r);
            return (
            <article
              key={r.id}
              className="overflow-hidden rounded-2xl border border-[var(--text-muted)]/30"
            >
              <button
                className="block w-full"
                disabled={busy}
                onClick={() =>
                  run(async () =>
                    setPreview({
                      ...r,
                      url: (await mediaApi(`/${r.id}/view-url`)).url,
                    }),
                  )
                }
              >
                {r.url ? (
                  <img
                    src={r.url}
                    alt={r.title}
                    loading="lazy"
                    className="aspect-video w-full object-contain"
                  />
                ) : (
                  <div className="grid aspect-video place-items-center">
                    {r.mime_type.startsWith("video/")
                      ? "Play video"
                      : "View image"}
                  </div>
                )}
              </button>
              <div className="space-y-2 p-3">
                <p className="break-all font-semibold">{r.title}</p>
                <p className="text-xs">
                  {(r.size_bytes / 1024 ** 2).toFixed(1)} MB
                </p>
                <div className="space-y-1 text-xs">
                  <p className={published && active ? "font-semibold text-green-600 dark:text-green-400" : "text-[var(--text-muted)]"}>
                    {published ? (active ? "Published to website" : "Published · hidden while ministry is inactive") : "Private · not published"}
                  </p>
                  {published && <p className="break-words text-[var(--text-muted)]">
                    {websiteMinistries.find(([slug]) => slug === published.ministry_slug)?.[1] || published.ministry_slug}
                  </p>}
                </div>
                {write && (
                  <div className="flex flex-wrap gap-2">
                    {active && (
                      <button
                        disabled={busy}
                        className={control}
                        onClick={() => {
                          setError("");
                          setPublication({
                            id: r.id,
                            ministryId: String(r.ministry_id),
                            title: r.title,
                            ministrySlug: published?.ministry_slug || "",
                            caption: published?.caption || "",
                            consent: false,
                          });
                        }}
                      >
                        {published ? "Edit publication" : "Publish to Website"}
                      </button>
                    )}
                    {published && (
                      <button
                        disabled={busy}
                        className={control}
                        onClick={() => {
                          if (window.confirm("Remove this media from the public website? The original file will remain in Media Management."))
                            run(async () => {
                              await mediaApi(`/${r.id}/publication`, "PATCH", { published: false });
                              reload();
                            });
                        }}
                      >
                        Unpublish
                      </button>
                    )}
                    <button
                      disabled={busy}
                      className={control}
                      onClick={() =>
                        setEdit({ ...r, ministryId: String(r.ministry_id) })
                      }
                    >
                      Edit
                    </button>
                    <button
                      disabled={busy}
                      className="text-red-500"
                      onClick={() => {
                        if (window.confirm("Permanently delete this media?"))
                          run(async () => {
                            await mediaApi(`/${r.id}`, "DELETE");
                            reload();
                          });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </article>
            );
          })}
        </div>
      )}
      <div className="flex gap-3">
        <button
          className={control}
          disabled={!page || loading || busy}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </button>
        <span>Page {page + 1}</span>
        <button
          className={control}
          disabled={items.length < 50 || loading || busy}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>
      {preview && (
        <div
          role="dialog"
          aria-label="Media preview"
          className="fixed inset-0 z-[100] grid place-items-center bg-black/80 p-5"
        >
          <div className="max-h-[95vh] w-full max-w-5xl text-white">
            <button className="mb-2" onClick={() => setPreview(null)}>
              Close preview
            </button>
            {preview.mime_type.startsWith("video/") ? (
              <video
                controls
                autoPlay
                src={preview.url}
                className="max-h-[80vh] w-full"
              />
            ) : (
              <img
                src={preview.url}
                alt={preview.title}
                className="mx-auto max-h-[80vh] object-contain"
              />
            )}
          </div>
        </div>
      )}
      {publication && write && (
        <div role="dialog" aria-modal="true" aria-label="Publish media to website"
          className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4">
          <form className="grid max-h-[90vh] w-full max-w-md gap-3 overflow-y-auto rounded-2xl bg-[var(--background)] p-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!publication.consent || !publication.ministrySlug || !publication.caption.trim()) return;
              run(async () => {
                await mediaApi(`/${publication.id}/publication`, "PATCH", {
                  published: true,
                  ministrySlug: publication.ministrySlug,
                  ministryId: publication.ministryId,
                  caption: publication.caption.trim(),
                });
                setPublication(null);
                reload();
              });
            }}>
            <h2 className="text-lg font-semibold">Publish to Website</h2>
            <p className="break-words text-sm text-[var(--text-muted)]">{publication.title}</p>
            <p className="text-xs">
              Church Desk ministry: {ministries.find((m) => String(m.id) === publication.ministryId)?.name}
            </p>
            <label className="grid gap-1 text-sm">
              Website ministry page
              <select required className={control} value={publication.ministrySlug} disabled={busy}
                onChange={(e) => setPublication({ ...publication, ministrySlug: e.target.value })}>
                <option value="">Select the corresponding website ministry</option>
                {websiteMinistries.map(([slug, label]) => (
                  <option key={slug} value={slug}>{label}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Public caption / video title
              <input required maxLength={200} className={control} disabled={busy}
                placeholder="A caption suitable for public visitors"
                value={publication.caption}
                onChange={(e) => setPublication({ ...publication, caption: e.target.value })} />
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" required disabled={busy} checked={publication.consent}
                onChange={(e) => setPublication({ ...publication, consent: e.target.checked })} />
              I have reviewed this file and its caption and have permission to share them publicly.
            </label>
            {error && <p role="alert" className="text-red-500">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <button className={control} disabled={busy || !publication.consent || !publication.ministrySlug || !publication.caption.trim()}>
                {busy ? "Saving…" : "Publish to Website"}
              </button>
              <button type="button" className={control} disabled={busy} onClick={() => { setPublication(null); setError(""); }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      {edit && write && (
        <div
          role="dialog"
          aria-label="Edit media"
          className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4"
        >
          <form
            className="grid w-full max-w-md gap-3 rounded-2xl bg-[var(--background)] p-5"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await mediaApi(`/${edit.id}`, "PATCH", {
                  title: edit.title,
                  ministryId: edit.ministryId,
                  month: edit.month,
                  year: edit.year,
                });
                setEdit(null);
                reload();
              });
            }}
          >
            {publicationOf(edit) && <p className="text-sm text-[var(--text-muted)]">
              Moving this file to another Church Desk ministry will unpublish it. Publish it again after reviewing the new ministry.
            </p>}
            <input
              aria-label="Title"
              required
              maxLength={200}
              className={control}
              value={edit.title}
              onChange={(e) => setEdit({ ...edit, title: e.target.value })}
            />
            <select
              aria-label="Ministry"
              className={control}
              value={edit.ministryId}
              onChange={(e) => setEdit({ ...edit, ministryId: e.target.value })}
            >
              {ministries.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {m.group_status === "Inactive" ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
            <input
              aria-label="Month"
              type="number"
              min="1"
              max="12"
              required
              className={control}
              value={edit.month}
              onChange={(e) => setEdit({ ...edit, month: +e.target.value })}
            />
            <input
              aria-label="Year"
              type="number"
              min="1900"
              max="2100"
              required
              className={control}
              value={edit.year}
              onChange={(e) => setEdit({ ...edit, year: +e.target.value })}
            />
            {error && <p role="alert">{error}</p>}
            <button disabled={busy} className={control}>
              Save
            </button>
            <button type="button" disabled={busy} onClick={() => setEdit(null)}>
              Cancel
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
