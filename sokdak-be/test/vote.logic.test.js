import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  calculateVoteRate,
  calculateVoteResults,
  hasEveryoneVoted,
  isValidCandidate,
  updateTopicAfterVoting,
} from '../src/logic/vote.logic.js'

// 후보 두 개, 참여자 세 명인 투표 중 안건
function createVotingData(votes) {
  const topic = {
    id: 'topic-1',
    projectId: 'project-1',
    status: 'VOTING',
    participantIds: ['p1', 'p2', 'p3'],
    publicOpinionOrder: ['c1', 'c2'],
  }

  return {
    topic,
    data: {
      publicOpinions: [
        { id: 'c1', topicId: 'topic-1', representativeText: '금요일에 만나요' },
        { id: 'c2', topicId: 'topic-1', representativeText: '토요일에 만나요' },
      ],
      votes,
      participants: [],
    },
  }
}

const vote = (participantId, publicOpinionId, topicId = 'topic-1') => ({
  topicId,
  participantId,
  publicOpinionId,
})

test('득표율: 소수 첫째 자리까지 반올림하고 투표가 없으면 0', () => {
  assert.equal(calculateVoteRate(1, 3), 33.3)
  assert.equal(calculateVoteRate(2, 3), 66.7)
  assert.equal(calculateVoteRate(3, 3), 100)
  assert.equal(calculateVoteRate(0, 0), 0)
})

test('투표 결과: 후보별 득표수와 득표율, 최다 득표 후보를 계산', () => {
  const { data, topic } = createVotingData([vote('p1', 'c1'), vote('p2', 'c1'), vote('p3', 'c2')])
  const results = calculateVoteResults(data, topic)

  assert.equal(results.totalVotes, 3)
  assert.deepEqual(results.winningCandidateIds, ['c1'])
  assert.deepEqual(
    results.candidates.map(({ id, voteCount, voteRate }) => ({ id, voteCount, voteRate })),
    [
      { id: 'c1', voteCount: 2, voteRate: 66.7 },
      { id: 'c2', voteCount: 1, voteRate: 33.3 },
    ],
  )
})

test('투표 결과: 같은 사람의 중복 투표와 참여자가 아닌 사람의 투표는 세지 않음', () => {
  const { data, topic } = createVotingData([
    vote('p1', 'c1'),
    vote('p1', 'c2'),
    vote('outsider', 'c2'),
    vote('p2', 'unknown-candidate'),
  ])
  const results = calculateVoteResults(data, topic)

  assert.equal(results.totalVotes, 1)
  assert.deepEqual(results.winningCandidateIds, ['c1'])
})

test('투표 결과: 동점이면 공동 1위, 투표가 없으면 1위 없음', () => {
  const tied = createVotingData([vote('p1', 'c1'), vote('p2', 'c2')])
  assert.deepEqual(calculateVoteResults(tied.data, tied.topic).winningCandidateIds, ['c1', 'c2'])

  const empty = createVotingData([])
  assert.deepEqual(calculateVoteResults(empty.data, empty.topic).winningCandidateIds, [])
})

test('후보 검사: 이 안건의 공개 순서에 있는 후보만 투표 가능', () => {
  const { data, topic } = createVotingData([])

  assert.equal(isValidCandidate(data.publicOpinions, topic, 'c1'), true)
  assert.equal(isValidCandidate(data.publicOpinions, topic, 'c3'), false)
  assert.equal(
    isValidCandidate(data.publicOpinions, { ...topic, publicOpinionOrder: null }, 'c1'),
    false,
  )
})

test('전원 투표 여부: 모든 참여자가 투표해야 완료, 다른 안건 투표는 제외', () => {
  const { topic } = createVotingData([])

  assert.equal(hasEveryoneVoted([vote('p1', 'c1'), vote('p2', 'c1')], topic), false)
  assert.equal(
    hasEveryoneVoted([vote('p1', 'c1'), vote('p2', 'c1'), vote('p3', 'c1', 'topic-2')], topic),
    false,
  )
  assert.equal(
    hasEveryoneVoted([vote('p1', 'c1'), vote('p2', 'c1'), vote('p3', 'c2')], topic),
    true,
  )
  assert.equal(hasEveryoneVoted([], { ...topic, participantIds: [] }), false)
})

test('안건 종료: 전원이 투표하면 COMPLETED로 바뀌고 1위 후보가 저장됨', () => {
  const partial = createVotingData([vote('p1', 'c1')])
  updateTopicAfterVoting(partial.data, partial.topic)
  assert.equal(partial.topic.status, 'VOTING')

  const done = createVotingData([vote('p1', 'c2'), vote('p2', 'c2'), vote('p3', 'c1')])
  updateTopicAfterVoting(done.data, done.topic)
  assert.equal(done.topic.status, 'COMPLETED')
  assert.equal(done.topic.completionReason, 'VOTE_COMPLETED')
  assert.deepEqual(done.topic.winningPublicOpinionIds, ['c2'])
})
