import './ResultBar.css';

function ResultBar({ candidate, isWinner }) {
  return (
    <div className={`result-bar ${isWinner ? 'result-bar--winner' : ''}`}>
      <div className="result-bar__header">
        <span className="result-bar__title">
          의견 {candidate.order}
        </span>

        <span className="result-bar__rate">
          {candidate.voteCount}표 · {candidate.voteRate}%
        </span>
      </div>

      <p className="result-bar__text">
        {candidate.text}
      </p>

      <div
        className="result-bar__track"
        role="progressbar"
        aria-label={`의견 ${candidate.order} 득표율`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={candidate.voteRate}
      >
        <div
          className="result-bar__fill"
          style={{ width: `${candidate.voteRate}%` }}
        />
      </div>
    </div>
  );
}

export default ResultBar;
