import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getProject, getMyParticipant, joinProject } from '../../../api/projects'
import BottomButton from '../../../components/bottom-button/BottomButton'
import BottomButtonGroup from '../../../components/bottom-button/BottomButtonGroup'
import { DEMO_MODE } from '../../../demo/demoData'
import { DEMO_CODE, resetDemo } from '../../../demo/demoApi'
import './ProjectJoinPage.css'

const CODE_PATTERN = /^[A-Z0-9]{6}$/

const FEATURES = [
  {
    title: '익명으로 의견 제출',
    description: '전원이 낼 때까지 내용은 잠겨 있어요',
  },
  {
    title: '한 번에 공개',
    description: '먼저 낸 사람의 의견에 휩쓸리지 않아요',
  },
  {
    title: 'AI의 정리',
    description: '어투에서 티가 나지 않도록 AI가 정리해줘요',
  },
]

const ERROR_BY_CODE = {
  VALIDATION_ERROR: '입력한 정보를 확인해 주세요.',
  PROJECT_NOT_FOUND: '존재하지 않는 프로젝트예요. 참여 코드를 확인해 주세요.',
  NICKNAME_TAKEN: '이미 사용 중인 닉네임이에요.',
  PROJECT_FULL: '모집이 마감된 프로젝트예요.',
  FORBIDDEN: '요청이 허용되지 않았어요. 다시 접속해 주세요.',
  INTERNAL_ERROR: '서버에 문제가 발생했어요. 잠시 후 다시 시도해 주세요.',
}

const DEFAULT_ERROR = '문제가 생겼어요. 잠시 후 다시 시도해 주세요.'

