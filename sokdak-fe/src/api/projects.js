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

export async function getProject(code) {
  const res = await fetch(`/api/projects/${encodeURIComponent(code)}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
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

export async function joinProject(code, { nickname }) {
  const res = await fetch(`/api/projects/${encodeURIComponent(code)}/participants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ nickname }),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw Object.assign(new Error(data?.error?.message ?? 'request failed'), {
      status: res.status,
      code: data?.error?.code,
    })
  }

  if (!data?.project?.code || !data?.me?.id) {
    throw new Error('Invalid participant response')
  }

  return data
}

export async function getMyParticipant(code) {
  const res = await fetch(`/api/projects/${encodeURIComponent(code)}/me`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw Object.assign(new Error(data?.error?.message ?? 'request failed'), {
      status: res.status,
      code: data?.error?.code,
    })
  }

  if (!data?.id) {
    throw new Error('Invalid participant response')
  }

  return data
}
