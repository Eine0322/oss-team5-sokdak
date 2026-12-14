// 구현 목록 (아래 코드의 [번호] 주석과 대응)
// [1] 상단 뒤로가기 버튼 및 안건 제목 표시
// [2] 안건 상태 및 상세 설명 표시
// [3] 의견 제출, 공개·투표, 결과 진행 단계 표시
// [4] 내 의견 제출 상태에 따른 안내 카드 표시
// [5] 의견 작성하기 버튼 및 화면 이동
// [6] 전체 참여자의 최종 제출 현황 표시
// [7] 아직 제출하지 않은 참여자 목록 표시
// [8] 미제출자에게 보낼 메시지 및 복사 기능
// TODO: 서버 연결 시 MOCK을 안건 조회 API 응답으로 교체

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import BottomButton from '../../../components/bottom-button/BottomButton';
import './TopicDetailPage.css';

const MOCK = {
  projectName: '오픈소스소프트웨어 동아리',
  title: '정기 회의 요일',
  description: '이번 학기 동아리 정기 회의 요일 정하기',
  stage: 0, // 0 의견 제출 / 1 공개·투표 / 2 결과
  participants: [
    { nickname: '정현', submitted: true, isMe: false },
    { nickname: '현지', submitted: false, isMe: false },
    { nickname: '진희', submitted: false, isMe: true },
  ],
};

const STAGES = ['의견 제출', '공개·투표', '결과'];
const STATUS_LABEL = ['의견 수집 중', '투표 중', '결과 확인'];

function TopicDetailPage() {
  const { topicId, code } = useParams();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const topic = MOCK;
  const me = topic.participants.find((p) => p.isMe);
  const total = topic.participants.length;
  const doneCount = topic.participants.filter((p) => p.submitted).length;
  const pending = topic.participants.filter((p) => !p.submitted);

  // [8] 복사할 메시지
  // TODO: 실제 입장 링크 규칙이 정해지면 link를 바꾸기
  const link = `${window.location.origin}/join?code=${code}`;
  const message = `${topic.projectName}의 ${topic.title}에 대한 의견을 남겨주세요.\n${link}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('아래 문구를 복사해 주세요', message);
    }
  };

  return (
    <div className="topic-detail">
      {/* [1] 상단 뒤로가기 버튼 */}
      <header className="topic-detail__header">
        <button
          type="button"
          className="topic-detail__back"
          aria-label="뒤로"
          onClick={() => navigate(`/projects/${code}`)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <span className="topic-detail__header-title">안건</span>
      </header>

      <div className="topic-detail__body">
        {/* [1] 안건 제목 / [2] 안건 상태 및 상세 설명 */}
        <section className="topic-detail__summary">
          <span className="topic-detail__badge">{STATUS_LABEL[topic.stage]}</span>
          <h1 className="topic-detail__title">{topic.title}</h1>
          {topic.description && <p className="topic-detail__desc">{topic.description}</p>}
        </section>

        {/* [3] 의견 제출, 공개·투표, 결과 진행 단계 */}
        <section>
          <div className="topic-detail__bars">
            {STAGES.map((name, i) => (
              <div
                key={name}
                className={`topic-detail__bar${i <= topic.stage ? ' topic-detail__bar--on' : ''}`}
              />
            ))}
          </div>
          <div className="topic-detail__stages">
            {STAGES.map((name, i) => (
              <div key={name} className={i === topic.stage ? 'topic-detail__stage--now' : ''}>
                {i + 1} {name}
              </div>
            ))}
          </div>
        </section>

        {/* [4] 내 의견 제출 상태에 따른 안내 카드 */}
        <section className="topic-detail__card">
          <div className="topic-detail__card-label">내 다음 행동</div>
          {me.submitted ? (
            <div>
              <div className="topic-detail__card-title">최종 제출을 마쳤어요</div>
              <div className="topic-detail__card-desc">
                전원이 제출하면 의견이 한꺼번에 공개돼요.
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="topic-detail__card-title">내 의견을 작성해 주세요</div>
                <div className="topic-detail__card-desc">
                  쓰고 나면 AI가 말투를 다듬어요. 원문과 비교해 직접 확인한 뒤 최종 제출해요.
                </div>
              </div>
              {/* [5] 의견 작성하기 버튼 및 화면 이동 */}
              <BottomButton onClick={() => navigate(`/topics/${topicId}/opinion/${code}`)}>
                의견 작성하기
              </BottomButton>
            </>
          )}
        </section>

        {/* [6] 전체 참여자의 최종 제출 현황 */}
        <section className="topic-detail__card">
          <div className="topic-detail__row">
            <div className="topic-detail__card-name">최종 제출 현황</div>
            <div className="topic-detail__count">
              {doneCount} / {total}명
            </div>
          </div>
          <div className="topic-detail__progress">
            <div
              className="topic-detail__progress-fill"
              style={{ width: `${(doneCount / total) * 100}%` }}
            />
          </div>

          {/* [7] 아직 제출하지 않은 참여자 목록 */}
          {pending.length > 0 && (
            <>
              <div className="topic-detail__sub">아직 제출하지 않은 사람</div>
              <div className="topic-detail__chips">
                {pending.map((p) => (
                  <span key={p.nickname} className="topic-detail__chip">
                    {p.nickname}
                    {p.isMe ? ' (나)' : ''}
                  </span>
                ))}
              </div>
            </>
          )}
          <p className="topic-detail__note">
            전원이 최종 제출하면 의견이 한꺼번에 공개돼요. 누가 어떤 의견을 냈는지는 공개되지
            않아요.
          </p>
        </section>

        {/* [8] 미제출자에게 보낼 메시지 및 복사 기능 */}
        {pending.length > 0 && (
          <button type="button" className="topic-detail__copy" onClick={handleCopy}>
            <span className="topic-detail__copy-head">
              <span>미제출자에게 보낼 메세지</span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="9" y="9" width="11" height="11" rx="2" />
                <path d="M5 15V6a2 2 0 012-2h9" />
              </svg>
            </span>
            <span className="topic-detail__copy-text">{copied ? '복사됐어요!' : message}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default TopicDetailPage;
