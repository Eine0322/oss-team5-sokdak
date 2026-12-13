import { randomUUID } from 'node:crypto'

// 의견 입력값 검증
export function isValidOpinionText(text) {
  return typeof text === 'string' && text.trim().length > 0 && Array.from(text).length <= 1000
}

// 버전 입력값 검증
export function isValidVersion(version) {
  return version === null || (Number.isSafeInteger(version) && version > 0)
}

// 본인 의견 조회
export function findMyOpinion(opinions, topicId, participantId) {
  return opinions.find(
    (opinion) => opinion.topicId === topicId && opinion.participantId === participantId,
  )
}

// 본인 의견 응답 생성
export function createOpinionResponse(opinion) {
  if (!opinion) {
    return { opinion: null }
  }

  return {
    opinion: {
      id: opinion.id,
      status: opinion.status,
      originalText: opinion.originalText,
      normalizedText: opinion.normalizedText,
      reviewText: opinion.reviewText,
      finalText: opinion.finalText,
      sourceVersion: opinion.sourceVersion,
      reviewVersion: opinion.reviewVersion,
    },
  }
}

// 신규 의견 생성
export function createOpinion(topicId, participantId, originalText) {
  const now = new Date().toISOString()

  return {
    id: randomUUID(),
    topicId,
    participantId,
    originalText,
    normalizedText: null,
    reviewText: null,
    finalText: null,
    sourceVersion: 1,
    reviewVersion: null,
    lastReviewVersion: 0,
    status: 'DRAFT',
    normalizationSource: null,
    publicOpinionId: null,
    confirmedAt: null,
    createdAt: now,
    updatedAt: now,
  }
}

// 원문 수정 및 기존 교정 결과 초기화
export function updateOriginalText(opinion, originalText) {
  if (opinion.originalText === originalText) {
    return opinion
  }

  opinion.originalText = originalText
  opinion.sourceVersion += 1
  opinion.normalizedText = null
  opinion.reviewText = null
  opinion.reviewVersion = null
  opinion.normalizationSource = null
  opinion.status = 'DRAFT'
  opinion.updatedAt = new Date().toISOString()

  return opinion
}

// 검토 문구 저장 및 버전 갱신
export function updateReviewText(opinion, reviewText, source) {
  const lastVersion = opinion.lastReviewVersion ?? opinion.reviewVersion ?? 0

  opinion.lastReviewVersion = lastVersion + 1
  opinion.reviewVersion = opinion.lastReviewVersion
  opinion.reviewText = reviewText
  opinion.normalizationSource = source
  opinion.status = 'REVIEW_REQUIRED'
  opinion.updatedAt = new Date().toISOString()

  return opinion
}
