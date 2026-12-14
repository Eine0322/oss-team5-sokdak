import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import BottomButton from '../../../components/bottom-button/BottomButton'
import BottomButtonGroup from '../../../components/bottom-button/BottomButtonGroup'
import './OpinionWritePage.css'

const STAGES = ['의견 제출', '공개·투표', '결과']

async function requestOpinionApi(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    cache: 'no-store',
    ...options,
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const error = new Error(data.error?.message ?? '요청에 실패했습니다.')
    error.status = res.status
    error.code = data.error?.code
    throw error
  }

  return data
}

function OpinionWritePage() {
  const { topicId, code } = useParams()
  const navigate = useNavigate()

  const [opinion, setOpinion] = useState('')
  const [corrected, setCorrected] = useState('')
  const [sourceVersion, setSourceVersion] = useState(null)
  const [reviewVersion, setReviewVersion] = useState(null)

  const [dirty, setDirty] = useState(false)
  const [reviewDirty, setReviewDirty] = useState(false)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let ignore = false

    const loadOpinion = async () => {
      setLoading(true)
      setError('')

      try {
        const data = await requestOpinionApi(
          `/api/topics/${encodeURIComponent(topicId)}/opinions/me`
        )

        if (ignore) return

        const saved = data.opinion

        if (saved) {
          setOpinion(saved.originalText ?? '')
          setCorrected(saved.reviewText ?? '')
          setSourceVersion(saved.sourceVersion ?? null)
          setReviewVersion(saved.reviewVersion ?? null)

          if (saved.status === 'CONFIRMED') {
            navigate(`/topics/${topicId}/${code}`, {
              replace: true,
            })
            return
          }
        }
      } catch (err) {
        if (ignore) return

        if (err.status === 401) {
          navigate(`/join/${code}`, { replace: true })
          return
        }

        setError(err.message)
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadOpinion()

    return () => {
      ignore = true
    }
  }, [topicId, code, navigate])

  const hasOpinion = opinion.trim().length > 0

  const canSave =
    hasOpinion &&
    (dirty || reviewDirty) &&
    !processing &&
    !loading

  const canSubmit =
    hasOpinion &&
    !dirty &&
    !reviewDirty &&
    Number.isSafeInteger(reviewVersion) &&
    reviewVersion > 0 &&
    corrected.trim().length > 0 &&
    !processing &&
    !loading

  const handleChange = (e) => {
    setOpinion(e.target.value)
    setDirty(true)
    setError('')
    setNotice('')
  }

  const handleReviewChange = (e) => {
    setCorrected(e.target.value)
    setReviewDirty(true)
    setError('')
    setNotice('')
  }

  const saveReview = async (
    text,
    currentSourceVersion,
    currentReviewVersion
  ) => {
    const data = await requestOpinionApi(
      `/api/topics/${encodeURIComponent(topicId)}/opinions/me/review`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText: text.trim(),
          sourceVersion: currentSourceVersion,
          reviewVersion: currentReviewVersion,
        }),
      }
    )

    const saved = data.opinion

    setCorrected(saved.reviewText ?? text.trim())
    setReviewVersion(saved.reviewVersion)
    setReviewDirty(false)
    setNotice('검토 문구를 저장했어요.')
  }

  const handleSave = async () => {
    if (!canSave) return

    setProcessing(true)
    setError('')
    setNotice('')

    try {
      if (dirty) {
        const data = await requestOpinionApi(
          `/api/topics/${encodeURIComponent(topicId)}/opinions/me`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              originalText: opinion.trim(),
              sourceVersion,
            }),
          }
        )

        const saved = data.opinion
        const newSourceVersion = saved.sourceVersion

        setOpinion(saved.originalText)
        setSourceVersion(newSourceVersion)
        setDirty(false)
        setReviewDirty(false)
        setReviewVersion(null)
        setCorrected('')

        setNotice('의견을 저장했어요. AI가 말투를 교정하고 있어요.')

        try {
          const normalized = await requestOpinionApi(
            `/api/topics/${encodeURIComponent(topicId)}/opinions/me/normalize`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sourceVersion: newSourceVersion,
              }),
            }
          )

          setCorrected(normalized.opinion.reviewText ?? '')
          setReviewVersion(normalized.opinion.reviewVersion)
          setNotice(
            'AI 교정이 완료됐어요. 내용을 확인한 뒤 최종 제출해 주세요.'
          )
        } catch (normalizeError) {
          if (normalizeError.status === 401) {
            navigate(`/join/${code}`, { replace: true })
            return
          }

          setCorrected(saved.originalText)
          setReviewDirty(true)
          setError(
            'AI 교정에 실패했어요. 아래 문구를 직접 확인하거나 수정한 뒤 저장해 주세요.'
          )
        }

        return
      }

      if (reviewDirty) {
        if (!corrected.trim()) {
          setError('검토 문구를 입력해 주세요.')
          return
        }

        await saveReview(
          corrected,
          sourceVersion,
          reviewVersion
        )
      }
    } catch (err) {
      if (err.status === 401) {
        navigate(`/join/${code}`, { replace: true })
        return
      }

      setError(err.message || '의견을 저장하지 못했어요.')
    } finally {
      setProcessing(false)
    }
  }

  // 최종 제출 후 안건 상세 페이지로 이동
  const handleSubmit = async () => {
    if (!canSubmit) return

    setProcessing(true)
    setError('')
    setNotice('')

    try {
      await requestOpinionApi(
        `/api/topics/${encodeURIComponent(topicId)}/opinions/me/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reviewVersion }),
        }
      )

      navigate(`/topics/${topicId}/${code}`, {
        replace: true,
      })
    } catch (err) {
      if (err.status === 401) {
        navigate(`/join/${code}`, { replace: true })
        return
      }

      if (err.code === 'OPINION_ALREADY_CONFIRMED') {
        navigate(`/topics/${topicId}/${code}`, {
          replace: true,
        })
        return
      }

      setError(err.message || '최종 제출에 실패했어요.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className='opinion-write'>
      <div className='opinion-write__body'>
        <section>
          <div className='opinion-write__bars'>
            {STAGES.map((name, i) => (
              <div
                key={name}
                className={`opinion-write__bar${
                  i === 0 ? ' opinion-write__bar--on' : ''
                }`}
              />
            ))}
          </div>

          <div className='opinion-write__stages'>
            {STAGES.map((name, i) => (
              <div
                key={name}
                className={
                  i === 0 ? 'opinion-write__stage--now' : ''
                }
              >
                {i + 1} {name}
              </div>
            ))}
          </div>
        </section>

        <section className='opinion-write__section'>
          <div className='opinion-write__row'>
            <label
              htmlFor='opinion-input'
              className='opinion-write__label'
            >
              내 의견
            </label>

            <span className='opinion-write__badge'>
              <svg
                width='12'
                height='12'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2.4'
                strokeLinecap='round'
                strokeLinejoin='round'
                aria-hidden='true'
              >
                <rect x='5' y='11' width='14' height='9' rx='2' />
                <path d='M8 11V8a4 4 0 018 0v3' />
              </svg>
              익명 · 비공개
            </span>
          </div>

          <textarea
            id='opinion-input'
            className='opinion-write__textarea'
            value={opinion}
            onChange={handleChange}
            placeholder='내 의견을 자유롭게 적어 주세요'
            maxLength={1000}
            disabled={loading || processing}
          />

          <p className='opinion-write__hint'>
            1인당 하나만 제출할 수 있어요. 전원이 제출하면
            모두에게 한 번에 공개돼요.
          </p>
        </section>

        {corrected && (
          <section className='opinion-write__ai'>
            <span className='opinion-write__ai-badge'>
              AI의 내용 교정
            </span>

            <textarea
              className='opinion-write__textarea'
              value={corrected}
              onChange={handleReviewChange}
              aria-label='공개할 의견 확인 및 수정'
              maxLength={1000}
              disabled={loading || processing || dirty}
            />

            <p className='opinion-write__hint'>
              원래 의견과 비교해 의미가 달라지지 않았는지 확인해 주세요.
              필요한 경우 직접 수정하고 저장할 수 있어요.
            </p>
          </section>
        )}

        {loading && (
          <p role='status'>
            저장된 의견을 불러오고 있어요.
          </p>
        )}

        {notice && (
          <p className='opinion-write__hint' role='status'>
            {notice}
          </p>
        )}

        {error && (
          <p
            role='alert'
            style={{ color: '#dc2626', fontSize: '13px' }}
          >
            {error}
          </p>
        )}

        <BottomButton
          variant='outline'
          disabled={!canSave}
          onClick={handleSave}
        >
          {processing ? '처리 중...' : '수정 내용 저장하기'}
        </BottomButton>
      </div>

      <div className='opinion-write__footer'>
        <BottomButtonGroup>
          <BottomButton
            disabled={!canSubmit}
            onClick={handleSubmit}
          >
            {processing ? '제출 중...' : '익명으로 제출하기'}
          </BottomButton>
        </BottomButtonGroup>
      </div>
    </div>
  )
}

export default OpinionWritePage
