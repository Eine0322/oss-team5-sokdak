import { randomInt, randomUUID } from 'node:crypto'
import { Router } from 'express'

import {
  authenticateProjectParticipant,
  createParticipantSession,
  setParticipantCookie,
} from '../auth/participant-session.js'
import { store } from '../storage/json-store.js'

const projectRouter = Router()
const codeCharacters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

function generateProjectCode(projects) {
  let code

  do {
    code = Array.from({ length: 6 }, () => codeCharacters[randomInt(codeCharacters.length)]).join(
      '',
    )
  } while (projects.some((project) => project.code === code))

  return code
}

// 프로젝트 생성 및 방장 등록
// POST /api/projects
projectRouter.post('/', async (req, res) => {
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

// 프로젝트 조회
// GET /api/projects/:code
projectRouter.get('/:code', async (req, res) => {
  const code = req.params.code.trim().toUpperCase()

  res.set('Cache-Control', 'no-store')

  try {
    const data = await store.read()

    const project = data.projects.find((entry) => entry.code === code)

    if (!project) {
      return res.status(404).json({
        error: {
          code: 'PROJECT_NOT_FOUND',
          message: '존재하지 않는 프로젝트입니다.',
          retryable: false,
        },
      })
    }

    const projectInfo = {
      code: project.code,
      name: project.name,
      status: project.status,
    }

    const me = authenticateProjectParticipant(data, project, req.headers.cookie)

    // 미참여자는 프로젝트 기본 정보만 조회
    if (!me) {
      return res.status(200).json({
        project: projectInfo,
      })
    }

    // 해당 프로젝트의 참여자 목록 조회
    const participants = data.participants
      .filter((participant) => participant.projectId === project.id)
      .map((participant) => ({
        nickname: participant.nickname,
        isCreator: participant.id === project.creatorParticipantId,
      }))

    return res.status(200).json({
      project: {
        ...projectInfo,
        expectedParticipantCount: project.expectedParticipantCount,
        participantCount: participants.length,
        participants,
      },
    })
  } catch (error) {
    console.error('Failed to get project:', error)

    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '프로젝트 정보를 불러오지 못했어요.',
        retryable: false,
      },
    })
  }
})

export default projectRouter
