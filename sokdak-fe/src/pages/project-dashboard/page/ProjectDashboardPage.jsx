import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getProject, getMyParticipant } from '../../../api/projects'
import { getProjectTopics, getTopicDetail } from '../../../api/dashboard'
import { createTopic } from '../../../api/topics'
import BottomButton from '../../../components/bottom-button/BottomButton'
import './ProjectDashboardPage.css'

const TOPIC_STATUS = {
  COLLECTING: {
    label: '의견 수집 중',
    stage: 0,
    className: 'collecting',
  },
  VOTING: {
    label: '투표 중',
    stage: 1,
    className: 'voting',
  },
  COMPLETED: {
    label: '결정 완료',
    stage: 2,
    className: 'completed',
  },
}

const ERROR_BY_CODE = {
  VALIDATION_ERROR: '입력한 내용을 확인해 주세요.',
  PROJECT_NOT_FOUND: '존재하지 않는 프로젝트예요.',
  PROJECT_NOT_ACTIVE: '참여자 모집이 끝나야 안건을 등록할 수 있어요.',
  PARTICIPANT_SESSION_INVALID: '참여 정보가 만료됐어요. 다시 입장해 주세요.',
  FORBIDDEN: '프로젝트에 접근할 권한이 없어요.',
  INTERNAL_ERROR: '서버에 문제가 발생했어요. 잠시 후 다시 시도해 주세요.',
}

const DEFAULT_ERROR = '문제가 생겼어요. 잠시 후 다시 시도해 주세요.'

function ProjectDashboardPage() {
  const { code } = useParams()
  const navigate = useNavigate()

  const [project, setProject] = useState(null)
  const [me, setMe] = useState(null)
  const [topics, setTopics] = useState([])
  const [title, setTitle] = useState('')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)

  const [error, setError] = useState('')
  const [topicError, setTopicError] = useState('')
  const [submitError, setSubmitError] = useState('')

  const [refreshCount, setRefreshCount] = useState(0)

  const isActive = project?.status === 'ACTIVE'

  const canSubmit = isActive && title.trim().length > 0 && !submitting

  useEffect(() => {
    let ignore = false

    const fetchDashboard = async () => {
      setLoading(true)
      setError('')
      setTopicError('')

      try {
        const { project: projectData } = await getProject(code)
        const participantData = await getMyParticipant(code)

        if (ignore) return

        setProject(projectData)
        setMe(participantData)

        try {
          const { topics: topicList } = await getProjectTopics(code)

          const topicDetails = await Promise.all(
            topicList.map(async (topic) => {
              if (topic.submission) return topic

              try {
                const detail = await getTopicDetail(topic.id)

                return {
                  ...topic,
                  ...detail,
                }
              } catch (err) {
                if (err.status === 401) throw err

                return topic
              }
            }),
          )

          if (!ignore) {
            setTopics(topicDetails)
          }
        } catch (err) {
          if (err.status === 401) throw err

          if (!ignore) {
            setTopics([])
            setTopicError('안건 목록을 불러오지 못했어요.')
          }
        }
      } catch (err) {
        if (ignore) return

        if (err.status === 401) {
          navigate(`/join/${code}`, { replace: true })
          return
        }

        setError(ERROR_BY_CODE[err.code] ?? DEFAULT_ERROR)
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    fetchDashboard()

    return () => {
      ignore = true
    }
  }, [code, navigate, refreshCount])

  useEffect(() => {
    if (!copied) return

    const timer = setTimeout(() => {
      setCopied(false)
    }, 2000)

    return () => clearTimeout(timer)
  }, [copied])

  const handleRefresh = () => {
    setRefreshCount((prev) => prev + 1)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(project.code)
      setCopied(true)
    } catch {
      window.prompt('아래 참여 코드를 복사해 주세요.', project.code)
    }
  }

  const handleCreateTopic = async (e) => {
    e.preventDefault()
    if (!canSubmit) return

    setSubmitting(true)
    setSubmitError('')

    try {
      const topic = await createTopic(code, {
        title: title.trim(),
        description: '',
      })

      if (!topic?.id) {
        throw new Error('Invalid topic response')
      }

      setTitle('')
      handleRefresh()
    } catch (err) {
      if (err.status === 401) {
        navigate(`/join/${code}`, { replace: true })
        return
      }

      setSubmitError(ERROR_BY_CODE[err.code] ?? DEFAULT_ERROR)
    } finally {
      setSubmitting(false)
    }
  }

  const handleTopicClick = (topicId) => {
    navigate(`/topics/${topicId}/${code}`)
  }

  if (loading) {
    return (
      <div className='project-dashboard__state'>
        <p role='status'>프로젝트를 불러오고 있어요.</p>
      </div>
    )
  }

  if (error || !project || !me) {
    return (
      <div className='project-dashboard__state'>
        <p role='alert'>{error || DEFAULT_ERROR}</p>

        <BottomButton onClick={handleRefresh}>다시 시도하기</BottomButton>

        <BottomButton variant='secondary' onClick={() => navigate('/', { replace: true })}>
          처음으로 돌아가기
        </BottomButton>
      </div>
    )
  }

  return (
    <div className='project-dashboard'>
      <header className='project-dashboard__header'>
        <button
          type='button'
          className='project-dashboard__back'
          aria-label='뒤로'
          onClick={() => navigate('/', { replace: true })}
        >
          <svg
            width='22'
            height='22'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            strokeLinecap='round'
            strokeLinejoin='round'
            aria-hidden='true'
          >
            <path d='M15 18l-6-6 6-6' />
          </svg>
        </button>

        <h1 className='project-dashboard__title'>{project.name}</h1>
      </header>

      <main className='project-dashboard__main'>
        <section className='project-dashboard__invite'>
          <div className='project-dashboard__invite-info'>
            <span className='project-dashboard__label'>참여 코드</span>

            <strong className='project-dashboard__code'>{project.code}</strong>
          </div>

          <button type='button' className='project-dashboard__copy' onClick={handleCopy}>
            <svg
              width='16'
              height='16'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='1.8'
              strokeLinecap='round'
              strokeLinejoin='round'
              aria-hidden='true'
            >
              <rect x='8' y='8' width='13' height='13' rx='2' />
              <path d='M16 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1' />
            </svg>

            <span aria-live='polite'>{copied ? '복사 완료' : '코드 복사'}</span>
          </button>
        </section>

        <section className='project-dashboard__participants'>
          <div className='project-dashboard__participant-header'>
            <h2 className='project-dashboard__section-title'>참여자</h2>

            <span className='project-dashboard__participant-count'>
              {project.participantCount}/{project.expectedParticipantCount}명{' · '}
              {isActive ? '모집 마감' : '모집 중'}
            </span>
          </div>

          <ul className='project-dashboard__participant-list'>
            {project.participants?.map((participant) => {
              const isMe = participant.nickname === me.nickname

              return (
                <li
                  key={participant.nickname}
                  className={`project-dashboard__participant${
                    isMe ? ' project-dashboard__participant--me' : ''
                  }`}
                >
                  {participant.nickname}
                  {isMe && ' (나)'}
                </li>
              )
            })}
          </ul>

          {!isActive && (
            <button type='button' className='project-dashboard__refresh' onClick={handleRefresh}>
              참여 현황 새로고침
            </button>
          )}
        </section>

        <section className='project-dashboard__topics'>
          <div className='project-dashboard__topic-header'>
            <h2 className='project-dashboard__section-title'>안건 {topics.length}</h2>
          </div>

          <form className='project-dashboard__form' onSubmit={handleCreateTopic}>
            <input
              className='project-dashboard__input'
              type='text'
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                setSubmitError('')
              }}
              placeholder={isActive ? '안건을 입력하세요.' : '참여자 모집 중'}
              maxLength={100}
              disabled={!isActive || submitting}
              aria-label='안건 제목'
            />

            <button type='submit' className='project-dashboard__submit' disabled={!canSubmit}>
              {submitting ? '등록 중' : '등록'}
            </button>
          </form>

          {!isActive && (
            <p className='project-dashboard__description'>
              예정 인원이 모두 입장하면 안건을 등록할 수 있어요.
            </p>
          )}

          {submitError && (
            <p className='project-dashboard__error' role='alert'>
              {submitError}
            </p>
          )}

          {topicError && (
            <div className='project-dashboard__topic-error'>
              <p className='project-dashboard__error' role='alert'>
                {topicError}
              </p>

              <button type='button' className='project-dashboard__refresh' onClick={handleRefresh}>
                다시 시도하기
              </button>
            </div>
          )}

          {!topicError && topics.length === 0 && (
            <p className='project-dashboard__empty'>아직 등록된 안건이 없어요.</p>
          )}

          <ul className='project-dashboard__topic-list'>
            {topics.map((topic) => {
              const status = TOPIC_STATUS[topic.status]

              if (!status) return null

              return (
                <li key={topic.id}>
                  <button
                    type='button'
                    className='project-dashboard__topic-card'
                    onClick={() => handleTopicClick(topic.id)}
                  >
                    <div className='project-dashboard__card-header'>
                      <h3 className='project-dashboard__topic-title'>{topic.title}</h3>

                      <span
                        className={`project-dashboard__badge project-dashboard__badge--${status.className}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className='project-dashboard__progress'>
                      {[0, 1, 2].map((stage) => (
                        <span
                          key={stage}
                          className={`project-dashboard__progress-bar${
                            stage <= status.stage ? ' project-dashboard__progress-bar--active' : ''
                          }`}
                        />
                      ))}
                    </div>

                    <div className='project-dashboard__progress-labels'>
                      <span>
                        {topic.submission
                          ? `의견 ${topic.submission.confirmed}/${topic.submission.total}`
                          : '의견'}
                      </span>

                      <span>{topic.status === 'COMPLETED' ? '투표 종료' : '투표'}</span>

                      <span>결과</span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </main>
    </div>
  )
}

export default ProjectDashboardPage
