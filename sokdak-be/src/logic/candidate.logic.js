import { randomInt, randomUUID } from 'node:crypto'

// 안건별 후보 목록 조회
export function getTopicCandidates(publicOpinions, topicId) {
  return publicOpinions.filter((candidate) => candidate.topicId === topicId)
}

// 신규 공개 후보 생성
export function createCandidate(topicId, representativeText) {
  return {
    id: randomUUID(),
    topicId,
    representativeText,
    createdAt: new Date().toISOString(),
  }
}

// 후보 공개 순서 무작위 결정
export function shuffleCandidateIds(candidates) {
  const ids = candidates.map((candidate) => candidate.id)

  for (let i = ids.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)

    const temp = ids[i]
    ids[i] = ids[j]
    ids[j] = temp
  }

  return ids
}

// 전원 의견 제출 여부 확인
export function hasEveryoneConfirmed(opinions, topic) {
  const confirmedIds = new Set(
    opinions
      .filter((opinion) => opinion.topicId === topic.id && opinion.status === 'CONFIRMED')
      .map((opinion) => opinion.participantId),
  )

  return topic.participantIds.length > 0 && topic.participantIds.every((id) => confirmedIds.has(id))
}

// 의견 최종 제출 처리
export function confirmOpinion(opinion, candidateId) {
  const now = new Date().toISOString()

  opinion.finalText = opinion.reviewText
  opinion.publicOpinionId = candidateId
  opinion.status = 'CONFIRMED'
  opinion.confirmedAt = now
  opinion.updatedAt = now
}

// 전원 제출 후 안건 상태 변경
export function updateTopicAfterConfirmation(data, topic) {
  if (topic.status !== 'COLLECTING') {
    return
  }

  if (!hasEveryoneConfirmed(data.opinions, topic)) {
    return
  }

  const candidates = getTopicCandidates(data.publicOpinions, topic.id)

  if (candidates.length === 0) {
    throw new Error('No candidates found for confirmed topic')
  }

  // 전원 제출 시 공개 순서를 한 번만 결정
  topic.publicOpinionOrder = shuffleCandidateIds(candidates)

  // 후보가 하나인 경우 투표 없이 자동 확정
  if (candidates.length === 1) {
    topic.status = 'COMPLETED'
    topic.completionReason = 'SINGLE_CANDIDATE'
    topic.winningPublicOpinionIds = [candidates[0].id]
    topic.completedAt = new Date().toISOString()

    return
  }

  // 후보가 두 개 이상인 경우 투표 시작
  topic.status = 'VOTING'
  topic.completionReason = null
  topic.winningPublicOpinionIds = []
}

// 익명 공개 후보 응답 생성
export function getPublicCandidates(publicOpinions, topic) {
  const candidates = getTopicCandidates(publicOpinions, topic.id)

  const candidateMap = new Map(candidates.map((candidate) => [candidate.id, candidate]))

  const order = topic.publicOpinionOrder

  if (
    !Array.isArray(order) ||
    order.length !== candidates.length ||
    new Set(order).size !== candidates.length
  ) {
    throw new Error('Invalid candidate order')
  }

  return order.map((candidateId, index) => {
    const candidate = candidateMap.get(candidateId)

    if (!candidate) {
      throw new Error('Candidate not found')
    }

    return {
      id: candidate.id,
      text: candidate.representativeText,
      order: index + 1,
    }
  })
}
