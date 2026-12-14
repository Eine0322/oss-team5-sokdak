import { useNavigate, useParams } from 'react-router-dom';
import WinnerCard from '../components/WinnerCard';
import ResultBar from '../components/ResultBar';
import './VoteResultPage.css';

// TODO: 백엔드 연동 후 실제 결과 데이터로 교체
const DUMMY_RESULTS = {
  status: 'COMPLETED',
  completionReason: 'VOTE_COMPLETED',
  completedAt: '2026-11-17',
  totalVotes: 3,
  winningCandidateIds: ['c_01'],
  candidates: [
    {
      id: 'c_01',
      text: '화요일 저녁이 가장 좋다고 생각합니다. 수업이 일찍 끝나기 때문입니다.',
      order: 1,
      voteCount: 2,
      voteRate: 66.7,
    },
    {
      id: 'c_02',
      text: '수요일 점심시간에 짧게 진행하면 좋겠습니다.',
      order: 2,
      voteCount: 1,
      voteRate: 33.3,
    },
    {
      id: 'c_03',
      text: '월요일 저녁이면 모두 참석할 수 있다고 생각합니다.',
      order: 3,
      voteCount: 0,
      voteRate: 0,
    },
  ],
};

function VoteResultPage() {
  const navigate = useNavigate();
  const { code } = useParams();

  // TODO: BE 구현 후 getVoteResults() 연동
  const results = DUMMY_RESULTS;

  const isSingleCandidate = results.completionReason === 'SINGLE_CANDIDATE';

  const candidates = [...results.candidates].sort(
    (a, b) => a.order - b.order
  );

  const winners = candidates.filter((candidate) =>
    results.winningCandidateIds.includes(candidate.id)
  );

  const handleBack = () => {
    navigate(`/projects/${code}`, { replace: true });
  };

  return (
    <main className="vote-result">
      <div className="vote-result__content">
        <div className="vote-result__progress">
          <div className="vote-result__progress-bars">
            <span className="vote-result__progress-bar vote-result__progress-bar--completed" />
            <span className="vote-result__progress-bar vote-result__progress-bar--completed" />
            <span className="vote-result__progress-bar vote-result__progress-bar--active" />
          </div>

          <div className="vote-result__progress-labels">
            <span>1 의견 제출</span>
            <span>2 공개·투표</span>
            <span className="vote-result__progress-label--active">
              3 결과
            </span>
          </div>
        </div>

        <WinnerCard
          winners={winners}
          isSingleCandidate={isSingleCandidate}
        />

        {!isSingleCandidate && (
          <section className="vote-result__section">
            <div className="vote-result__section-header">
              <h2 className="vote-result__section-title">
                전체 투표
              </h2>

              <span className="vote-result__total">
                총 {results.totalVotes}표
              </span>
            </div>

            <div className="vote-result__list">
              {candidates.map((candidate) => (
                <ResultBar
                  key={candidate.id}
                  candidate={candidate}
                  isWinner={results.winningCandidateIds.includes(candidate.id)}
                />
              ))}
            </div>
          </section>
        )}

        {!isSingleCandidate && (
          <p className="vote-result__notice">
            득표율은 소수점 첫째 자리까지 표시해서 합계가 100%와 다를 수 있어요.
            작성자와 투표자, 개별 선택은 공개되지 않아요.
          </p>
        )}

        <section className="vote-result__history">
          <div className="vote-result__history-info">
            <h2 className="vote-result__history-title">
              결정 내역
            </h2>

            <p className="vote-result__history-detail">
              {isSingleCandidate
                ? '단일 후보 자동 확정'
                : `${results.totalVotes}명 전원 투표 완료`}
              {results.completedAt && (
                <>
                  {' · '}
                  {results.completedAt.replaceAll('-', '.')}
                </>
              )}
            </p>
          </div>

          <span className="vote-result__history-winner">
            {winners.map((winner) => `의견 ${winner.order}`).join(', ')}
          </span>
        </section>
      </div>

      <div className="vote-result__footer">
        <button
          type="button"
          className="vote-result__back-button"
          onClick={handleBack}
        >
          안건 목록으로
        </button>
      </div>
    </main>
  );
}

export default VoteResultPage;
