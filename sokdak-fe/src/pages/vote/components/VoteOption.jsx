import check from '../../../assets/check.svg';
import './VoteOption.css';

function VoteOption({ id, text, selected, onSelect }) {
  return (
    <label
      className={`vote-option ${selected ? 'vote-option--selected' : ''}`}
      onClick={(event) => {
        if (event.target.tagName !== 'INPUT') {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <input
        type="radio"
        name="vote-candidate"
        value={id}
        checked={selected}
        onChange={() => {
          if (!selected) onSelect();
        }}
        className="vote-option__input"
      />

      <span className="vote-option__radio" aria-hidden="true">
        {selected && (
          <img src={check} alt="" className="vote-option__check" />
        )}
      </span>

      <span className="vote-option__text">{text}</span>
    </label>
  );
}

export default VoteOption;
