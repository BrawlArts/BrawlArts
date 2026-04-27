// PaintBrawl — Game Canvas Component
import { useRef, useEffect, useCallback } from 'react';
import { InputManager } from './InputManager';
import * as R from './GameRenderer';

export default function GameCanvas({ socket, gameState, myId }) {
  const canvasRef = useRef(null);
  const inputRef = useRef(null);
  const animRef = useRef(null);
  const stateRef = useRef(gameState);

  // Keep latest state in ref
  useEffect(() => { stateRef.current = gameState; }, [gameState]);

  // Setup input manager
  useEffect(() => {
    const im = new InputManager(canvasRef);
    im.attach();
    inputRef.current = im;
    return () => im.detach();
  }, []);

  // Send input to server at ~30fps
  useEffect(() => {
    if (!socket) return;
    const interval = setInterval(() => {
      const state = stateRef.current;
      if (!state || state.state !== 'playing') return;
      const me = state.players[myId];
      if (!me || !me.alive) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      // Calculate player screen position (accounting for camera)
      const rect = canvas.getBoundingClientRect();
      const camX = me.x - canvas.width / 2;
      const camY = me.y - canvas.height / 2;
      const screenX = rect.left + (me.x - camX);
      const screenY = rect.top + (me.y - camY);

      const input = inputRef.current.getInput(screenX, screenY);
      socket.emit('player-input', input);
    }, 1000 / 30);

    return () => clearInterval(interval);
  }, [socket, myId]);

  // Render loop
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const state = stateRef.current;
    if (!canvas || !state || !state.map) {
      animRef.current = requestAnimationFrame(render);
      return;
    }

    const ctx = canvas.getContext('2d');
    const { map, players, projectiles, splats, footprints, zone, elapsed, maxTime, winner } = state;

    // Resize canvas to fill container
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }

    const me = players[myId];
    const time = performance.now();

    // Camera follows player
    let camX = 0, camY = 0;
    if (me) {
      camX = me.x - canvas.width / 2;
      camY = me.y - canvas.height / 2;
      // Clamp camera
      camX = Math.max(0, Math.min(map.width - canvas.width, camX));
      camY = Math.max(0, Math.min(map.height - canvas.height, camY));
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(-camX, -camY);

    // Draw layers
    R.drawBackground(ctx, map);
    R.drawDecorations(ctx, map, time);
    R.drawSplats(ctx, splats || []);
    R.drawFootprints(ctx, footprints || []);
    R.drawWalls(ctx, map.walls || []);
    R.drawZone(ctx, zone, map);

    // Draw players
    const playerArr = Object.values(players);
    const alive = playerArr.filter(p => p.alive);
    const total = playerArr.length;

    for (const p of playerArr) {
      R.drawPlayer(ctx, p, p.id === myId, time);
    }

    R.drawProjectiles(ctx, projectiles || []);

    ctx.restore();

    // HUD (screen-space)
    R.drawHUD(ctx, canvas.width, canvas.height, elapsed, maxTime, alive.length, total);

    // Game over overlay
    if (state.state === 'gameover' && winner) {
      R.drawGameOver(ctx, canvas.width, canvas.height, winner);
    }

    animRef.current = requestAnimationFrame(render);
  }, [myId]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(render);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [render]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block', cursor: 'crosshair' }}
    />
  );
}
