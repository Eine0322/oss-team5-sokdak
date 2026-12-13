import { Router } from 'express'

import { authenticateTopicParticipant } from '../auth/participant-session.js'
import {
  createOpinion,
  createOpinionResponse,
  findMyOpinion,
  isValidOpinionText,
  isValidVersion,
  updateOriginalText,
  updateReviewText,
} from '../logic/opinion.logic.js'
import { store } from '../storage/json-store.js'

const opinionRouter = Router()

// 의견 처리 오류
class OpinionError extends Error {
  constructor(status, code, message, retryable = false) {
    super(message)
    this.status = status
    this.code = code
    this.retryable = retryable
  }
}

// 공통 오류 응답
function handleOpinionError(res, error) {
  if (error instanceof OpinionError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        retryable: error.retryable,
      },
    })
  }

  console.error('Failed to process opinion:', error.name)

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: '의견 처리 중 오류가 발생했어요.',
      retryable: false,
    },
  })
}

// 안건 참여자 인증
function getAuthenticatedTopic(data, topicId, cookieHeader) {
  const auth = authenticateTopicParticipant(data, topicId, cookieHeader)

  if (auth.status !== 200) {
    const errorMessages = {
      TOPIC_NOT_FOUND: '존재하지 않는 안건입니다.',
      PARTICIPANT_SESSION_INVALID:
        '참여 정보를 확인할 수 없어요. 기존 브라우저에서 다시 접속해 주세요.',
      FORBIDDEN: '해당 안건에 참여할 권한이 없습니다.',
    }

    throw new OpinionError(auth.status, auth.code, errorMessages[auth.code])
  }

  return auth
}

// 의견 수정 가능 여부 확인
function validateEditableOpinion(topic, opinion) {
  if (topic.status !== 'COLLECTING') {
    throw new OpinionError(
      409,
      'INVALID_TOPIC_STATE',
      '현재 의견을 작성할 수 있는 단계가 아닙니다.',
    )
  }

  if (opinion?.status === 'CONFIRMED') {
    throw new OpinionError(409, 'OPINION_ALREADY_CONFIRMED', '이미 제출이 완료된 의견입니다.')
  }
}

// 버전 충돌 오류
function throwVersionConflict() {
  throw new OpinionError(
    409,
    'VERSION_CONFLICT',
    '의견이 변경되었습니다. 다시 불러와 확인해 주세요.',
  )
}

// 본인 의견 조회
// GET /api/topics/:topicId/opinions/me
opinionRouter.get('/:topicId/opinions/me', async (req, res) => {
  const { topicId } = req.params

  res.set('Cache-Control', 'no-store')

  try {
    const data = await store.read()

    const { topic, me } = getAuthenticatedTopic(data, topicId, req.headers.cookie)

    const opinion = findMyOpinion(data.opinions, topic.id, me.id)

    return res.status(200).json(createOpinionResponse(opinion))
  } catch (error) {
    return handleOpinionError(res, error)
  }
})

// 본인 의견 원문 저장 및 수정
// PUT /api/topics/:topicId/opinions/me
opinionRouter.put('/:topicId/opinions/me', async (req, res) => {
  const { topicId } = req.params
  const { originalText, sourceVersion } = req.body ?? {}

  res.set('Cache-Control', 'no-store')

  try {
    if (!isValidOpinionText(originalText)) {
      throw new OpinionError(
        400,
        'VALIDATION_ERROR',
        '의견은 공백 포함 1자 이상 1,000자 이하로 입력해 주세요.',
      )
    }

    if (!isValidVersion(sourceVersion)) {
      throw new OpinionError(400, 'VALIDATION_ERROR', '올바른 원문 버전을 입력해 주세요.')
    }

    const result = await store.update((data) => {
      const { topic, me } = getAuthenticatedTopic(data, topicId, req.headers.cookie)

      const opinion = findMyOpinion(data.opinions, topic.id, me.id)

      validateEditableOpinion(topic, opinion)

      // 최초 의견 저장
      if (!opinion) {
        if (sourceVersion !== null) {
          throwVersionConflict()
        }

        const newOpinion = createOpinion(topic.id, me.id, originalText)

        data.opinions.push(newOpinion)

        return createOpinionResponse(newOpinion)
      }

      // 기존 의견 버전 확인
      if (opinion.sourceVersion !== sourceVersion) {
        throwVersionConflict()
      }

      // 원문 수정
      updateOriginalText(opinion, originalText)

      return createOpinionResponse(opinion)
    })

    return res.status(200).json(result)
  } catch (error) {
    return handleOpinionError(res, error)
  }
})

// 검토 문구 직접 수정
// PATCH /api/topics/:topicId/opinions/me/review
opinionRouter.patch('/:topicId/opinions/me/review', async (req, res) => {
  const { topicId } = req.params
  const { reviewText, sourceVersion, reviewVersion } = req.body ?? {}

  res.set('Cache-Control', 'no-store')

  try {
    if (!isValidOpinionText(reviewText)) {
      throw new OpinionError(
        400,
        'VALIDATION_ERROR',
        '검토 문구는 공백 포함 1자 이상 1,000자 이하로 입력해 주세요.',
      )
    }

    if (
      !Number.isSafeInteger(sourceVersion) ||
      sourceVersion < 1 ||
      !isValidVersion(reviewVersion)
    ) {
      throw new OpinionError(
        400,
        'VALIDATION_ERROR',
        '올바른 원문 및 검토 문구 버전을 입력해 주세요.',
      )
    }

    const result = await store.update((data) => {
      const { topic, me } = getAuthenticatedTopic(data, topicId, req.headers.cookie)

      const opinion = findMyOpinion(data.opinions, topic.id, me.id)

      validateEditableOpinion(topic, opinion)

      // 저장된 원문 존재 여부 확인
      if (!opinion) {
        throw new OpinionError(404, 'OPINION_NOT_FOUND', '저장된 의견이 없습니다.')
      }

      // AI 교정 진행 여부 확인
      if (opinion.status === 'NORMALIZING') {
        throw new OpinionError(
          409,
          'OPINION_PROCESSING',
          '현재 의견을 처리하고 있습니다. 잠시 후 다시 시도해 주세요.',
          true,
        )
      }

      // 원문 및 검토 문구 버전 확인
      if (opinion.sourceVersion !== sourceVersion || opinion.reviewVersion !== reviewVersion) {
        throwVersionConflict()
      }

      // 직접 수정한 검토 문구 저장
      updateReviewText(opinion, reviewText, 'MANUAL')

      return createOpinionResponse(opinion)
    })

    return res.status(200).json(result)
  } catch (error) {
    return handleOpinionError(res, error)
  }
})

export default opinionRouter
