import { supabase } from "../../lib/supabase";
export async function mediaApi(path = "", method = "GET", body) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Sign in required");
  const base = import.meta.env.VITE_MEDIA_API_URL;
  if (!base) throw new Error("Missing VITE_MEDIA_API_URL");
  const res = await fetch(`${base.replace(/\/$/, "")}/api/media${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
export async function uploadMedia(file, period) {
  const ticket = await mediaApi("/upload-url", "POST", {
    ...period,
    title: file.name.slice(0, 200),
    mimeType: file.type,
    size: file.size,
  });
  const res = await fetch(ticket.url, {
    method: "PUT",
    headers: ticket.headers,
    body: file,
  });
  if (!res.ok) throw new Error("S3 upload failed");
  return mediaApi("", "POST", { id: ticket.id });
}
