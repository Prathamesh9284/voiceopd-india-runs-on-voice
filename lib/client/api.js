// Browser-side fetch that surfaces the server's { error: { message } } text.
export async function api(url, { method = 'POST', json, form } = {}) {
  const res = await fetch(url, {
    method,
    headers: json ? { 'Content-Type': 'application/json' } : undefined,
    body: json ? JSON.stringify(json) : form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || `Request failed (${res.status})`);
  return data;
}

export function inputForm({ audio, text }) {
  const form = new FormData();
  if (text) form.append('text', text);
  if (audio) form.append('audio', audio, `recording.${audio.type.includes('mp4') ? 'm4a' : 'webm'}`);
  return form;
}
