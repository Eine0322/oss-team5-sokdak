import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ProjectJoinPage from '../pages/project-join/page/ProjectJoinPage'
import ProjectCreatePage from '../pages/project-create/page/ProjectCreatePage'
import ProjectDashboardPage from '../pages/project-dashboard/page/ProjectDashboardPage'
import TopicNewPage from '../pages/topic-new/TopicNewPage'
import TopicDetailPage from '../pages/topic-detail/page/TopicDetailPage'

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path='/' element={<ProjectJoinPage />} />
        <Route path='/join/:code' element={<ProjectJoinPage />} />
        <Route path='/projects/new' element={<ProjectCreatePage />} />
        <Route path='/projects/:code' element={<ProjectDashboardPage />} />
        <Route path='/topics/new/:code' element={<TopicNewPage />} />
        <Route path='/topics/:topicId/:code' element={<TopicDetailPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter
