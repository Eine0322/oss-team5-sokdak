export async function createTopic(code, { title, description }) {
  const res = await fetch(`/api/projects/${encodeURIComponent(code)}/topics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ title, description }),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw Object.assign(new Error(data?.error?.message ?? 'request failed'), {
      status: res.status,
      code: data?.error?.code,
    })
  }

  return data
}