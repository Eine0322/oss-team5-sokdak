export async function getProjectTopics(code) {
  const res = await fetch(`/api/projects/${encodeURIComponent(code)}/topics`, {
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

  if (!Array.isArray(data?.topics)) {
    throw new Error('Invalid topics response')
  }

  return data
}

export async function getTopicDetail(topicId) {
  const res = await fetch(`/api/topics/${encodeURIComponent(topicId)}`, {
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
    throw new Error('Invalid topic response')
  }

  return data
}
