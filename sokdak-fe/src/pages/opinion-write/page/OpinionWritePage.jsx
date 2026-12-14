// 구현 목록
// [1] 진행 단계 표시
// [2] 내 의견 입력칸 및 "익명·비공개" 뱃지 표시
// [3] 1인 1의견 안내 문구 표시
// [4] AI의 내용 교정 카드 표시
// [5] 수정 내용 저장하기 버튼
// [6] 익명으로 제출하기 버튼 (저장된 의견이 있을 때만 활성화)
// (상단 뒤로가기와 안건 제목은 HeaderLayout이 표시)
// TODO: 기존 의견 불러오기, 의견 저장, 교정 요청 API 연동
// TODO: 교정 실패 화면
// TODO: 최종 제출 확인 바텀시트 및 최종 제출 API 연동

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import BottomButton from '../../../components/bottom-button/BottomButton'
import BottomButtonGroup from '../../../components/bottom-button/BottomButtonGroup'
import './OpinionWritePage.css'

const STAGES = ['의견 제출', '공개·투표', '결과']

// TODO: 서버 연결 시 교체
const MOCK_CORRECTED = '화요일 저녁이 가장 좋다고 생각합니다.\n수업이 일찍 끝나기 때문입니다.'

function OpinionWritePage() {
  const { topicId, code } = useParams()
  const navigate = useNavigate()

  const [opinion, setOpinion] = useState('')
  const [corrected, setCorrected] = useState('')
  const [dirty, setDirty] = useState(false) // 입력 후 아직 저장하지 않은 상태

  const hasOpinion = opinion.trim().length > 0
  const canSave = hasOpinion && dirty
  const canSubmit = hasOpinion && !dirty && corrected !== ''

  const handleChange = (e) => {
    setOpinion(e.target.value)
    setDirty(true)
  }

  // [5] 수정 내용 저장하기
  const handleSave = () => {
    // TODO: 의견 저장 및 교정 요청 API 연동
    setCorrected(MOCK_CORRECTED)
    setDirty(false)
  }

  // [6] 익명으로 제출하기
  const handleSubmit = () => {
    // TODO: 최종 제출 확인 바텀시트 띄우기
    navigate(`/topics/${topicId}/${code}`)
  }

  return (
    <div className='opinion-write'>
      <div className='opinion-write__body'>
        {/* [1] 진행 단계 */}
        <section>
          <div className='opinion-write__bars'>
            {STAGES.map((name, i) => (
              <div
                key={name}
                className={`opinion-write__bar${i === 0 ? ' opinion-write__bar--on' : ''}`}
              />
            ))}
          </div>
          <div className='opinion-write__stages'>
            {STAGES.map((name, i) => (
              <div key={name} className={i === 0 ? 'opinion-write__stage--now' : ''}>
                {i + 1} {name}
              </div>
            ))}
          </div>
        </section>

        {/* [2] 내 의견 입력 */}
        <section className='opinion-write__section'>
          <div className='opinion-write__row'>
            <label htmlFor='opinion-input' className='opinion-write__label'>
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
          />
          {/* [3] 안내 문구 */}
          <p className='opinion-write__hint'>
            1인당 하나만 제출할 수 있어요. 전원이 제출하면 모두에게 한 번에 공개돼요.
          </p>
        </section>

        {/* [4] AI의 내용 교정 카드 */}
        {corrected && (
          <section className='opinion-write__ai'>
            <span className='opinion-write__ai-badge'>AI의 내용 교정</span>
            <p className='opinion-write__ai-text'>{corrected}</p>
          </section>
        )}

        {/* [5] 수정 내용 저장하기 */}
        <BottomButton variant='outline' disabled={!canSave} onClick={handleSave}>
          수정 내용 저장하기
        </BottomButton>
      </div>

      {/* [6] 익명으로 제출하기 */}
      <div className='opinion-write__footer'>
        <BottomButtonGroup>
          <BottomButton disabled={!canSubmit} onClick={handleSubmit}>
            익명으로 제출하기
          </BottomButton>
        </BottomButtonGroup>
      </div>
    </div>
  )
}

export default OpinionWritePage