import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createTopic } from '../../api/topics'
import Header from '../../components/header/Header'
import BottomButton from '../../components/bottom-button/BottomButton'
import BottomButtonGroup from '../../components/bottom-button/BottomButtonGroup'
import './TopicNewPage.css'

const ERROR_BY_CODE = {
  VALIDATION_ERROR: '입력한 내용을 확인해 주세요.',
  PROJECT_NOT_FOUND: '존재하지 않는 프로젝트예요.',
  PROJECT_NOT_ACTIVE: '참여자 모집이 끝나야 안건을 등록할 수 있어요.',
  PARTICIPANT_SESSION_INVALID: '참여 정보가 만료됐어요. 다시 입장해 주세요.',
  FORBIDDEN: '프로젝트에 접근할 권한이 없어요.',
  INTERNAL_ERROR: '서버에 문제가 발생했어요. 잠시 후 다시 시도해 주세요.',
}

const DEFAULT_ERROR = '문제가 생겼어요. 잠시 후 다시 시도해 주세요.'

function TopicNewPage() {
  const { code } = useParams()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const canSubmit = title.trim().length > 0 && !submitting

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!canSubmit) return

    setSubmitting(true)
    setError('')

    try {
      const topic = await createTopic(code, {
        title: title.trim(),
        description: description.trim(),
      })

      if (!topic?.id) {
        throw new Error('Invalid topic response')
      }

      navigate(`/topics/${topic.id}/${code}`)
    } catch (err) {
      if (err.status === 401) {
        navigate(`/join/${code}`, { replace: true })
        return
      }

      setError(ERROR_BY_CODE[err.code] ?? DEFAULT_ERROR)
      setSubmitting(false)
    }
  }

  return (
    <div className='topic-new'>
      <Header title='새 안건' onBack={() => navigate(`/projects/${code}`)} />

      <form className='topic-new__form' onSubmit={handleSubmit}>
        <div className='topic-new__fields'>
          <label className='topic-new__field'>
            <span className='topic-new__label'>
              제목 (필수)<span className='topic-new__required'>*</span>
            </span>
            <input
              className='topic-new__input'
              type='text'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
            />
          </label>

          <label className='topic-new__field'>
            <span className='topic-new__label'>설명 (선택)</span>
            <textarea
              className='topic-new__textarea'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='이번 학기 동아리 정기 회의 요일 정하기'
            />
          </label>

          {error && (
            <p className='topic-new__error' role='alert'>
              {error}
            </p>
          )}
        </div>

        <BottomButtonGroup>
          <BottomButton type='submit' disabled={!canSubmit}>
            {submitting ? '등록 중...' : '안건 등록하기'}
          </BottomButton>
        </BottomButtonGroup>
      </form>
    </div>
  )
}

export default TopicNewPage