export async function createTopic(code, { title, description }) {
  const res = await fetch(`/api/projects/${code}/topics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ title, description }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error('request failed'), { status: res.status });
  }
  return data;
}