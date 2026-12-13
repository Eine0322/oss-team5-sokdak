import './BottomButtonGroup.css';

function BottomButtonGroup({ direction = 'column', children }) {
  return (
    <div className={`bottom-button-group bottom-button-group--${direction}`}>
      {children}
    </div>
  );
}

export default BottomButtonGroup;