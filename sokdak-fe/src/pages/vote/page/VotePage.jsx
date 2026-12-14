import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import BottomButton from '../../../components/bottom-button/BottomButton';
import VoteOption from '../components/VoteOption';
import sparkle from '../../../assets/sparkle.svg';
import './VotePage.css';

// TODO: 백엔드 연동 후 실제 익명 후보 데이터로 교체
const MOCK_CANDIDATES = [
  {
    id: 'c_01',
    text: '화요일 저녁에 진행하면 좋겠습니다.',
    order: 1,
  },
  {
    id: 'c_02',
    text: '수요일 오후에 진행하면 좋겠습니다.',
    order: 2,
  },
  {
    id: 'c_03',
    text: '목요일 오후에 진행하면 좋겠습니다.',
    order: 3,
  },
];

function VotePage() {
  const { topicId, code } = useParams();
  const navigate = useNavigate();

  const [selectedId, setSelectedId] = useState(null);

  const handleSelect = (id) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const handleVote = () => {
    if (!selectedId) return;

    // TODO: 백엔드 연동 후 submitVote() 성공 시 이동
    navigate(`/topics/${topicId}/results/${code}`);
  };

  return (
    <div className="vote">
      <div className="vote__content">
        <div className="vote__progress">
          <div className="vote__progress-bars">
            <span className="vote__progress-bar vote__progress-bar--completed" />
            <span className="vote__progress-bar vote__progress-bar--active" />
            <span className="vote__progress-bar" />
          </div>

          <div className="vote__progress-labels">
            <span>1 의견 제출</span>
            <span className="vote__progress-label--active">2 공개·투표</span>
            <span>3 결과</span>
          </div>
        </div>

        <div className="vote__title">
          <img src={sparkle} alt="" className="vote__title-icon" />
          <span>투표하기</span>
        </div>

        <section className="vote__section">
          <div className="vote__section-header">
            <h2 className="vote__section-title">공개된 의견</h2>
            <p className="vote__notice">의견 {MOCK_CANDIDATES.length}개</p>
          </div>

          <div className="vote__options">
            {MOCK_CANDIDATES.map((candidate) => (
              <VoteOption
                key={candidate.id}
                id={candidate.id}
                text={candidate.text}
                selected={selectedId === candidate.id}
                onSelect={() => handleSelect(candidate.id)}
              />
            ))}
          </div>
        </section>
      </div>

      <div className="vote__footer">
        <BottomButton disabled={!selectedId} onClick={handleVote}>
          투표 완료하기
        </BottomButton>
      </div>
    </div>
  );
}

export default VotePage;
