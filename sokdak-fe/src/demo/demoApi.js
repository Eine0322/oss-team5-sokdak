
import {
  DEMO_MODE,
  DEMO_TOPICS,
  DEMO_VOTE_CANDIDATES,
  DEMO_RESULTS,
} from './demoData'

export const DEMO_CODE = 'DEMO26'
const CODE = DEMO_CODE
const STORAGE_KEY = 'sokdak-demo-v2'
const BASE_PEOPLE = ['현지', '정현', '진희']

function initialData() {
  return {
    nickname: '',
    topics: DEMO_TOPICS.map((topic) => ({
      ...topic,
      submission: {
        ...topic.submission,
        pendingNicknames: [...topic.submission.pendingNicknames],
      },
      myProgress: { ...topic.myProgress },
    })),
    opinions: {},
    votes: {},
    extraTopics: [],
  }
}

function getData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')

    if (saved && Array.isArray(saved.topics)) {
      return saved
    }
  } catch {
    // 잘못 저장된 데모 데이터는 초기 상태로 처리
  }

  return initialData()
}

function save(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function reply(payload, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(payload), {
      status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    })
  )
}

function fail(status, code, message) {
  return reply(
    {
      error: {
        code,
        message,
        retryable: false,
      },
    },
    status
  )
}

function project(data) {
  const joined = Boolean(data.nickname)

  const participants = BASE_PEOPLE.map((nickname) => ({
    nickname,
  }))

  if (
    joined &&
    !participants.some((participant) => participant.nickname === data.nickname)
  ) {
    participants[2] = { nickname: data.nickname }
  }

  return {
    code: CODE,
    name: '옾소 프로젝트',
    status: joined ? 'ACTIVE' : 'RECRUITING',
    expectedParticipantCount: 3,
    participantCount: joined ? 3 : 2,
    participants: joined ? participants : participants.slice(0, 2),
  }
}

function me(data) {
  return {
    id: 'demo-me',
    nickname: data.nickname,
    isCreator: false,
  }
}

function findTopic(data, topicId) {
  return [...data.topics, ...data.extraTopics].find(
    (topic) => topic.id === topicId
  )
}

function topicView(data, topic) {
  const opinion = data.opinions[topic.id]

  const opinionConfirmed =
    opinion?.status === 'CONFIRMED' ||
    (topic.myProgress.opinionConfirmed && !opinion)

  const submission = { ...topic.submission }

  if (
    opinion?.status === 'CONFIRMED' &&
    !topic.myProgress.opinionConfirmed
  ) {
    submission.confirmed = Math.min(
      submission.total,
      submission.confirmed + 1
    )

    submission.pendingNicknames =
      submission.pendingNicknames.filter(
        (nickname) =>
          nickname !== data.nickname &&
          nickname !== '진희'
      )
  }

  return {
    ...topic,
    submission,
    myProgress: {
      opinionConfirmed: Boolean(opinionConfirmed),
      hasVoted:
        Boolean(data.votes[topic.id]) ||
        Boolean(topic.myProgress.hasVoted),
    },
  }
}

function candidatesFor(topicId) {
  if (topicId === 'demo-completed-1') {
    return DEMO_RESULTS.candidates.map((candidate) => ({
      id: candidate.id,
      text: candidate.text,
      order: candidate.order,
    }))
  }

  return DEMO_VOTE_CANDIDATES
}

