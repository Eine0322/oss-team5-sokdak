import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TopicNewPage from '../pages/topic-new/TopicNewPage';

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={null} />
        <Route path="/topics/new/:code" element={<TopicNewPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;