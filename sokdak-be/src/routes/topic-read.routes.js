import { Router } from 'express'

import {
  authenticateProjectParticipant,
  authenticateTopicParticipant,
} from '../auth/participant-session.js'
import {
  createTopicResponse,
  getProjectTopics,
  getSubmissionStatus,
  getMyProgress,
} from '../logic/topic.logic.js'
import { store } from '../storage/json-store.js'

const topicReadRouter = Router()

// 안건 목록 조회
// GET /api/projects/:code/topics
topicReadRouter.get('/projects/:code/topics', async (req, res) => {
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

    // 프로젝트 참여자 인증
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

    // 프로젝트에 포함된 안건 목록 조회
    const topics = getProjectTopics(data.topics, project.id)

    return res.status(200).json({ topics })
  } catch (error) {
    console.error('Failed to get topics:', error)

    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '안건 목록을 불러오지 못했어요.',
        retryable: false,
      },
    })
  }
})

// 안건 상세 조회
// GET /api/topics/:topicId
topicReadRouter.get('/topics/:topicId', async (req, res) => {
  const { topicId } = req.params

  res.set('Cache-Control', 'no-store')

  try {
    const data = await store.read()

    // 안건 존재 여부 및 참여자 인증
    const auth = authenticateTopicParticipant(data, topicId, req.headers.cookie)

    if (auth.status !== 200) {
      const errorMessages = {
        TOPIC_NOT_FOUND: '존재하지 않는 안건입니다.',
        PARTICIPANT_SESSION_INVALID:
          '참여 정보를 확인할 수 없어요. 기존 브라우저에서 다시 접속해 주세요.',
        FORBIDDEN: '해당 안건에 참여할 권한이 없습니다.',
      }

      return res.status(auth.status).json({
        error: {
          code: auth.code,
          message: errorMessages[auth.code],
          retryable: false,
        },
      })
    }

    const { topic, me } = auth

    // 의견 제출 현황 계산
    const submission = getSubmissionStatus(data, topic)

    // 본인 의견 제출 및 투표 여부 확인
    const myProgress = getMyProgress(data, topic, me.id)

    return res.status(200).json({
      ...createTopicResponse(topic),
      submission,
      myProgress,
    })
  } catch (error) {
    console.error('Failed to get topic details:', error)

    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '안건 상세 정보를 불러오지 못했어요.',
        retryable: false,
      },
    })
  }
})

export default topicReadRouter
