import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createTopic } from '../../api/topics';
import BottomButton from '../../components/bottom-button/BottomButton';
import BottomButtonGroup from '../../components/bottom-button/BottomButtonGroup';
import './TopicNewPage.css';

// TODO: API 명세서의 error.code 값과 문구로 채우기
const ERROR_BY_CODE = {
  // 'INVALID_INPUT': '제목을 입력해 주세요.',
  // 'UNAUTHORIZED': '참여 정보가 없어요. 코드로 다시 입장해 주세요.',
  // 'FORBIDDEN': '이 프로젝트의 참여자가 아니에요.',
  // 'INVALID_STAGE': '모집이 끝나야 안건을 등록할 수 있어요.',
};

const DEFAULT_ERROR = '문제가 생겼어요. 잠시 후 다시 시도해 주세요.';

function TopicNewPage() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = title.trim().length > 0 && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError('');
    try {
      const topic = await createTopic(code, {
        title: title.trim(),
        description: description.trim(),
      });
      navigate(`/topics/${topic.id}/${code}`);
    } catch (err) {
      setError(ERROR_BY_CODE[err.code] ?? DEFAULT_ERROR);
      setSubmitting(false);
    }
  };

  return (
    <div className="topic-new">
      <header className="topic-new__header">
        <button
          type="button"
          className="topic-new__back"
          aria-label="뒤로"
          onClick={() => navigate(`/projects/${code}`)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <h1 className="topic-new__title">새 안건</h1>
      </header>

      <form className="topic-new__form" onSubmit={handleSubmit}>
        <div className="topic-new__fields">
          <label className="topic-new__field">
            <span className="topic-new__label">
              제목 (필수)<span className="topic-new__required">*</span>
            </span>
            <input
              className="topic-new__input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
            />
          </label>

          <label className="topic-new__field">
            <span className="topic-new__label">설명 (선택)</span>
            <textarea
              className="topic-new__textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="이번 학기 동아리 정기 회의 요일 정하기"
            />
          </label>

          {error && <p className="topic-new__error">{error}</p>}
        </div>

        <BottomButtonGroup>
          <BottomButton type="submit" disabled={!canSubmit}>
            안건 등록하기
          </BottomButton>
        </BottomButtonGroup>
      </form>
    </div>
  );
}

export default TopicNewPage;