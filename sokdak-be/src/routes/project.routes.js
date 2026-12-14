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

// 프로젝트 참여 코드 생성
function generateProjectCode(projects) {
  let code

  do {
    code = Array.from({ length: 6 }, () => codeCharacters[randomInt(codeCharacters.length)]).join(
      '',
    )
  } while (projects.some((project) => project.code === code))

  return code
}

// 프로젝트 기본 응답 생성
function createProjectResponse(project, participantCount) {
  return {
    code: project.code,
    name: project.name,
    status: project.status,
    expectedParticipantCount: project.expectedParticipantCount,
    participantCount,
  }
}

// 본인 참여 정보 응답 생성
function createParticipantResponse(participant, project) {
  return {
    id: participant.id,
    nickname: participant.nickname,
    isCreator: participant.id === project.creatorParticipantId,
    tokenExpiresAt: participant.tokenExpiresAt,
  }
}

// 프로젝트 입장 중 발생하는 오류
class ProjectError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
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

      const newProject = {
        id: projectId,
        code,
        name: projectName,
        expectedParticipantCount,
        status: 'RECRUITING',
        creatorParticipantId,
        createdAt,
      }

      const creator = {
        id: creatorParticipantId,
        projectId,
        nickname: creatorNickname,
        tokenHash: session.tokenHash,
        tokenExpiresAt: session.tokenExpiresAt,
        joinedAt: createdAt,
      }

      data.projects.push(newProject)
      data.participants.push(creator)

      return {
        project: createProjectResponse(newProject, 1),
        me: createParticipantResponse(creator, newProject),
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

    const me = authenticateProjectParticipant(data, project, req.headers.cookie)

    // 미참여자는 프로젝트 기본 정보만 조회
    if (!me) {
      return res.status(200).json({
        project: {
          code: project.code,
          name: project.name,
          status: project.status,
        },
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
        ...createProjectResponse(project, participants.length),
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

// 프로젝트 참여자 입장 및 모집 마감
// POST /api/projects/:code/participants
projectRouter.post('/:code/participants', async (req, res) => {
  const code = req.params.code.trim().toUpperCase()
  const { nickname } = req.body ?? {}

  const participantNickname = typeof nickname === 'string' ? nickname.trim() : ''

  res.set('Cache-Control', 'no-store')

  try {
    const result = await store.update((data) => {
      // 프로젝트 존재 여부 확인
      const project = data.projects.find((entry) => entry.code === code)

      if (!project) {
        throw new ProjectError(404, 'PROJECT_NOT_FOUND', '존재하지 않는 프로젝트입니다.')
      }

      // 해당 프로젝트 참여자 목록 조회
      const participants = data.participants.filter(
        (participant) => participant.projectId === project.id,
      )

      // 기존 참여자 인증
      const existingParticipant = authenticateProjectParticipant(data, project, req.headers.cookie)

      // 기존 참여자 재접속
      if (existingParticipant) {
        return {
          status: 200,
          project: createProjectResponse(project, participants.length),
          me: existingParticipant,
        }
      }

      // 닉네임 유효성 검사
      if (!participantNickname) {
        throw new ProjectError(400, 'VALIDATION_ERROR', '닉네임을 입력해 주세요.')
      }

      // 프로젝트 내 닉네임 중복 검사
      const isNicknameTaken = participants.some(
        (participant) => participant.nickname === participantNickname,
      )

      if (isNicknameTaken) {
        throw new ProjectError(409, 'NICKNAME_TAKEN', '이미 사용 중인 닉네임입니다.')
      }

      // 모집 마감 및 정원 초과 확인
      if (
        project.status !== 'RECRUITING' ||
        participants.length >= project.expectedParticipantCount
      ) {
        throw new ProjectError(409, 'PROJECT_FULL', '모집이 마감된 프로젝트입니다.')
      }

      // 신규 참여자 세션 생성
      const now = Date.now()
      const session = createParticipantSession(now)

      const newParticipant = {
        id: randomUUID(),
        projectId: project.id,
        nickname: participantNickname,
        tokenHash: session.tokenHash,
        tokenExpiresAt: session.tokenExpiresAt,
        joinedAt: new Date(now).toISOString(),
      }

      // 신규 참여자 저장
      data.participants.push(newParticipant)

      const participantCount = participants.length + 1

      // 정원 충족 시 프로젝트 활성화
      if (participantCount === project.expectedParticipantCount) {
        project.status = 'ACTIVE'
      }

      return {
        status: 201,
        project: createProjectResponse(project, participantCount),
        me: createParticipantResponse(newParticipant, project),
        session,
      }
    })

    // 신규 참여자에게만 쿠키 발급
    if (result.session) {
      setParticipantCookie(res, result.project.code, result.session)
    }

    return res.status(result.status).json({
      project: result.project,
      me: result.me,
    })
  } catch (error) {
    if (error instanceof ProjectError) {
      return res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
          retryable: false,
        },
      })
    }

    console.error('Failed to join project:', error)

    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '프로젝트 입장에 실패했어요.',
        retryable: false,
      },
    })
  }
})

