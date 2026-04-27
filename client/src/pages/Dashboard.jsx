import { useNavigate } from 'react-router';
import { useState, useEffect } from 'react';
import './Dashboard.css';

const DOODLE_DECORATIONS = [
  { emoji: '⭐', top: '8%', left: '5%', size: 22, delay: 0 },
  { emoji: '✿', top: '15%', right: '8%', size: 20, delay: 0.8 },
  { emoji: '♪', bottom: '20%', left: '6%', size: 18, delay: 1.5 },
  { emoji: '◦', top: '40%', right: '4%', size: 14, delay: 2.2 },
  { emoji: '~', bottom: '30%', right: '10%', size: 24, delay: 0.5 },
  { emoji: '•', top: '60%', left: '3%', size: 12, delay: 3 },
  { emoji: '☆', bottom: '12%', left: '12%', size: 16, delay: 1.8 },
  { emoji: '♡', top: '75%', right: '6%', size: 18, delay: 2.5 },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="dashboard-page">
      {/* Floating doodle decorations */}
      {DOODLE_DECORATIONS.map((d, i) => (
        <div
          key={i}
          className="dash-deco"
          style={{
            top: d.top, left: d.left, right: d.right, bottom: d.bottom,
            fontSize: d.size,
            animationDelay: `${d.delay}s`,
          }}
        >
          {d.emoji}
        </div>
      ))}

      {/* Notebook lines background effect */}
      <div className="notebook-lines" />

      <div className={`dashboard-container doodle-box ${loaded ? 'pop-in' : ''}`}>
        {/* Title */}
        <div className="dash-header">
          <h1 className="dash-title wiggle">
            <span className="title-brawl">Brawl</span>
            <span className="title-arts">Arts</span>
            <span className="title-emoji"> 🎨</span>
          </h1>
          <p className="dash-subtitle">Pick your chaos</p>
          <div className="dash-divider">
            <span>~ ~ ~ ~ ~ ~ ~ ~ ~</span>
          </div>
        </div>

        {/* Game Cards */}
        <div className="game-cards">
          {/* InkSus Card */}
          <div
            className="game-card inksus-card"
            onClick={() => navigate('/inksus')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate('/inksus')}
          >
            <div className="card-icon-wrap">
              <span className="card-icon">🎭</span>
            </div>
            <h2 className="card-title">InkSus</h2>
            <p className="card-desc">Draw. Deceive. Detect.</p>
            <div className="card-players">
              <span>👥 3-10 players</span>
            </div>
            <button
              className="doodle-btn card-btn inksus-btn"
              onClick={(e) => { e.stopPropagation(); navigate('/inksus'); }}
            >
              🎭 Play InkSus
            </button>
            <div className="card-doodle card-doodle-1">✏️</div>
            <div className="card-doodle card-doodle-2">🖌️</div>
          </div>

          {/* PaintBrawl Card */}
          <div
            className="game-card paintbrawl-card"
            onClick={() => navigate('/paintbrawl')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate('/paintbrawl')}
          >
            <div className="card-icon-wrap">
              <span className="card-icon">💥</span>
            </div>
            <h2 className="card-title">PaintBrawl</h2>
            <p className="card-desc">Shoot. Squish. Survive.</p>
            <div className="card-players">
              <span>👥 2-8 players</span>
            </div>
            <button
              className="doodle-btn card-btn paintbrawl-btn"
              onClick={(e) => { e.stopPropagation(); navigate('/paintbrawl'); }}
            >
              🎨 Play PaintBrawl
            </button>
            <div className="card-doodle card-doodle-1">💦</div>
            <div className="card-doodle card-doodle-2">🫧</div>
          </div>
        </div>

        {/* Footer */}
        <div className="dash-footer">
          <p>more games coming soon... 🚧</p>
        </div>
      </div>

      {/* Pastel bubbles */}
      <div className="deco-bubble" style={{ top: '10%', left: '3%', width: 20, height: 20, background: 'var(--pastel-pink)', animationDelay: '0s' }} />
      <div className="deco-bubble" style={{ top: '25%', right: '5%', width: 14, height: 14, background: 'var(--pastel-blue)', animationDelay: '1.2s' }} />
      <div className="deco-bubble" style={{ bottom: '20%', left: '7%', width: 24, height: 24, background: 'var(--pastel-green)', animationDelay: '2.5s' }} />
      <div className="deco-bubble" style={{ bottom: '10%', right: '6%', width: 16, height: 16, background: 'var(--pastel-purple)', animationDelay: '0.8s' }} />
      <div className="deco-bubble" style={{ top: '50%', left: '2%', width: 12, height: 12, background: 'var(--pastel-yellow)', animationDelay: '3s' }} />
      <div className="deco-bubble" style={{ top: '65%', right: '3%', width: 18, height: 18, background: 'var(--pastel-orange)', animationDelay: '1.8s' }} />
    </div>
  );
}
