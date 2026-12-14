import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getTopicDetail } from '../../../api/dashboard'
import { getProject, getMyParticipant } from '../../../api/projects'
import Header from '../../../components/header/Header'
import BottomButton from '../../../components/bottom-button/BottomButton'
import './TopicDetailPage.css'

const STAGES = ['의견 제출', '공개·투표', '결과']

function TopicDetailPage() {
  const { topicId, code } = useParams()
  const navigate = useNavigate()

  const [topic, setTopic] = useState(null)
  const [projectName, setProjectName] = useState('')
  const [myNickname, setMyNickname] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let ignore = false

    const fetchDetail = async () => {
      setLoading(true)
      setError('')

      try {
        const [topicData, projectData, meData] = await Promise.all([
          getTopicDetail(topicId),
          getProject(code),
          getMyParticipant(code),
        ])

        if (ignore) return

        setTopic(topicData)
        setProjectName(projectData.project?.name ?? '')
        setMyNickname(meData.nickname ?? '')

        if (topicData.status === 'VOTING') {
          if (topicData.myProgress?.hasVoted) {
            navigate(`/projects/${code}`, { replace: true })
          } else {
            navigate(`/topics/${topicId}/vote/${code}`, {
              replace: true,
              state: { topicTitle: topicData.title },
            })
          }
          return
        }

        if (topicData.status === 'COMPLETED') {
          navigate(`/topics/${topicId}/results/${code}`, {
            replace: true,
            state: { topicTitle: topicData.title },
          })
          return
        }
      } catch (err) {
        if (ignore) return

        if (err.status === 401) {
          navigate(`/join/${code}`, { replace: true })
          return
        }

        setError(err.message || '안건 정보를 불러오지 못했어요.')
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    fetchDetail()

    return () => {
      ignore = true
    }
  }, [topicId, code, navigate])

  const total = topic?.submission?.total ?? 0
  const doneCount = topic?.submission?.confirmed ?? 0
  const pendingNicknames = topic?.submission?.pendingNicknames ?? []
  const submitted = topic?.myProgress?.opinionConfirmed ?? false

  const link = `${window.location.origin}/join/${code}`
  const message = `${projectName}의 ${topic?.title ?? '안건'}에 대한 의견을 남겨주세요.\n${link}`

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('아래 문구를 복사해 주세요', message)
    }
  }

  if (loading) {
    return (
      <div className='topic-detail'>
        <Header title='안건' onBack={() => navigate(`/projects/${code}`)} />
        <div className='topic-detail__body'>
          <p role='status'>안건 정보를 불러오고 있어요.</p>
        </div>
      </div>
    )
  }

  if (error || !topic) {
    return (
      <div className='topic-detail'>
        <Header title='안건' onBack={() => navigate(`/projects/${code}`)} />
        <div className='topic-detail__body'>
          <p role='alert'>{error || '안건을 찾을 수 없어요.'}</p>
          <BottomButton onClick={() => navigate(`/projects/${code}`)}>
            안건 목록으로
          </BottomButton>
        </div>
      </div>
    )
  }

  return (
    <div className='topic-detail'>
      <Header title='안건' onBack={() => navigate(`/projects/${code}`)} />

      <div className='topic-detail__body'>
        <section className='topic-detail__summary'>
          <span className='topic-detail__badge'>의견 수집 중</span>
          <h1 className='topic-detail__title'>{topic.title}</h1>
          {topic.description && (
            <p className='topic-detail__desc'>{topic.description}</p>
          )}
        </section>

        <section>
          <div className='topic-detail__bars'>
            {STAGES.map((name, i) => (
              <div
                key={name}
                className={`topic-detail__bar${i === 0 ? ' topic-detail__bar--on' : ''}`}
              />
            ))}
          </div>

          <div className='topic-detail__stages'>
            {STAGES.map((name, i) => (
              <div
                key={name}
                className={i === 0 ? 'topic-detail__stage--now' : ''}
              >
                {i + 1} {name}
              </div>
            ))}
          </div>
        </section>

        <section className='topic-detail__card'>
          <div className='topic-detail__card-label'>내 다음 행동</div>

          {submitted ? (
            <div>
              <div className='topic-detail__card-title'>최종 제출을 마쳤어요</div>
              <div className='topic-detail__card-desc'>
                전원이 제출하면 의견이 한꺼번에 공개돼요.
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className='topic-detail__card-title'>
                  내 의견을 작성해 주세요
                </div>
                <div className='topic-detail__card-desc'>
                  쓰고 나면 AI가 말투를 다듬어요. 원문과 비교해 직접 확인한 뒤 최종 제출해요.
                </div>
              </div>

              <BottomButton
                onClick={() =>
                  navigate(`/topics/${topicId}/opinion/${code}`, {
                    state: { topicTitle: topic.title },
                  })
                }
              >
                의견 작성하기
              </BottomButton>
            </>
          )}
        </section>

        <section className='topic-detail__card'>
          <div className='topic-detail__row'>
            <div className='topic-detail__card-name'>최종 제출 현황</div>
            <div className='topic-detail__count'>
              {doneCount} / {total}명
            </div>
          </div>

          <div className='topic-detail__progress'>
            <div
              className='topic-detail__progress-fill'
              style={{ width: `${total > 0 ? (doneCount / total) * 100 : 0}%` }}
            />
          </div>

          {pendingNicknames.length > 0 && (
            <>
              <div className='topic-detail__sub'>아직 제출하지 않은 사람</div>
              <div className='topic-detail__chips'>
                {pendingNicknames.map((nickname) => (
                  <span key={nickname} className='topic-detail__chip'>
                    {nickname}
                    {nickname === myNickname ? ' (나)' : ''}
                  </span>
                ))}
              </div>
            </>
          )}

          <p className='topic-detail__note'>
            전원이 최종 제출하면 의견이 한꺼번에 공개돼요.
            누가 어떤 의견을 냈는지는 공개되지 않아요.
          </p>
        </section>

        {pendingNicknames.length > 0 && (
          <button
            type='button'
            className='topic-detail__copy'
            onClick={handleCopy}
          >
            <span className='topic-detail__copy-head'>
              <span>미제출자에게 보낼 메세지</span>
              <svg
                width='20'
                height='20'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
                aria-hidden='true'
              >
                <rect x='9' y='9' width='11' height='11' rx='2' />
                <path d='M5 15V6a2 2 0 012-2h9' />
              </svg>
            </span>

            <span className='topic-detail__copy-text'>
              {copied ? '복사됐어요!' : message}
            </span>
          </button>
        )}
      </div>
    </div>
  )
}

export default TopicDetailPage
