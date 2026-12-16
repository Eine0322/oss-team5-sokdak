import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  createOpinion,
  isValidOpinionText,
  isValidVersion,
  updateOriginalText,
  updateReviewText,
} from '../src/logic/opinion.logic.js'

test('의견 내용 검사: 빈 문자열과 1000자를 넘는 의견은 거부', () => {
  assert.equal(isValidOpinionText('회의는 금요일이 좋아요'), true)
  assert.equal(isValidOpinionText('   '), false)
  assert.equal(isValidOpinionText(null), false)
  assert.equal(isValidOpinionText('가'.repeat(1000)), true)
  assert.equal(isValidOpinionText('가'.repeat(1001)), false)
  // 이모지 한 개를 한 글자로 센다
  assert.equal(isValidOpinionText('😀'.repeat(1000)), true)
})

test('버전 검사: null이거나 1 이상의 정수만 허용', () => {
  assert.equal(isValidVersion(null), true)
  assert.equal(isValidVersion(1), true)
  assert.equal(isValidVersion(0), false)
  assert.equal(isValidVersion(1.5), false)
  assert.equal(isValidVersion('1'), false)
})

test('원문 수정: 내용이 바뀌면 버전을 올리고 교정 결과를 초기화', () => {
  const opinion = createOpinion('topic-1', 'p1', '처음 의견')
  updateReviewText(opinion, '다듬은 의견', 'LLM')
  assert.equal(opinion.status, 'REVIEW_REQUIRED')

  updateOriginalText(opinion, '처음 의견')
  assert.equal(opinion.sourceVersion, 1) // 같은 내용이면 그대로

  updateOriginalText(opinion, '고친 의견')
  assert.equal(opinion.sourceVersion, 2)
  assert.equal(opinion.status, 'DRAFT')
  assert.equal(opinion.reviewText, null)
  assert.equal(opinion.reviewVersion, null)
})

test('검토 문구 저장: 원문을 고쳐도 검토 버전은 계속 올라감', () => {
  const opinion = createOpinion('topic-1', 'p1', '처음 의견')

  updateReviewText(opinion, '다듬은 의견 1', 'LLM')
  assert.equal(opinion.reviewVersion, 1)

  updateOriginalText(opinion, '고친 의견')
  updateReviewText(opinion, '다듬은 의견 2', 'FALLBACK')
  assert.equal(opinion.reviewVersion, 2)
  assert.equal(opinion.normalizationSource, 'FALLBACK')
})
