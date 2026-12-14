import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getVoteCandidates, submitVote } from '../../../api/votes';
import BottomButton from '../../../components/bottom-button/BottomButton';
import VoteOption from '../components/VoteOption';
import sparkle from '../../../assets/sparkle.svg';
import './VotePage.css';

function VotePage() {
  const { topicId, code } = useParams();
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    const fetchCandidates = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await getVoteCandidates(topicId);

        if (ignore) return;

        if (data.status === 'COMPLETED') {
          navigate(`/topics/${topicId}/results/${code}`, {
            replace: true,
          });
          return;
        }

        if (data.status === 'COLLECTING') {
          navigate(`/topics/${topicId}/${code}`, {
            replace: true,
          });
          return;
        }

        if (data.status !== 'VOTING') {
          setError('현재 투표를 진행할 수 없습니다.');
          return;
        }

        setCandidates(data.candidates ?? []);
      } catch (err) {
        if (ignore) return;

        if (err.status === 401) {
          navigate(`/join/${code}`, { replace: true });
          return;
        }

        setError('공개된 의견을 불러오지 못했어요.');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchCandidates();

    return () => {
      ignore = true;
    };
  }, [topicId, code, navigate]);

  const handleSelect = (id) => {
    if (submitting) return;

    setSelectedId((prev) => (prev === id ? null : id));
    setError('');
  };

  const handleVote = async () => {
    if (!selectedId || submitting) return;

    setSubmitting(true);
    setError('');

    try {
      await submitVote(topicId, selectedId);

      // 투표 완료 후 프로젝트 대시보드로 이동
      navigate(`/projects/${code}`, { replace: true });
    } catch (err) {
      if (err.status === 401) {
        navigate(`/join/${code}`, { replace: true });
        return;
      }

      if (err.code === 'ALREADY_VOTED') {
        navigate(`/projects/${code}`, { replace: true });
        return;
      }

      if (err.code === 'INVALID_TOPIC_STATE') {
        setError('투표가 이미 종료되었거나 현재 투표할 수 없는 안건입니다.');
      } else if (err.code === 'INVALID_CANDIDATE') {
        setError('유효하지 않은 의견입니다. 다시 선택해 주세요.');
      } else {
        setError('투표를 완료하지 못했어요. 다시 시도해 주세요.');
      }
    } finally {
      setSubmitting(false);
    }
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
            <p className="vote__notice">
              의견 {candidates.length}개
            </p>
          </div>

          {loading ? (
            <p role="status">공개된 의견을 불러오고 있어요.</p>
          ) : (
            <div className="vote__options">
              {candidates.map((candidate) => (
                <VoteOption
                  key={candidate.id}
                  id={candidate.id}
                  text={candidate.text}
                  selected={selectedId === candidate.id}
                  onSelect={() => handleSelect(candidate.id)}
                />
              ))}
            </div>
          )}

          {error && (
            <p role="alert">{error}</p>
          )}
        </section>
      </div>

      <div className="vote__footer">
        <BottomButton
          disabled={!selectedId || loading || submitting}
          onClick={handleVote}
        >
          {submitting ? '투표 처리 중...' : '투표 완료하기'}
        </BottomButton>
      </div>
    </div>
  );
}

export default VotePage;
