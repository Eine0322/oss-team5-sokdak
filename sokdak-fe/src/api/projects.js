export async function createProject({ name, expectedParticipantCount, nickname }) {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      name,
      expectedParticipantCount,
      nickname,
    }),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw Object.assign(new Error(data?.error?.message ?? 'request failed'), {
      status: res.status,
      code: data?.error?.code,
    })
  }

  if (!data?.project?.code) {
    throw new Error('Invalid project response')
  }

  return data
}
