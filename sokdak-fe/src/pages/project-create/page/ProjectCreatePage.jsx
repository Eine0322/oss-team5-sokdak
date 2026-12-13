import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createProject } from '../../../api/projects'
import BottomButton from '../../../components/bottom-button/BottomButton'
import BottomButtonGroup from '../../../components/bottom-button/BottomButtonGroup'
import './ProjectCreatePage.css'

const MIN_PARTICIPANTS = 3

const ERROR_BY_CODE = {
  VALIDATION_ERROR: '프로젝트 이름, 참여 인원, 닉네임을 확인해 주세요.',
  FORBIDDEN: '요청이 허용되지 않았어요. 다시 접속해 주세요.',
  INTERNAL_ERROR: '프로젝트를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
}

const DEFAULT_ERROR = '문제가 생겼어요. 잠시 후 다시 시도해 주세요.'

function ProjectCreatePage() {
  const navigate = useNavigate()

  const [projectName, setProjectName] = useState('')
  const [participantCount, setParticipantCount] = useState(MIN_PARTICIPANTS)
  const [nickname, setNickname] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdCode, setCreatedCode] = useState('')

  const isDisabled = submitting || Boolean(createdCode)

  const canSubmit =
    projectName.trim().length > 0 &&
    nickname.trim().length > 0 &&
    participantCount >= MIN_PARTICIPANTS &&
    !isDisabled

  const handleDecrease = () => {
    setParticipantCount((prev) => Math.max(MIN_PARTICIPANTS, prev - 1))
  }

  const handleIncrease = () => {
    setParticipantCount((prev) => prev + 1)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!canSubmit) return

    setSubmitting(true)
    setError('')

    try {
      const { project } = await createProject({
        name: projectName.trim(),
        expectedParticipantCount: participantCount,
        nickname: nickname.trim(),
      })

      setCreatedCode(project.code)

      // TODO: 프로젝트 대시보드 이동 (#17)
    } catch (err) {
      setError(ERROR_BY_CODE[err.code] ?? DEFAULT_ERROR)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='project-create'>
      <header className='project-create__header'>
        <button
          type='button'
          className='project-create__back'
          aria-label='뒤로'
          onClick={() => navigate(-1)}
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

        <h1 className='project-create__title'>새 프로젝트</h1>
      </header>

      <form className='project-create__form' onSubmit={handleSubmit}>
        <div className='project-create__fields'>
          <label className='project-create__field'>
            <span className='project-create__label'>프로젝트 이름</span>

            <input
              className='project-create__input'
              type='text'
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder='프로젝트 이름을 입력하세요.'
              disabled={isDisabled}
              required
            />
          </label>

          <div
            className='project-create__field'
            role='group'
            aria-labelledby='participant-count-label'
          >
            <span id='participant-count-label' className='project-create__label'>
              예정 참여 인원
            </span>

            <div className='project-create__counter'>
              <button
                type='button'
                className='project-create__counter-button'
                onClick={handleDecrease}
                disabled={participantCount <= MIN_PARTICIPANTS || isDisabled}
                aria-label='인원 감소'
              >
                <svg
                  width='20'
                  height='20'
                  viewBox='0 0 24 24'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='1.5'
                  strokeLinecap='round'
                  aria-hidden='true'
                >
                  <path d='M5 12h14' />
                </svg>
              </button>

              <span className='project-create__count' aria-live='polite'>
                {participantCount}명
              </span>

              <button
                type='button'
                className='project-create__counter-button'
                onClick={handleIncrease}
                disabled={isDisabled}
                aria-label='인원 증가'
              >
                <svg
                  width='20'
                  height='20'
                  viewBox='0 0 24 24'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='1.5'
                  strokeLinecap='round'
                  aria-hidden='true'
                >
                  <path d='M5 12h14M12 5v14' />
                </svg>
              </button>
            </div>

            <p className='project-create__description'>
              나를 포함한 전체 인원이에요. 최소 3명부터 가능해요. 이 인원이 모두 입장해야 ‘전원’의
              기준이 정해져요.
            </p>
          </div>

          <label className='project-create__field'>
            <span className='project-create__label'>내 닉네임</span>

            <input
              className='project-create__input'
              type='text'
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder='닉네임을 입력하세요.'
              disabled={isDisabled}
              required
            />

            <span className='project-create__description'>
              만든 사람도 참여자 1명으로 들어가요. 프로젝트 안에서 겹치지 않는 이름이어야 해요.
            </span>
          </label>
        </div>

        <section className='project-create__notice'>
          <h2 className='project-create__notice-title'>알아두세요</h2>

          <ul className='project-create__notice-list'>
            <li>예정 인원이 모두 입장하면 모집이 마감돼요. 이후에는 참여자를 바꿀 수 없어요.</li>
            <li>
              이 기기에 참여 정보가 저장돼요. 정보를 잃으면 기존 참여 권한을 되찾을 수 없어요.
            </li>
            <li>로그인이 없어서 한 사람이 여러 닉네임으로 참여하는 것까지 막을 수는 없어요.</li>
          </ul>
        </section>

        <BottomButtonGroup>
          {error && (
            <p className='project-create__description' role='alert'>
              {error}
            </p>
          )}

          {createdCode && (
            <p className='project-create__description' role='status'>
              프로젝트가 생성됐어요. 참여 코드 {createdCode}
            </p>
          )}

          <BottomButton type='submit' disabled={!canSubmit}>
            {submitting
              ? '프로젝트 생성 중...'
              : createdCode
                ? '프로젝트 생성 완료'
                : '프로젝트 만들기'}
          </BottomButton>
        </BottomButtonGroup>
      </form>
    </div>
  )
}

export default ProjectCreatePage
