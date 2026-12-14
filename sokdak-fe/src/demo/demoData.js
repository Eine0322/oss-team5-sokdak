export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

export const DEMO_TOPICS = [
  {
    id: 'demo-collecting-1',
    title: '다음 회의 날짜 정하기',
    description: '다음 프로젝트 회의를 진행할 날짜를 정해요.',
    status: 'COLLECTING',
    submission: {
      total: 3,
      confirmed: 1,
      pendingNicknames: ['현지', '진희'],
    },
    myProgress: {
      opinionConfirmed: false,
      hasVoted: false,
    },
  },
  {
    id: 'demo-collecting-2',
    title: '프로젝트 발표 방식 정하기',
    description: '최종 발표의 형식과 진행 방식을 정해요.',
    status: 'COLLECTING',
    submission: {
      total: 3,
      confirmed: 2,
      pendingNicknames: ['현지'],
    },
    myProgress: {
      opinionConfirmed: true,
      hasVoted: false,
    },
  },
  {
    id: 'demo-voting-1',
    title: '프로젝트 회식 메뉴 정하기',
    description: '팀원들과 함께 먹을 회식 메뉴를 투표해요.',
    status: 'VOTING',
    submission: {
      total: 3,
      confirmed: 3,
      pendingNicknames: [],
    },
    myProgress: {
      opinionConfirmed: true,
      hasVoted: false,
    },
  },
  {
    id: 'demo-completed-1',
    title: '프로젝트 최종 발표 장소',
    description: '최종 발표를 진행할 장소를 결정했어요.',
    status: 'COMPLETED',
    submission: {
      total: 3,
      confirmed: 3,
      pendingNicknames: [],
    },
    myProgress: {
      opinionConfirmed: true,
      hasVoted: true,
    },
  },
]

export const DEMO_VOTE_CANDIDATES = [
  {
    id: 'demo-candidate-1',
    text: '치킨과 피자가 좋겠어요. 모두 편하게 먹을 수 있어요.',
    order: 1,
  },
  {
    id: 'demo-candidate-2',
    text: '한식 메뉴를 먹으면 좋겠어요.',
    order: 2,
  },
  {
    id: 'demo-candidate-3',
    text: '파스타나 양식을 추천해요.',
    order: 3,
  },
]

export const DEMO_RESULTS = {
  status: 'COMPLETED',
  completionReason: 'VOTE_COMPLETED',
  totalVotes: 3,
  winningCandidateIds: ['demo-result-1'],
  candidates: [
    {
      id: 'demo-result-1',
      text: '학교 세미나실에서 발표하면 좋겠습니다.',
      order: 1,
      voteCount: 2,
      voteRate: 66.7,
    },
    {
      id: 'demo-result-2',
      text: '스터디룸에서 소규모로 발표하면 좋겠습니다.',
      order: 2,
      voteCount: 1,
      voteRate: 33.3,
    },
    {
      id: 'demo-result-3',
      text: '온라인 화상회의로 진행하면 좋겠습니다.',
      order: 3,
      voteCount: 0,
      voteRate: 0,
    },
  ],
}

export const isDemoTopic = (topicId) =>
  DEMO_MODE && DEMO_TOPICS.some((topic) => topic.id === topicId)

export const getDemoTopic = (topicId) =>
  DEMO_TOPICS.find((topic) => topic.id === topicId) ?? null

export const getDemoTopics = () =>
  DEMO_TOPICS.map((topic) => ({ ...topic }))

export const getDemoVoteCandidates = () => ({
  candidates: DEMO_VOTE_CANDIDATES,
})

export const getDemoVoteResults = () => DEMO_RESULTS
