import { Router } from 'express'

import { authenticateTopicParticipant } from '../auth/participant-session.js'
import {
  calculateVoteResults,
  createVote,
  getVoteParticipation,
  hasParticipantVoted,
  isValidCandidate,
  updateTopicAfterVoting,
} from '../logic/vote.logic.js'
import { getPublicCandidates } from '../logic/candidate.logic.js'
import { store } from '../storage/json-store.js'

const voteRouter = Router()

// 투표 처리 오류
class VoteError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

// 공통 오류 응답
function handleVoteError(res, error) {
  if (error instanceof VoteError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        retryable: false,
      },
    })
  }

  console.error('Failed to process vote:', error.name)

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: '투표 처리 중 오류가 발생했어요.',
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

    throw new VoteError(auth.status, auth.code, errorMessages[auth.code])
  }

  return auth
}

// 익명 투표 제출
// POST /api/topics/:topicId/votes
voteRouter.post('/:topicId/votes', async (req, res) => {
  const { topicId } = req.params
  const { candidateId } = req.body ?? {}

  res.set('Cache-Control', 'no-store')

  try {
    // 후보 ID 입력값 검증
    if (typeof candidateId !== 'string' || !candidateId.trim()) {
      throw new VoteError(400, 'VALIDATION_ERROR', '투표할 후보를 선택해 주세요.')
    }

    const result = await store.update((data) => {
      const { topic, me } = getAuthenticatedTopic(data, topicId, req.headers.cookie)

      // 투표 진행 상태 확인
      if (topic.status !== 'VOTING') {
        throw new VoteError(
          409,
          'INVALID_TOPIC_STATE',
          '현재 투표를 진행할 수 있는 단계가 아닙니다.',
        )
      }

      // 중복 투표 확인
      const alreadyVoted = hasParticipantVoted(data.votes, topic.id, me.id)

      if (alreadyVoted) {
        throw new VoteError(409, 'ALREADY_VOTED', '이미 투표를 완료했습니다.')
      }

      // 해당 안건의 공개 후보인지 확인
      const validCandidate = isValidCandidate(data.publicOpinions, topic, candidateId)

      if (!validCandidate) {
        throw new VoteError(400, 'INVALID_CANDIDATE', '유효하지 않은 투표 후보입니다.')
      }

      // 투표 기록 생성 및 저장
      const vote = createVote(topic.id, me.id, candidateId)

      data.votes.push(vote)

      // 전원 투표 완료 여부 확인 및 결과 확정
      updateTopicAfterVoting(data, topic)

      return {
        hasVoted: true,
        topicStatus: topic.status,
      }
    })

    return res.status(200).json(result)
  } catch (error) {
    return handleVoteError(res, error)
  }
})

// 투표 참여 현황 조회
// GET /api/topics/:topicId/votes/status
voteRouter.get('/:topicId/votes/status', async (req, res) => {
  const { topicId } = req.params

  res.set('Cache-Control', 'no-store')

  try {
    const data = await store.read()

    const { topic, me } = getAuthenticatedTopic(data, topicId, req.headers.cookie)

    // 투표 진행 또는 종료 상태 확인
    if (topic.status !== 'VOTING' && topic.status !== 'COMPLETED') {
      throw new VoteError(409, 'INVALID_TOPIC_STATE', '아직 투표가 시작되지 않았습니다.')
    }

    // 단일 후보로 자동 확정된 경우
    if (topic.completionReason === 'SINGLE_CANDIDATE') {
      return res.status(200).json({
        status: 'COMPLETED',
        completionReason: 'SINGLE_CANDIDATE',
        hasVoted: false,
        participation: null,
      })
    }

    // 본인 투표 여부 확인
    const hasVoted = hasParticipantVoted(data.votes, topic.id, me.id)

    // 전체 투표 참여 현황 계산
    const participation = getVoteParticipation(data, topic)

    return res.status(200).json({
      status: topic.status,
      completionReason: topic.completionReason ?? null,
      hasVoted,
      participation,
    })
  } catch (error) {
    return handleVoteError(res, error)
  }
})

// 확정 결과 조회
// GET /api/topics/:topicId/results
voteRouter.get('/:topicId/results', async (req, res) => {
  const { topicId } = req.params

  res.set('Cache-Control', 'no-store')

  try {
    const data = await store.read()

    const { topic } = getAuthenticatedTopic(data, topicId, req.headers.cookie)

    // 투표 완료 전에는 결과 조회 불가
    if (topic.status !== 'COMPLETED') {
      throw new VoteError(
        409,
        'RESULT_NOT_READY',
        '아직 확정 결과를 조회할 수 없습니다.',
      )
    }

    // 단일 후보 자동 확정 결과
    if (topic.completionReason === 'SINGLE_CANDIDATE') {
      const candidates = getPublicCandidates(data.publicOpinions, topic)

      return res.status(200).json({
        status: 'COMPLETED',
        completionReason: 'SINGLE_CANDIDATE',
        winningCandidateIds: topic.winningPublicOpinionIds,
        candidates,
      })
    }

    // 투표 완료 결과 집계
    const results = calculateVoteResults(data, topic)

    return res.status(200).json({
      status: 'COMPLETED',
      completionReason: topic.completionReason,
      totalVotes: results.totalVotes,
      winningCandidateIds: results.winningCandidateIds,
      candidates: results.candidates,
    })
  } catch (error) {
    return handleVoteError(res, error)
  }
})

export default voteRouter