// 내 참여 정보 조회
// GET /api/projects/:code/me
projectRouter.get('/:code/me', async (req, res) => {
  const code = req.params.code.trim().toUpperCase()

  res.set('Cache-Control', 'no-store')

  try {
    const data = await store.read()

    // 프로젝트 존재 여부 확인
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

    // 참여자 쿠키 및 토큰 만료 여부 확인
    const me = authenticateProjectParticipant(data, project, req.headers.cookie)

    if (!me) {
      return res.status(401).json({
        error: {
          code: 'PARTICIPANT_SESSION_INVALID',
          message: '참여 정보를 확인할 수 없어요. 기존 브라우저에서 다시 접속해 주세요.',
          retryable: false,
        },
      })
    }

    return res.status(200).json(me)
  } catch (error) {
    console.error('Failed to get my participation:', error)

    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '참여 정보를 불러오지 못했어요.',
        retryable: false,
      },
    })
  }
})

export default projectRouter

const TOPIC_TITLE_MAX_LENGTH = 100
const TOPIC_DESCRIPTION_MAX_LENGTH = 1000

// 안건 생성
// POST /api/projects/:code/topics
projectRouter.post('/:code/topics', async (req, res) => {
  const code = req.params.code.trim().toUpperCase()
  const { title, description = '' } = req.body ?? {}

  res.set('Cache-Control', 'no-store')

  try {
    const topic = await store.update((data) => {
      // 프로젝트 존재 여부 확인
      const project = data.projects.find((entry) => entry.code === code)

      if (!project) {
        throw new ProjectError(404, 'PROJECT_NOT_FOUND', '존재하지 않는 프로젝트입니다.')
      }

      // 참여자 쿠키 및 토큰 만료 여부 확인
      const me = authenticateProjectParticipant(data, project, req.headers.cookie)

      if (!me) {
        throw new ProjectError(
          401,
          'PARTICIPANT_SESSION_INVALID',
          '참여 정보를 확인할 수 없어요. 기존 브라우저에서 다시 접속해 주세요.',
        )
      }

      // 모집 마감(정원 충족) 확인
      if (project.status !== 'ACTIVE') {
        throw new ProjectError(
          409,
          'PROJECT_NOT_ACTIVE',
          '참여자 모집이 끝나야 안건을 등록할 수 있어요.',
        )
      }

      // 제목·설명 유효성 검사
      if (typeof title !== 'string' || typeof description !== 'string') {
        throw new ProjectError(400, 'VALIDATION_ERROR', '안건 제목과 설명을 확인해 주세요.')
      }

      const topicTitle = title.trim()
      const topicDescription = description.trim()

      if (
        !topicTitle ||
        topicTitle.length > TOPIC_TITLE_MAX_LENGTH ||
        topicDescription.length > TOPIC_DESCRIPTION_MAX_LENGTH
      ) {
        throw new ProjectError(
          400,
          'VALIDATION_ERROR',
          `안건 제목은 1~${TOPIC_TITLE_MAX_LENGTH}자로 입력해 주세요.`,
        )
      }

      // 생성 시점의 참여자 목록을 안건 대상으로 고정
      const participantIds = data.participants
        .filter((participant) => participant.projectId === project.id)
        .map((participant) => participant.id)

      const newTopic = {
        id: randomUUID(),
        projectId: project.id,
        title: topicTitle,
        description: topicDescription,
        status: 'COLLECTING',
        participantIds,
        createdByParticipantId: me.id,
        createdAt: new Date().toISOString(),
      }

      // 신규 안건 저장
      data.topics.push(newTopic)

      return newTopic
    })

    // 명세서 05번 응답 필드만 반환
    return res.status(201).json({
      id: topic.id,
      title: topic.title,
      description: topic.description,
      status: topic.status,
      createdAt: topic.createdAt,
    })
  } catch (error) {
    if (error instanceof ProjectError) {
      return res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
          retryable: false,
        },
      })
    }

    console.error('Failed to create topic:', error)

    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '안건을 저장하지 못했어요.',
        retryable: false,
      },
    })
  }
})
