import { createHash, randomBytes } from 'node:crypto'

const SESSION_AGE_MS = 30 * 24 * 60 * 60 * 1000
const TOKEN_PATTERN = /^[a-f0-9]{64}$/

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function cookieName(projectCode) {
  return `sokdak_participant_${Buffer.from(projectCode).toString('base64url')}`
}

export function createParticipantSession(now = Date.now()) {
  const token = randomBytes(32).toString('hex')

  return {
    token,
    tokenHash: hashToken(token),
    tokenExpiresAt: new Date(now + SESSION_AGE_MS).toISOString(),
  }
}

export function setParticipantCookie(res, projectCode, { token, tokenExpiresAt }) {
  res.cookie(cookieName(projectCode), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api',
    expires: new Date(tokenExpiresAt),
  })
}

export function authenticateProjectParticipant(data, project, cookieHeader = '', now = Date.now()) {
  const prefix = `${cookieName(project.code)}=`
  const cookies = cookieHeader
    .split(';')
    .map((cookie) => cookie.trim())
    .filter((cookie) => cookie.startsWith(prefix))

  if (cookies.length !== 1) return null

  const token = cookies[0].slice(prefix.length)
  if (!TOKEN_PATTERN.test(token)) return null

  const tokenHash = hashToken(token)
  const participant = data.participants.find(
    (entry) =>
      entry.projectId === project.id &&
      entry.tokenHash === tokenHash &&
      Date.parse(entry.tokenExpiresAt) > now,
  )

  if (!participant) return null

  return {
    id: participant.id,
    nickname: participant.nickname,
    isCreator: participant.id === project.creatorParticipantId,
    tokenExpiresAt: participant.tokenExpiresAt,
  }
}

export function authenticateTopicParticipant(data, topicId, cookieHeader, now) {
  const topic = data.topics.find((entry) => entry.id === topicId)
  const project = topic && data.projects.find((entry) => entry.id === topic.projectId)

  if (!project) return { status: 404, code: 'TOPIC_NOT_FOUND' }

  const me = authenticateProjectParticipant(data, project, cookieHeader, now)

  if (!me) return { status: 401, code: 'PARTICIPANT_SESSION_INVALID' }
  if (!topic.participantIds.includes(me.id)) return { status: 403, code: 'FORBIDDEN' }

  return { status: 200, topic, project, me }
}
