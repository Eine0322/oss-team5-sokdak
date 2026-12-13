import { randomUUID } from 'node:crypto'

import { getPublicCandidates } from './candidate.logic.js'

// 안건별 투표 목록 조회
export function getTopicVotes(votes, topicId) {
  return votes.filter((vote) => vote.topicId === topicId)
}

// 본인 투표 여부 확인
export function hasParticipantVoted(votes, topicId, participantId) {
  return votes.some((vote) => vote.topicId === topicId && vote.participantId === participantId)
}

// 투표 후보 유효성 검사
export function isValidCandidate(publicOpinions, topic, candidateId) {
  return (
    Array.isArray(topic.publicOpinionOrder) &&
    topic.publicOpinionOrder.includes(candidateId) &&
    publicOpinions.some(
      (candidate) => candidate.id === candidateId && candidate.topicId === topic.id,
    )
  )
}

// 신규 투표 생성
export function createVote(topicId, participantId, candidateId) {
  return {
    id: randomUUID(),
    topicId,
    participantId,
    publicOpinionId: candidateId,
    submittedAt: new Date().toISOString(),
  }
}

// 투표 참여 현황 계산
export function getVoteParticipation(data, topic) {
  const participantIds = new Set(topic.participantIds)

  const votedIds = new Set(
    data.votes
      .filter((vote) => vote.topicId === topic.id && participantIds.has(vote.participantId))
      .map((vote) => vote.participantId),
  )

  const pendingNicknames = data.participants
    .filter(
      (participant) =>
        participant.projectId === topic.projectId &&
        participantIds.has(participant.id) &&
        !votedIds.has(participant.id),
    )
    .map((participant) => participant.nickname)

  return {
    total: participantIds.size,
    voted: votedIds.size,
    pendingNicknames,
  }
}

// 전원 투표 완료 여부 확인
export function hasEveryoneVoted(votes, topic) {
  const votedIds = new Set(getTopicVotes(votes, topic.id).map((vote) => vote.participantId))

  return topic.participantIds.length > 0 && topic.participantIds.every((id) => votedIds.has(id))
}

// 득표율 계산
export function calculateVoteRate(voteCount, totalVotes) {
  if (totalVotes === 0) {
    return 0
  }

  return Math.round((voteCount / totalVotes) * 1000) / 10
}

// 후보별 득표수 및 득표율 계산
export function calculateVoteResults(data, topic) {
  const candidates = getPublicCandidates(data.publicOpinions, topic)

  const votes = getTopicVotes(data.votes, topic.id)

  const voteCounts = new Map(candidates.map((candidate) => [candidate.id, 0]))

  const participantIds = new Set(topic.participantIds)
  const countedParticipants = new Set()

  for (const vote of votes) {
    if (
      !participantIds.has(vote.participantId) ||
      !voteCounts.has(vote.publicOpinionId) ||
      countedParticipants.has(vote.participantId)
    ) {
      continue
    }

    countedParticipants.add(vote.participantId)

    const currentCount = voteCounts.get(vote.publicOpinionId)

    voteCounts.set(vote.publicOpinionId, currentCount + 1)
  }

  const totalVotes = countedParticipants.size

  const results = candidates.map((candidate) => {
    const voteCount = voteCounts.get(candidate.id)

    return {
      id: candidate.id,
      text: candidate.text,
      order: candidate.order,
      voteCount,
      voteRate: calculateVoteRate(voteCount, totalVotes),
    }
  })

  // 최다 득표수 계산
  const maxVoteCount = results.reduce((max, candidate) => Math.max(max, candidate.voteCount), 0)

  // 공동 1위 후보 포함
  const winningCandidateIds = results
    .filter((candidate) => maxVoteCount > 0 && candidate.voteCount === maxVoteCount)
    .map((candidate) => candidate.id)

  return {
    totalVotes,
    winningCandidateIds,
    candidates: results,
  }
}

// 전원 투표 완료 시 안건 종료 처리
export function updateTopicAfterVoting(data, topic) {
  if (topic.status !== 'VOTING') {
    return
  }

  if (!hasEveryoneVoted(data.votes, topic)) {
    return
  }

  const results = calculateVoteResults(data, topic)

  if (results.totalVotes !== topic.participantIds.length) {
    throw new Error('Invalid vote data')
  }

  topic.status = 'COMPLETED'
  topic.completionReason = 'VOTE_COMPLETED'
  topic.winningPublicOpinionIds = results.winningCandidateIds
  topic.completedAt = new Date().toISOString()
}
