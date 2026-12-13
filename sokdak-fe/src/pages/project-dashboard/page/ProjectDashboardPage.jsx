import { useParams } from 'react-router-dom'
import './ProjectDashboardPage.css'

// 화면 이동 확인 위해서 일부 구현해둠 -Eine0322

function ProjectDashboardPage() {
  const { code } = useParams()

  return (
    <div className='project-dashboard'>
      <h1>프로젝트 대시보드</h1>
      <p>참여 코드 {code}</p>

      {/* TODO: 프로젝트 정보 조회 및 참여 코드 복사 */}
      {/* TODO: 참여자 목록 및 참여 인원 현황 표시 */}
      {/* TODO: 안건 목록 및 진행 상태 표시 */}
      {/* TODO: 안건 선택 시 상세 화면 이동 */}
    </div>
  )
}

export default ProjectDashboardPage
