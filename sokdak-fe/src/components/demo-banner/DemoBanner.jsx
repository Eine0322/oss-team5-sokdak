import { useLocation } from 'react-router-dom'
import { DEMO_MODE } from '../../demo/demoData'
import { DEMO_CODE, resetDemo } from '../../demo/demoApi'
import './DemoBanner.css'

function DemoBanner() {
  const { pathname } = useLocation()

  // 모든 라우트의 마지막 경로가 참여 코드이므로 이를 기준으로 데모 여부 판단
  const lastSegment = pathname.split('/').filter(Boolean).at(-1)?.toUpperCase()

  if (!DEMO_MODE || lastSegment !== DEMO_CODE) {
    return null
  }

  const handleReset = () => {
    resetDemo()
    window.location.assign('/')
  }

  return (
    <div className='demo-banner' role='status'>
      <span className='demo-banner__badge'>DEMO</span>

      <span className='demo-banner__text'>체험용 데이터예요. 이 브라우저에만 저장돼요.</span>

      <button type='button' className='demo-banner__reset' onClick={handleReset}>
        처음부터
      </button>
    </div>
  )
}

export default DemoBanner
