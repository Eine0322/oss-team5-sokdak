import { useState } from 'react';
import sparkle from '../../../assets/sparkle.svg';
import BottomButton from '../../../components/bottom-button/BottomButton';
import VoteOption from '../components/VoteOption';
import './VotePage.css';

const DUMMY_CANDIDATES = [
  {
    id: 'c_01',
    text: '화요일 저녁이 가장 좋다고 생각합니다. 수업이 일찍 끝나기 때문입니다.',
    order: 1,
  },
  {
    id: 'c_02',
    text: '수요일 점심시간에 짧게 진행하면 좋겠습니다.',
    order: 2,
  },
  {
    id: 'c_03',
    text: '월요일 저녁이면 모두 참석할 수 있다고 생각합니다.',
    order: 3,
  },
];

function VotePage() {
  const [selectedId, setSelectedId] = useState(null);

  // TODO: BE 구현 후 getVoteCandidates(), getVoteStatus() 연동

  const handleSelect = (id) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const handleVote = () => {
    if (!selectedId) return;

    // TODO: BE 구현 후 submitVote() 연동
    console.log('선택한 후보:', selectedId);
  };

  return (
    <main className="vote">
      <div className="vote__content">
        <div className="vote__progress">
          <div className="vote__progress-bars">
            <span className="vote__progress-bar vote__progress-bar--completed" />
            <span className="vote__progress-bar vote__progress-bar--active" />
            <span className="vote__progress-bar" />
          </div>

          <div className="vote__progress-labels">
            <span>1 의견 제출</span>
            <span className="vote__progress-label--active">2 투표</span>
            <span>3 결과</span>
          </div>
        </div>

        <h2 className="vote__title">
          <img src={sparkle} alt="" className="vote__title-icon" />
          투표하기
        </h2>

        <section className="vote__section">
          <div className="vote__section-header">
            <h3 className="vote__section-title">
              의견 {DUMMY_CANDIDATES.length}개
            </h3>

            <p className="vote__notice">
              작성자는 공개되지 않아요
            </p>
          </div>

          <div
            className="vote__options"
            role="group"
            aria-label="투표 후보 선택"
          >
            {DUMMY_CANDIDATES.map((candidate) => (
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
        <BottomButton
          variant="primary"
          disabled={!selectedId}
          onClick={handleVote}
        >
          투표 완료하기
        </BottomButton>
      </div>
    </main>
  );
}

export default VotePage;
