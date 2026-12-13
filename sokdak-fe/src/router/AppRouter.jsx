import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TopicNewPage from '../pages/topic-new/TopicNewPage';
import TopicDetailPage from '../pages/topic-detail/page/TopicDetailPage';
import HeaderLayout from '../components/header/HeaderLayout';
import VotePage from '../pages/vote/page/VotePage';

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={null} />
        <Route path="/topics/new/:code" element={<TopicNewPage />} />
        <Route path="/topics/:topicId/:code" element={<TopicDetailPage />} />

        <Route element={<HeaderLayout />}>
          <Route path="/topics/:topicId/vote/:code" element={<VotePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;
