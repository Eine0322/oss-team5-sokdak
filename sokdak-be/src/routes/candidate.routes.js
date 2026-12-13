import { Router } from 'express'

import { authenticateTopicParticipant } from '../auth/participant-session.js'
import {
  confirmOpinion,
  createCandidate,
  getPublicCandidates,
  getTopicCandidates,
  updateTopicAfterConfirmation,
} from '../logic/candidate.logic.js'
import { findMyOpinion, isValidOpinionText } from '../logic/opinion.logic.js'
import { getSubmissionStatus } from '../logic/topic.logic.js'
import {
  matchCandidate,
  CANDIDATE_MATCH_PROMPT_VERSION,
} from '../services/candidate-match.service.js'
import { store } from '../storage/json-store.js'
import { isOpinionNormalizing } from './opinion.routes.js'

const candidateRouter = Router()

// 동일 의견의 중복 제출 방지
const confirmingOpinions = new Set()

// 후보 목록 변경 시 재판별 최대 횟수
const MAX_MATCH_ATTEMPTS = 3

class CandidateError extends Error {
  constructor(status, code, message, retryable = false) {
    super(message)
    this.status = status
    this.code = code
    this.retryable = retryable
  }
}

// 후보 목록 변경 감지
class CandidateVersionError extends Error {}

// 공통 오류 응답
function handleCandidateError(res, error) {
  if (error instanceof CandidateError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        retryable: error.retryable,
      },
    })
  }

  console.error('Failed to process candidate:', error.name)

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

    throw new CandidateError(auth.status, auth.code, errorMessages[auth.code])
  }

  return auth
}

// 최종 제출 가능 여부 확인
function validateConfirmation(topic, opinion, reviewVersion) {
  if (topic.status !== 'COLLECTING') {
    throw new CandidateError(
      409,
      'INVALID_TOPIC_STATE',
      '현재 의견을 제출할 수 있는 단계가 아닙니다.',
    )
  }

  if (!opinion) {
    throw new CandidateError(404, 'OPINION_NOT_FOUND', '저장된 의견이 없습니다.')
  }

  if (opinion.status === 'CONFIRMED') {
    throw new CandidateError(409, 'OPINION_ALREADY_CONFIRMED', '이미 제출이 완료된 의견입니다.')
  }

  if (isOpinionNormalizing(opinion)) {
    throw new CandidateError(409, 'OPINION_PROCESSING', '현재 의견을 처리하고 있습니다.', true)
  }

  if (opinion.status !== 'REVIEW_REQUIRED' || !isValidOpinionText(opinion.reviewText)) {
    throw new CandidateError(409, 'REVIEW_REQUIRED', '공개할 의견을 먼저 확인해 주세요.')
  }

  if (opinion.reviewVersion !== reviewVersion) {
    throw new CandidateError(
      409,
      'VERSION_CONFLICT',
      '의견이 변경되었습니다. 다시 불러와 확인해 주세요.',
    )
  }
}

// 동일 의견 판별
async function findMatchingCandidate(topic, reviewText, candidates) {
  try {
    return await matchCandidate(topic, reviewText, candidates)
  } catch (error) {
    if (error.code === 'LLM_TIMEOUT') {
      throw new CandidateError(
        504,
        'CANDIDATE_MATCH_TIMEOUT',
        'AI 응답이 지연되고 있어요. 잠시 후 다시 제출해 주세요.',
        true,
      )
    }

    if (error.code === 'LLM_RATE_LIMIT') {
      throw new CandidateError(
        502,
        'CANDIDATE_MATCH_FAILED',
        'AI 요청이 많아요. 잠시 후 다시 제출해 주세요.',
        true,
      )
    }

    throw new CandidateError(
      502,
      'CANDIDATE_MATCH_FAILED',
      '동일 의견을 확인하지 못했어요. 다시 제출해 주세요.',
      true,
    )
  }
}

// 의견 최종 제출 및 동일 의견 병합
// POST /api/topics/:topicId/opinions/me/confirm
candidateRouter.post('/:topicId/opinions/me/confirm', async (req, res) => {
  const { topicId } = req.params
  const { reviewVersion } = req.body ?? {}

  res.set('Cache-Control', 'no-store')

  let processingId = null

  try {
    if (!Number.isSafeInteger(reviewVersion) || reviewVersion < 1) {
      throw new CandidateError(400, 'VALIDATION_ERROR', '올바른 검토 문구 버전을 입력해 주세요.')
    }

    const initialData = await store.read()

    const initialAuth = getAuthenticatedTopic(initialData, topicId, req.headers.cookie)

    const initialOpinion = findMyOpinion(initialData.opinions, topicId, initialAuth.me.id)

    validateConfirmation(initialAuth.topic, initialOpinion, reviewVersion)

    // 동일 의견 중복 제출 방지
    if (confirmingOpinions.has(initialOpinion.id)) {
      throw new CandidateError(409, 'OPINION_PROCESSING', '현재 의견을 제출하고 있습니다.', true)
    }

    processingId = initialOpinion.id
    confirmingOpinions.add(processingId)

    for (let attempt = 0; attempt < MAX_MATCH_ATTEMPTS; attempt++) {
      const data = await store.read()

      const { topic, me } = getAuthenticatedTopic(data, topicId, req.headers.cookie)

      const opinion = findMyOpinion(data.opinions, topic.id, me.id)

      validateConfirmation(topic, opinion, reviewVersion)

      const candidateVersion = topic.candidateVersion ?? 0

      const candidates = getTopicCandidates(data.publicOpinions, topic.id)

      // 외부 LLM을 통한 동일 의견 판별
      const matchedCandidateId = await findMatchingCandidate(topic, opinion.reviewText, candidates)

      try {
        const result = await store.update((latestData) => {
          // 판별 완료 후 최신 데이터 재검증
          const latestAuth = getAuthenticatedTopic(latestData, topicId, req.headers.cookie)

          const latestTopic = latestAuth.topic

          const latestOpinion = findMyOpinion(latestData.opinions, latestTopic.id, latestAuth.me.id)

          validateConfirmation(latestTopic, latestOpinion, reviewVersion)

          // 판별 중 원문 또는 검토 문구 변경 확인
          if (
            latestOpinion.id !== opinion.id ||
            latestOpinion.sourceVersion !== opinion.sourceVersion ||
            latestOpinion.reviewText !== opinion.reviewText
          ) {
            throw new CandidateError(
              409,
              'VERSION_CONFLICT',
              '의견이 변경되었습니다. 다시 확인해 주세요.',
            )
          }

          // 다른 참여자의 제출로 후보 목록이 변경된 경우 재판별
          if ((latestTopic.candidateVersion ?? 0) !== candidateVersion) {
            throw new CandidateVersionError()
          }

          let candidateId = matchedCandidateId

          if (candidateId === null) {
            // 동일한 의견이 없는 경우 신규 후보 등록
            const newCandidate = createCandidate(latestTopic.id, latestOpinion.reviewText)

            latestData.publicOpinions.push(newCandidate)

            candidateId = newCandidate.id
            latestTopic.candidateVersion = candidateVersion + 1
          } else {
            // 기존 후보의 안건 소속 재검증
            const candidateExists = latestData.publicOpinions.some(
              (candidate) => candidate.id === candidateId && candidate.topicId === latestTopic.id,
            )

            if (!candidateExists) {
              throw new CandidateVersionError()
            }
          }

          // 의견 최종 확정 및 후보 연결
          confirmOpinion(latestOpinion, candidateId)

          latestOpinion.candidateMatchModel = candidates.length > 0 ? process.env.LLM_MODEL : null

          latestOpinion.candidateMatchPromptVersion =
            candidates.length > 0 ? CANDIDATE_MATCH_PROMPT_VERSION : null

          // 전원 제출 여부 및 투표 시작 조건 확인
          updateTopicAfterConfirmation(latestData, latestTopic)

          return {
            opinionStatus: latestOpinion.status,
            topicStatus: latestTopic.status,
          }
        })

        return res.status(200).json(result)
      } catch (error) {
        if (error instanceof CandidateVersionError) {
          continue
        }

        throw error
      }
    }

    throw new CandidateError(
      409,
      'VERSION_CONFLICT',
      '다른 의견이 등록되고 있어요. 다시 제출해 주세요.',
      true,
    )
  } catch (error) {
    return handleCandidateError(res, error)
  } finally {
    if (processingId !== null) {
      confirmingOpinions.delete(processingId)
    }
  }
})

// 의견 공개 상태 및 익명 후보 조회
// GET /api/topics/:topicId/opinions
candidateRouter.get('/:topicId/opinions', async (req, res) => {
  const { topicId } = req.params

  res.set('Cache-Control', 'no-store')

  try {
    const data = await store.read()

    const { topic } = getAuthenticatedTopic(data, topicId, req.headers.cookie)

    // 전원 제출 전에는 제출 현황만 반환
    if (topic.status === 'COLLECTING') {
      const submission = getSubmissionStatus(data, topic)

      return res.status(200).json({
        status: topic.status,
        submission,
      })
    }

    // 투표 진행 또는 완료 상태에서 익명 후보 공개
    if (topic.status === 'VOTING' || topic.status === 'COMPLETED') {
      const candidates = getPublicCandidates(data.publicOpinions, topic)

      return res.status(200).json({
        status: topic.status,
        candidates,
      })
    }

    throw new CandidateError(409, 'INVALID_TOPIC_STATE', '현재 의견을 조회할 수 없는 단계입니다.')
  } catch (error) {
    return handleCandidateError(res, error)
  }
})

export default candidateRouter
