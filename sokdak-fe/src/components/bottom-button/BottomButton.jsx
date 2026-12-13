import './BottomButton.css';

function BottomButton({
  variant = 'primary', // 'primary' | 'secondary' | 'outline'
  type = 'button',
  disabled = false,
  onClick,
  className = '',
  children,
}) {
  return (
    <button
      type={type}
      className={`bottom-button bottom-button--${variant} ${className}`.trim()}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export default BottomButton;