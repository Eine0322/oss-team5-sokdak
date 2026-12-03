import { randomInt, randomUUID } from 'node:crypto'
import express from 'express'

import { createParticipantSession, setParticipantCookie } from './auth/participant-session.js'
import { requireSameOrigin } from './auth/same-origin.js'
import { store } from './storage/json-store.js'

const app = express()
const port = process.env.PORT ?? 3000
const codeCharacters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

app.use('/api', requireSameOrigin)
app.use(express.json())

function generateProjectCode(projects) {
  let code

  do {
    code = Array.from({ length: 6 }, () => codeCharacters[randomInt(codeCharacters.length)]).join(
      '',
    )
  } while (projects.some((project) => project.code === code))

  return code
}

app.post('/api/projects', async (req, res) => {
  const { name, expectedParticipantCount, nickname } = req.body ?? {}

  const projectName = typeof name === 'string' ? name.trim() : ''
  const creatorNickname = typeof nickname === 'string' ? nickname.trim() : ''

  if (
    !projectName ||
    !creatorNickname ||
    !Number.isSafeInteger(expectedParticipantCount) ||
    expectedParticipantCount < 3
  ) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: '프로젝트 이름과 닉네임을 입력하고, 정원은 3명 이상의 정수로 입력해 주세요.',
        retryable: false,
      },
    })
  }

  try {
    const { project, me, session } = await store.update((data) => {
      const now = Date.now()
      const createdAt = new Date(now).toISOString()
      const session = createParticipantSession(now)
      const projectId = randomUUID()
      const creatorParticipantId = randomUUID()
      const code = generateProjectCode(data.projects)

      data.projects.push({
        id: projectId,
        code,
        name: projectName,
        expectedParticipantCount,
        status: 'RECRUITING',
        creatorParticipantId,
        createdAt,
      })

      data.participants.push({
        id: creatorParticipantId,
        projectId,
        nickname: creatorNickname,
        tokenHash: session.tokenHash,
        tokenExpiresAt: session.tokenExpiresAt,
        joinedAt: createdAt,
      })

      return {
        project: {
          code,
          name: projectName,
          status: 'RECRUITING',
          expectedParticipantCount,
          participantCount: 1,
        },
        me: {
          id: creatorParticipantId,
          nickname: creatorNickname,
          isCreator: true,
          tokenExpiresAt: session.tokenExpiresAt,
        },
        session,
      }
    })

    setParticipantCookie(res, project.code, session)
    return res.status(201).json({ project, me })
  } catch (error) {
    console.error('Failed to create project:', error)

    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '프로젝트를 저장하지 못했어요.',
        retryable: false,
      },
    })
  }
})

app.listen(port, '0.0.0.0', () => {
  console.log(`Express listening on port ${port}`)
})
