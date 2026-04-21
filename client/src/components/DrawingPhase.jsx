import { useRef, useState, useEffect, useCallback } from 'react';
import Canvas from './Canvas';
import Timer from './Timer';
import './DrawingPhase.css';

const COLORS = [
  { name: 'Black', hex: '#2d2d2d' },
  { name: 'Red', hex: '#e74c3c' },
  { name: 'Blue', hex: '#3498db' },
  { name: 'Green', hex: '#27ae60' },
  { name: 'Orange', hex: '#f39c12' },
  { name: 'Purple', hex: '#9b59b6' },
];

function DrawingPhase({ roleData, timer, onSubmit, hasSubmitted, submittedCount, totalPlayers }) {
  const canvasRef = useRef(null);
  const [activeColor, setActiveColor] = useState(COLORS[0].hex);
  const [brushSize, setBrushSize] = useState(6);
  const hasAutoSubmitted = useRef(false);
  const timerStarted = useRef(false);

  // Track when the timer actually starts (receives a value > 0 from server)
  useEffect(() => {
    if (timer > 0) {
      timerStarted.current = true;
    }
  }, [timer]);

  // Auto-submit when timer reaches 0 — but ONLY after it has actually started
  useEffect(() => {
    if (timerStarted.current && timer <= 0 && !hasSubmitted && !hasAutoSubmitted.current && canvasRef.current) {
      hasAutoSubmitted.current = true;
      const imageData = canvasRef.current.toDataURL();
      onSubmit(imageData);
    }
  }, [timer, hasSubmitted, onSubmit]);

  const handleSubmit = () => {
    if (hasSubmitted || !canvasRef.current) return;
    const imageData = canvasRef.current.toDataURL();
    onSubmit(imageData);
  };

  const handleClear = () => {
    if (hasSubmitted) return;
    canvasRef.current?.clear();
  };

  const isLiar = roleData?.isLiar;

  return (
    <div className="drawing-phase">
      {/* Header */}
      <div className="drawing-header">
        <div className={`drawing-word-display ${isLiar ? 'liar' : ''}`}>
          {isLiar ? (
            <>🎭 Hint: {roleData?.hint}</>
          ) : (
            <>✏️ Draw: {roleData?.word}</>
          )}
        </div>
        <Timer remaining={timer} total={60} label="time left" />
      </div>

      <div className="drawing-progress">
        {submittedCount}/{totalPlayers} artists done
      </div>

      {/* Body: Palette + Canvas */}
      <div className="drawing-body">
        {/* Color Palette */}
        <div className="color-palette">
          <h4>🎨 Colors</h4>
          <div className="color-swatches">
            {COLORS.map(c => (
              <div
                key={c.hex}
                className={`color-swatch ${activeColor === c.hex ? 'active' : ''}`}
                style={{ background: c.hex }}
                onClick={() => setActiveColor(c.hex)}
                title={c.name}
              />
            ))}
          </div>

          <div className="brush-size-control">
            <span style={{ fontSize: '0.8rem' }}>✏️</span>
            <input
              type="range"
              min="3"
              max="16"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
            />
            <div className="brush-preview">
              <div className="brush-dot" style={{ width: brushSize, height: brushSize }} />
            </div>
          </div>

          <div className="palette-tools">
            <button className="tool-btn" onClick={handleClear} disabled={hasSubmitted}>
              🗑️ Clear
            </button>
            <button
              className="tool-btn"
              onClick={() => setActiveColor('#ffffff')}
              disabled={hasSubmitted}
            >
              ◻️ Eraser
            </button>
          </div>
        </div>

        {/* Canvas */}
        <div className="canvas-area">
          {hasSubmitted ? (
            <div className="drawing-submitted-overlay doodle-box">
              <span className="check-mark">✅</span>
              <p className="text-lg">Drawing submitted!</p>
              <p className="text-muted">Waiting for others...</p>
            </div>
          ) : (
            <Canvas
              ref={canvasRef}
              color={activeColor}
              brushSize={brushSize}
              disabled={hasSubmitted}
            />
          )}
        </div>
      </div>

      {/* Submit button */}
      {!hasSubmitted && (
        <button
          id="submit-drawing-btn"
          className="doodle-btn primary"
          onClick={handleSubmit}
        >
          ✅ Done! Submit Drawing
        </button>
      )}
    </div>
  );
}

export default DrawingPhase;
