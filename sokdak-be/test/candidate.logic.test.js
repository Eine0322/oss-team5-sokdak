import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  getPublicCandidates,
  hasEveryoneConfirmed,
  shuffleCandidateIds,
  updateTopicAfterConfirmation,
} from '../src/logic/candidate.logic.js'

const confirmed = (participantId, topicId = 'topic-1') => ({
  topicId,
  participantId,
  status: 'CONFIRMED',
})

function createCollectingTopic() {
  return { id: 'topic-1', status: 'COLLECTING', participantIds: ['p1', 'p2'] }
}

test('전원 제출 여부: 모든 참여자가 CONFIRMED여야 true', () => {
  const topic = createCollectingTopic()

  assert.equal(hasEveryoneConfirmed([confirmed('p1')], topic), false)
  assert.equal(
    hasEveryoneConfirmed([confirmed('p1'), { ...confirmed('p2'), status: 'DRAFT' }], topic),
    false,
  )
  assert.equal(hasEveryoneConfirmed([confirmed('p1'), confirmed('p2', 'topic-2')], topic), false)
  assert.equal(hasEveryoneConfirmed([confirmed('p1'), confirmed('p2')], topic), true)
  assert.equal(hasEveryoneConfirmed([], { ...topic, participantIds: [] }), false)
})

test('후보 섞기: 같은 후보를 빠짐없이 한 번씩 담음', () => {
  const candidates = ['c1', 'c2', 'c3', 'c4'].map((id) => ({ id }))

  for (let i = 0; i < 20; i++) {
    assert.deepEqual([...shuffleCandidateIds(candidates)].sort(), ['c1', 'c2', 'c3', 'c4'])
  }
})

test('전원 제출 후: 후보가 하나면 투표 없이 바로 완료', () => {
  const topic = createCollectingTopic()
  const data = {
    opinions: [confirmed('p1'), confirmed('p2')],
    publicOpinions: [{ id: 'c1', topicId: 'topic-1' }],
  }

  updateTopicAfterConfirmation(data, topic)

  assert.equal(topic.status, 'COMPLETED')
  assert.equal(topic.completionReason, 'SINGLE_CANDIDATE')
  assert.deepEqual(topic.winningPublicOpinionIds, ['c1'])
})

test('전원 제출 후: 후보가 둘 이상이면 투표를 시작하고, 아직 제출 중이면 그대로', () => {
  const waiting = createCollectingTopic()
  const data = {
    opinions: [confirmed('p1')],
    publicOpinions: [
      { id: 'c1', topicId: 'topic-1' },
      { id: 'c2', topicId: 'topic-1' },
    ],
  }
  updateTopicAfterConfirmation(data, waiting)
  assert.equal(waiting.status, 'COLLECTING')

  const ready = createCollectingTopic()
  updateTopicAfterConfirmation({ ...data, opinions: [confirmed('p1'), confirmed('p2')] }, ready)
  assert.equal(ready.status, 'VOTING')
  assert.deepEqual([...ready.publicOpinionOrder].sort(), ['c1', 'c2'])
})

test('공개 후보: 정해진 순서대로 번호를 붙이고, 순서가 맞지 않으면 에러', () => {
  const publicOpinions = [
    { id: 'c1', topicId: 'topic-1', representativeText: '첫 의견' },
    { id: 'c2', topicId: 'topic-1', representativeText: '둘째 의견' },
  ]
  const topic = { id: 'topic-1', publicOpinionOrder: ['c2', 'c1'] }

  assert.deepEqual(getPublicCandidates(publicOpinions, topic), [
    { id: 'c2', text: '둘째 의견', order: 1 },
    { id: 'c1', text: '첫 의견', order: 2 },
  ])
  assert.throws(() => getPublicCandidates(publicOpinions, { ...topic, publicOpinionOrder: ['c1'] }))
  assert.throws(() =>
    getPublicCandidates(publicOpinions, { ...topic, publicOpinionOrder: ['c1', 'c1'] }),
  )
})
