import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import Header from './Header';

function HeaderLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { code } = useParams();

  const title = location.state?.topicTitle ?? '정기 회의 요일';

  const handleBack = () => {
    if (location.pathname.includes('/results/')) {
      navigate(`/projects/${code}`);
      return;
    }

    navigate(-1);
  };

  return (
    <>
      <Header title={title} onBack={handleBack} />
      <Outlet />
    </>
  );
}

export default HeaderLayout;
