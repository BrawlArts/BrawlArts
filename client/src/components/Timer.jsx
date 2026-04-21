import './Timer.css';

function Timer({ remaining, total, label }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const progress = remaining / total;
  const dashOffset = circumference * (1 - progress);

  const isWarning = remaining <= 15 && remaining > 5;
  const isDanger = remaining <= 5;

  const progressClass = isDanger ? 'danger' : isWarning ? 'warning' : '';

  return (
    <div className="timer-container">
      <div className="timer-circle">
        <svg viewBox="0 0 64 64">
          <circle className="timer-bg" cx="32" cy="32" r={radius} />
          <circle
            className={`timer-progress ${progressClass}`}
            cx="32"
            cy="32"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className={`timer-number ${isDanger ? 'danger' : ''}`}>
          {remaining}
        </span>
      </div>
      {label && <span className="timer-label">{label}</span>}
    </div>
  );
}

export default Timer;
