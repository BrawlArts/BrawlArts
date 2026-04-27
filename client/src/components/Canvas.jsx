import { useRef, useEffect, useCallback, useState, forwardRef, useImperativeHandle } from 'react';
import './Canvas.css';

const Canvas = forwardRef(function Canvas({ color, brushSize, disabled }, ref) {
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef(null);

  // Canvas sizing
  const CANVAS_W = 500;
  const CANVAS_H = 400;

  useImperativeHandle(ref, () => ({
    toDataURL: () => canvasRef.current?.toDataURL('image/jpeg', 0.5),
    clear: () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }, []);

  const getPos = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;

    let clientX, clientY;
    if (e.touches) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }, []);

  const addJitter = (x, y) => {
    // Very subtle jitter for hand-drawn feel
    const jitter = 0.8;
    return {
      x: x + (Math.random() - 0.5) * jitter,
      y: y + (Math.random() - 0.5) * jitter,
    };
  };

  const startDrawing = useCallback((e) => {
    if (disabled) return;
    e.preventDefault();
    isDrawingRef.current = true;
    const pos = getPos(e);
    lastPointRef.current = pos;

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }, [color, brushSize, disabled, getPos]);

  const draw = useCallback((e) => {
    if (!isDrawingRef.current || disabled) return;
    e.preventDefault();

    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const currentPos = getPos(e);
    const lastPos = lastPointRef.current;
    if (!lastPos) return;

    const jitteredPos = addJitter(currentPos.x, currentPos.y);

    ctx.beginPath();
    ctx.moveTo(lastPos.x, lastPos.y);
    
    // Quadratic curve for smoothing
    const midX = (lastPos.x + jitteredPos.x) / 2;
    const midY = (lastPos.y + jitteredPos.y) / 2;
    ctx.quadraticCurveTo(lastPos.x, lastPos.y, midX, midY);

    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    lastPointRef.current = jitteredPos;
  }, [color, brushSize, disabled, getPos]);

  const stopDrawing = useCallback((e) => {
    if (e) e.preventDefault();
    isDrawingRef.current = false;
    lastPointRef.current = null;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Pointer events for unified mouse/touch
    canvas.addEventListener('pointerdown', startDrawing);
    canvas.addEventListener('pointermove', draw);
    canvas.addEventListener('pointerup', stopDrawing);
    canvas.addEventListener('pointerleave', stopDrawing);

    return () => {
      canvas.removeEventListener('pointerdown', startDrawing);
      canvas.removeEventListener('pointermove', draw);
      canvas.removeEventListener('pointerup', stopDrawing);
      canvas.removeEventListener('pointerleave', stopDrawing);
    };
  }, [startDrawing, draw, stopDrawing]);

  return (
    <div className="canvas-wrapper">
      <div className="canvas-tape top-left" />
      <div className="canvas-tape top-right" />
      <div className="canvas-tape bottom-right" />
      <canvas
        ref={canvasRef}
        className={`drawing-canvas ${disabled ? 'submitted' : ''}`}
        width={CANVAS_W}
        height={CANVAS_H}
        style={{ width: '100%', maxWidth: `${CANVAS_W}px`, height: 'auto' }}
      />
    </div>
  );
});

export default Canvas;
