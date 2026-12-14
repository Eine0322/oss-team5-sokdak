// 안건 기본 정보 생성
export function createTopicResponse(topic) {
  return {
    id: topic.id,
    title: topic.title,
    description: topic.description,
    status: topic.status,
    createdAt: topic.createdAt,
  }
}

// 프로젝트별 안건 목록 조회
export function getProjectTopics(topics, projectId) {
  return topics.filter((topic) => topic.projectId === projectId).map(createTopicResponse)
}

// 안건별 의견 제출 현황 계산
export function getSubmissionStatus(data, topic) {
  const participantIds = new Set(topic.participantIds)

  const confirmedIds = new Set(
    data.opinions
      .filter(
        (opinion) =>
          opinion.topicId === topic.id &&
          opinion.status === 'CONFIRMED' &&
          participantIds.has(opinion.participantId),
      )
      .map((opinion) => opinion.participantId),
  )

  const pendingNicknames = data.participants
    .filter(
      (participant) =>
        participant.projectId === topic.projectId &&
        participantIds.has(participant.id) &&
        !confirmedIds.has(participant.id),
    )
    .map((participant) => participant.nickname)

  return {
    total: participantIds.size,
    confirmed: confirmedIds.size,
    pendingNicknames,
  }
}

// 본인 의견 제출 및 투표 여부 확인
export function getMyProgress(data, topic, participantId) {
  const opinionConfirmed = data.opinions.some(
    (opinion) =>
      opinion.topicId === topic.id &&
      opinion.participantId === participantId &&
      opinion.status === 'CONFIRMED',
  )

  const hasVoted =
    topic.completionReason !== 'SINGLE_CANDIDATE' &&
    data.votes.some((vote) => vote.topicId === topic.id && vote.participantId === participantId)

  return {
    opinionConfirmed,
    hasVoted,
  }
}