function ProjectJoinPage() {
  const navigate = useNavigate()
  const { code } = useParams()

  const projectCode = code?.toUpperCase()

  const [inputCode, setInputCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [project, setProject] = useState(null)
  const [checking, setChecking] = useState(Boolean(projectCode))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const canCheck = CODE_PATTERN.test(inputCode) && !checking
  const canJoin = nickname.trim().length > 0 && !submitting && Boolean(project)

  useEffect(() => {
    let ignore = false

    const checkParticipant = async () => {
      if (!projectCode) {
        setProject(null)
        setNickname('')
        setError('')
        setChecking(false)
        return
      }

      if (!CODE_PATTERN.test(projectCode)) {
        setError('올바른 6자리 참여 코드를 입력해 주세요.')
        setChecking(false)
        return
      }

      setChecking(true)
      setProject(null)
      setError('')

      try {
        const { project: projectData } = await getProject(projectCode)

        if (ignore) return

        try {
          await getMyParticipant(projectCode)

          if (ignore) return

          navigate(`/projects/${projectCode}`, { replace: true })
          return
        } catch (err) {
          if (err.status !== 401) {
            throw err
          }
        }

        if (ignore) return

        if (projectData.status === 'ACTIVE') {
          setError(ERROR_BY_CODE.PROJECT_FULL)
          return
        }

        setProject(projectData)
      } catch (err) {
        if (!ignore) {
          setError(ERROR_BY_CODE[err.code] ?? DEFAULT_ERROR)
        }
      } finally {
        if (!ignore) {
          setChecking(false)
        }
      }
    }

    checkParticipant()

    return () => {
      ignore = true
    }
  }, [projectCode, navigate])

  const handleCodeChange = (e) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')

    setInputCode(value)
    setError('')
  }

  const handleCodeSubmit = (e) => {
    e.preventDefault()
    if (!canCheck) return

    // 데모 코드를 다시 입력하면 초기 데모 데이터로 시작
    if (DEMO_MODE && inputCode === DEMO_CODE) {
      resetDemo()
    }

    navigate(`/join/${inputCode}`)
  }

  const handleJoin = async (e) => {
    e.preventDefault()
    if (!canJoin) return

    setSubmitting(true)
    setError('')

    try {
      const { project: joinedProject } = await joinProject(projectCode, {
        nickname: nickname.trim(),
      })

      navigate(`/projects/${joinedProject.code}`, { replace: true })
    } catch (err) {
      setError(ERROR_BY_CODE[err.code] ?? DEFAULT_ERROR)
      setSubmitting(false)

      if (err.code === 'PROJECT_FULL' || err.code === 'PROJECT_NOT_FOUND') {
        setProject(null)
      }
    }
  }

  const handleReset = () => {
    setInputCode('')
    setNickname('')
    setProject(null)
    setError('')
    navigate('/', { replace: true })
  }

  return (
    <div className='project-join'>
      <header className='project-join__header'>
        <img className='project-join__logo' src='/logo.svg' alt='' />
        <span className='project-join__brand'>속닥 SOKDAK</span>
      </header>

      <main className='project-join__main'>
        <section className='project-join__intro'>
          <h1 className='project-join__title'>속닥에 참여하기</h1>

          <p className='project-join__description'>
            모두가 의견을 낼 때까지 내용은 비공개예요. 전원이 제출하면 한 번에 공개하고, 투표로
            결정해요.
          </p>
        </section>

        <ol className='project-join__features'>
          {FEATURES.map((feature, index) => (
            <li className='project-join__feature' key={feature.title}>
              <span className='project-join__number'>{index + 1}</span>

              <div className='project-join__feature-content'>
                <h2 className='project-join__feature-title'>{feature.title}</h2>

                <p className='project-join__feature-description'>{feature.description}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className='project-join__form-area'>
          {!projectCode && (
            <form className='project-join__form' onSubmit={handleCodeSubmit}>
              <label className='project-join__field'>
                <span className='project-join__label'>참여 코드</span>

                <input
                  className='project-join__input'
                  type='text'
                  value={inputCode}
                  onChange={handleCodeChange}
                  placeholder='6자리 코드를 입력하세요.'
                  maxLength={6}
                  autoComplete='off'
                  autoCapitalize='characters'
                  spellCheck={false}
                  required
                />
              </label>

              {DEMO_MODE && (
                <button
                  type='button'
                  className='project-join__demo-hint'
                  onClick={() => {
                    setInputCode(DEMO_CODE)
                    setError('')
                  }}
                >
                  <span className='project-join__demo-badge'>DEMO</span>
                  체험용 데모 코드
                  <strong className='project-join__demo-code'>{DEMO_CODE}</strong>
                </button>
              )}

              {error && (
                <p className='project-join__error' role='alert'>
                  {error}
                </p>
              )}

              <BottomButton type='submit' disabled={!canCheck}>
                코드로 입장
              </BottomButton>
            </form>
          )}

          {projectCode && checking && (
            <div className='project-join__form'>
              <p className='project-join__status' role='status'>
                참여 정보를 확인하고 있어요.
              </p>
            </div>
          )}

          {projectCode && !checking && project && (
            <form className='project-join__form' onSubmit={handleJoin}>
              <div className='project-join__project-info'>
                <p className='project-join__project-name'>{project.name}</p>

                <span className='project-join__project-code'>{project.code}</span>
              </div>

              <label className='project-join__field'>
                <span className='project-join__label'>내 닉네임</span>

                <input
                  className='project-join__input'
                  type='text'
                  value={nickname}
                  onChange={(e) => {
                    setNickname(e.target.value)
                    setError('')
                  }}
                  placeholder='닉네임을 입력하세요.'
                  disabled={submitting}
                  autoComplete='off'
                  required
                />
              </label>

              {error && (
                <p className='project-join__error' role='alert'>
                  {error}
                </p>
              )}

              <BottomButton type='submit' disabled={!canJoin}>
                {submitting ? '입장 중...' : '프로젝트 입장'}
              </BottomButton>

              <button
                type='button'
                className='project-join__reset'
                onClick={handleReset}
                disabled={submitting}
              >
                다른 코드로 입장하기
              </button>
            </form>
          )}

          {projectCode && !checking && !project && error && (
            <div className='project-join__form'>
              <p className='project-join__error' role='alert'>
                {error}
              </p>

              <BottomButton onClick={handleReset}>다시 입력하기</BottomButton>
            </div>
          )}
        </div>

        <BottomButtonGroup>
          <BottomButton
            variant='secondary'
            onClick={() => navigate('/projects/new')}
            disabled={submitting}
          >
            새 프로젝트 만들기
          </BottomButton>

          <p className='project-join__footer'>로그인 없이 코드와 닉네임만으로 참여해요</p>
        </BottomButtonGroup>
      </main>
    </div>
  )
}

export default ProjectJoinPage
