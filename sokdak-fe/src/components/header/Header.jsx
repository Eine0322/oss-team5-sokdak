import arrowLeft from '../../assets/arrow-left.svg';
import './Header.css';

function Header({ title, onBack }) {
  return (
    <header className="header">
      <button
        type="button"
        className="header__back"
        onClick={onBack}
        aria-label="뒤로가기"
      >
        <img src={arrowLeft} alt="" className="header__icon" />
      </button>

      <span className="header__title">{title}</span>
    </header>
  );
}

export default Header;
