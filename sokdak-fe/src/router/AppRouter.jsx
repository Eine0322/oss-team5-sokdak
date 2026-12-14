import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ProjectJoinPage from '../pages/project-join/page/ProjectJoinPage'
import ProjectCreatePage from '../pages/project-create/page/ProjectCreatePage'
import ProjectDashboardPage from '../pages/project-dashboard/page/ProjectDashboardPage'
import TopicNewPage from '../pages/topic-new/TopicNewPage'
import TopicDetailPage from '../pages/topic-detail/page/TopicDetailPage'
import HeaderLayout from '../components/header/HeaderLayout'
import OpinionWritePage from '../pages/opinion-write/page/OpinionWritePage'
import VotePage from '../pages/vote/page/VotePage'
import VoteResultPage from '../pages/vote-result/page/VoteResultPage'
import DemoBanner from '../components/demo-banner/DemoBanner'

import { installDemoApi } from '../demo/demoApi'

installDemoApi()

function AppRouter() {
  return (
    <BrowserRouter>
      <DemoBanner />
      <Routes>
        <Route path='/' element={<ProjectJoinPage />} />
        <Route path='/join/:code' element={<ProjectJoinPage />} />
        <Route path='/projects/new' element={<ProjectCreatePage />} />
        <Route path='/projects/:code' element={<ProjectDashboardPage />} />

        <Route path='/topics/new/:code' element={<TopicNewPage />} />
        <Route path='/topics/:topicId/:code' element={<TopicDetailPage />} />

        <Route element={<HeaderLayout />}>
          <Route
            path='/topics/:topicId/opinion/:code'
            element={<OpinionWritePage />}
          />
          <Route
            path='/topics/:topicId/vote/:code'
            element={<VotePage />}
          />
          <Route
            path='/topics/:topicId/results/:code'
            element={<VoteResultPage />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter
