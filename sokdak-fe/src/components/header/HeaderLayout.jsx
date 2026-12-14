import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Header from './Header';

function HeaderLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const title = location.state?.topicTitle ?? '정기 회의 요일';

  return (
    <>
      <Header title={title} onBack={() => navigate(-1)} />
      <Outlet />
    </>
  );
}

export default HeaderLayout;