export function installDemoApi() {
  if (
    !DEMO_MODE ||
    typeof window === 'undefined' ||
    window.__sokdakDemoInstalled
  ) {
    return
  }

  window.__sokdakDemoInstalled = true

  const originalFetch = window.fetch.bind(window)

  window.fetch = async (resource, options = {}) => {
    const raw =
      typeof resource === 'string'
        ? resource
        : resource.url

    const url = new URL(raw, window.location.origin)
    const path = url.pathname

    if (!path.startsWith('/api/')) {
      return originalFetch(resource, options)
    }

    const method = (
      options.method ||
      (typeof resource !== 'string' ? resource.method : null) ||
      'GET'
    ).toUpperCase()

    let body = {}

    if (options.body) {
      try {
        body = JSON.parse(options.body)
      } catch {
        // 본문이 없는 요청
      }
    }

    const data = getData()

    const matchProject = path.match(
      /^\/api\/projects\/([^/]+)(?:\/(.*))?$/
    )

    if (
      matchProject &&
      matchProject[1].toUpperCase() === CODE
    ) {
      const suffix = matchProject[2] || ''

      if (!suffix && method === 'GET') {
        return reply({ project: project(data) })
      }

      if (suffix === 'me' && method === 'GET') {
        return data.nickname
          ? reply(me(data))
          : fail(
              401,
              'PARTICIPANT_SESSION_INVALID',
              '참여 정보가 없어요.'
            )
      }

      if (suffix === 'participants' && method === 'POST') {
        const nickname = String(body.nickname || '').trim()

        if (!nickname) {
          return fail(
            400,
            'VALIDATION_ERROR',
            '닉네임을 입력해 주세요.'
          )
        }

        data.nickname = nickname
        save(data)

        return reply(
          {
            project: project(data),
            me: me(data),
          },
          201
        )
      }

      if (suffix === 'topics' && method === 'GET') {
        if (!data.nickname) {
          return fail(
            401,
            'PARTICIPANT_SESSION_INVALID',
            '데모에 먼저 입장해 주세요.'
          )
        }

        return reply({
          topics: [
            ...data.topics,
            ...data.extraTopics,
          ].map((topic) => topicView(data, topic)),
        })
      }

      if (suffix === 'topics' && method === 'POST') {
        const title = String(body.title || '').trim()

        if (!title) {
          return fail(
            400,
            'VALIDATION_ERROR',
            '안건 제목을 입력해 주세요.'
          )
        }

        const topic = {
          id: `demo-new-${Date.now()}`,
          title,
          description: String(body.description || ''),
          status: 'COLLECTING',
          submission: {
            total: 3,
            confirmed: 0,
            pendingNicknames: [...BASE_PEOPLE],
          },
          myProgress: {
            opinionConfirmed: false,
            hasVoted: false,
          },
        }

        data.extraTopics.push(topic)
        save(data)

        return reply(topic, 201)
      }
    }

    const matchTopic = path.match(
      /^\/api\/topics\/([^/]+)(?:\/(.*))?$/
    )

    if (matchTopic) {
      const topicId = matchTopic[1]
      const topic = findTopic(data, topicId)

      if (!topic) {
        return originalFetch(resource, options)
      }

      if (!data.nickname) {
        return fail(
          401,
          'PARTICIPANT_SESSION_INVALID',
          '데모에 먼저 입장해 주세요.'
        )
      }

      const suffix = matchTopic[2] || ''
      const current = data.opinions[topicId] || null

      if (!suffix && method === 'GET') {
        return reply(topicView(data, topic))
      }

      if (suffix === 'opinions/me' && method === 'GET') {
        return reply({ opinion: current })
      }

      if (suffix === 'opinions/me' && method === 'PUT') {
        if (current?.status === 'CONFIRMED') {
          return fail(
            409,
            'OPINION_ALREADY_CONFIRMED',
            '이미 제출했어요.'
          )
        }

        const originalText = String(
          body.originalText || ''
        ).trim()

        if (!originalText) {
          return fail(
            400,
            'VALIDATION_ERROR',
            '의견을 입력해 주세요.'
          )
        }

        const updated = {
          originalText,
          reviewText: null,
          normalizedText: null,
          status: 'DRAFT',
          sourceVersion: (current?.sourceVersion || 0) + 1,
          reviewVersion: null,
        }

        data.opinions[topicId] = updated
        save(data)

        return reply({ opinion: updated })
      }

      if (
        suffix === 'opinions/me/normalize' &&
        method === 'POST'
      ) {
        if (!current) {
          return fail(
            404,
            'OPINION_NOT_FOUND',
            '먼저 의견을 작성해 주세요.'
          )
        }

        // 데모에서도 실제 LLM으로 말투 교정 (실패 시 원문 사용)
        let normalizedText = current.originalText

        try {
          const llmRes = await originalFetch('/api/demo/normalize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: topic.title,
              description: topic.description ?? '',
              originalText: current.originalText,
            }),
          })

          const result = await llmRes.json().catch(() => ({}))

          if (llmRes.ok && typeof result.normalizedText === 'string') {
            normalizedText = result.normalizedText
          } else {
            console.warn('[demo] LLM 교정 실패, 원문 사용:', result?.error?.code)
          }
        } catch {
          console.warn('[demo] LLM 서버에 연결하지 못해 원문을 사용해요.')
        }

        current.reviewText = normalizedText
        current.normalizedText = normalizedText
        current.reviewVersion = (current.reviewVersion || 0) + 1
        current.status = 'REVIEW_REQUIRED'

        save(data)

        return reply({ opinion: current })
      }

      if (
        suffix === 'opinions/me/review' &&
        method === 'PATCH'
      ) {
        if (!current) {
          return fail(
            404,
            'OPINION_NOT_FOUND',
            '저장된 의견이 없어요.'
          )
        }

        current.reviewText = String(
          body.reviewText || ''
        ).trim()

        current.reviewVersion = (current.reviewVersion || 0) + 1
        current.status = 'REVIEW_REQUIRED'

        save(data)

        return reply({ opinion: current })
      }

      if (
        suffix === 'opinions/me/confirm' &&
        method === 'POST'
      ) {
        if (!current || !current.reviewText) {
          return fail(
            409,
            'REVIEW_REQUIRED',
            '공개할 의견을 확인해 주세요.'
          )
        }

        current.status = 'CONFIRMED'
        save(data)

        return reply({
          opinionStatus: 'CONFIRMED',
          topicStatus: topic.status,
        })
      }

      if (suffix === 'opinions' && method === 'GET') {
        return reply({
          status: topic.status,
          candidates: candidatesFor(topicId),
          submission: topicView(data, topic).submission,
        })
      }

      if (
        suffix === 'votes/status' &&
        method === 'GET'
      ) {
        return reply({
          status: topic.status,
          hasVoted: Boolean(data.votes[topicId]),
          completionReason:
            topic.status === 'COMPLETED'
              ? 'VOTE_COMPLETED'
              : null,
          participation: {
            total: 3,
            voted: data.votes[topicId] ? 2 : 1,
          },
        })
      }

      if (suffix === 'votes' && method === 'POST') {
        if (data.votes[topicId]) {
          return fail(
            409,
            'ALREADY_VOTED',
            '이미 투표했어요.'
          )
        }

        if (
          !candidatesFor(topicId).some(
            (candidate) => candidate.id === body.candidateId
          )
        ) {
          return fail(
            400,
            'INVALID_CANDIDATE',
            '후보를 선택해 주세요.'
          )
        }

        data.votes[topicId] = body.candidateId
        save(data)

        return reply({
          hasVoted: true,
          topicStatus: topic.status,
        })
      }

      if (
        suffix === 'results' &&
        method === 'GET'
      ) {
        return reply(DEMO_RESULTS)
      }
    }

    return originalFetch(resource, options)
  }
}

export function resetDemo() {
  localStorage.removeItem(STORAGE_KEY)
}
