import './WinnerCard.css';

function WinnerCard({ winners, isSingleCandidate }) {
  return (
    <section className="winner-card">
      <div className="winner-card__badge">
        <span aria-hidden="true">✓</span>
        <span>최종 결정</span>
      </div>

      <div className="winner-card__content">
        {winners.map((winner) => (
          <div className="winner-card__item" key={winner.id}>
            <span className="winner-card__label">
              의견 {winner.order}
            </span>

            <p className="winner-card__text">
              {winner.text}
            </p>

            {!isSingleCandidate && (
              <span className="winner-card__votes">
                {winner.voteCount}표 · {winner.voteRate}%
              </span>
            )}
          </div>
        ))}
      </div>

      {winners.length > 1 && (
        <p className="winner-card__notice">
          공동 1위로 선정된 의견이에요.
        </p>
      )}

      {isSingleCandidate && (
        <p className="winner-card__notice">
          공개된 의견이 하나여서 투표 없이 자동 확정됐어요.
        </p>
      )}
    </section>
  );
}

export default WinnerCard;
