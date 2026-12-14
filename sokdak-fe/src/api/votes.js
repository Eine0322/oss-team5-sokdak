async function requestVoteApi(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    cache: 'no-store',
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.error?.message || '요청에 실패했습니다.');
    error.code = data.error?.code;
    error.retryable = data.error?.retryable;
    throw error;
  }

  return data;
}

// 익명 후보 조회 (#13)
export async function getVoteCandidates(topicId) {
  return requestVoteApi(`/api/topics/${topicId}/opinions`);
}

// 투표 제출 (#14)
export async function submitVote(topicId, candidateId) {
  return requestVoteApi(`/api/topics/${topicId}/votes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ candidateId }),
  });
}

// 투표 참여 현황 조회 (#15)
export async function getVoteStatus(topicId) {
  return requestVoteApi(`/api/topics/${topicId}/votes/status`);
}
