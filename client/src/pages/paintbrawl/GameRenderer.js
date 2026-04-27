// PaintBrawl — Canvas Renderer
// Pure rendering functions for the game canvas (doodly aesthetic)

const TWO_PI = Math.PI * 2;

// Draw the arena background with paper texture
export function drawBackground(ctx, map) {
  // Paper background
  ctx.fillStyle = '#f5f1e6';
  ctx.fillRect(0, 0, map.width, map.height);

  // Subtle grid lines (notebook feel)
  ctx.strokeStyle = 'rgba(180,170,155,0.15)';
  ctx.lineWidth = 1;
  for (let y = 0; y < map.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(map.width, y);
    ctx.stroke();
  }

  // Arena border (thick doodle)
  ctx.strokeStyle = '#2d2d2d';
  ctx.lineWidth = 5;
  ctx.setLineDash([]);
  _doodleRect(ctx, 2, 2, map.width - 4, map.height - 4, 12);
}

// Draw walls as rounded doodle rectangles
export function drawWalls(ctx, walls) {
  for (const w of walls) {
    ctx.fillStyle = '#e8e2d0';
    ctx.strokeStyle = '#2d2d2d';
    ctx.lineWidth = 3;

    // Rounded rect with slight wobble
    _doodleRect(ctx, w.x, w.y, w.w, w.h, 6, true);

    // Cross-hatch decoration
    ctx.strokeStyle = 'rgba(45,45,45,0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i < w.w + w.h; i += 8) {
      ctx.beginPath();
      ctx.moveTo(w.x + Math.min(i, w.w), w.y + Math.max(0, i - w.w));
      ctx.lineTo(w.x + Math.max(0, i - w.h), w.y + Math.min(i, w.h));
      ctx.stroke();
    }
  }
}

// Draw paint splats on ground
export function drawSplats(ctx, splats) {
  for (const s of splats) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    // Organic blob shape
    const points = 8;
    for (let i = 0; i <= points; i++) {
      const angle = (TWO_PI * i) / points;
      const wobble = s.radius * (0.7 + Math.sin(angle * 3 + s.x) * 0.3);
      const px = s.x + Math.cos(angle) * wobble;
      const py = s.y + Math.sin(angle) * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// Draw footprints
export function drawFootprints(ctx, footprints) {
  const now = Date.now();
  for (const f of footprints) {
    const age = (now - f.timestamp) / 5000; // 0 to 1 over 5s
    const alpha = Math.max(0, 0.4 * (1 - age));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, 4, 5, 0, 0, TWO_PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Draw shrinking zone overlay
export function drawZone(ctx, zone, map) {
  if (!zone) return;

  // Draw the danger zone (outside the circle)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, map.width, map.height);
  ctx.arc(zone.centerX, zone.centerY, zone.currentRadius, 0, TWO_PI, true);
  ctx.closePath();

  ctx.fillStyle = zone.shrinking
    ? 'rgba(255, 70, 70, 0.15)'
    : 'rgba(255, 70, 70, 0.05)';
  ctx.fill();
  ctx.restore();

  // Zone border
  ctx.beginPath();
  ctx.arc(zone.centerX, zone.centerY, zone.currentRadius, 0, TWO_PI);
  ctx.strokeStyle = zone.shrinking ? 'rgba(255,70,70,0.6)' : 'rgba(255,70,70,0.2)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
}

// Draw a player blob with eyes
export function drawPlayer(ctx, player, isMe, time) {
  if (!player.alive) return;

  const { x, y, color, radius, vx, vy, recoilVx, recoilVy, name, hp, maxHp } = player;

  // Squash and stretch based on velocity
  const speed = Math.sqrt(vx * vx + vy * vy);
  const recoilMag = Math.sqrt((recoilVx || 0) ** 2 + (recoilVy || 0) ** 2);
  const moveAngle = Math.atan2(vy, vx);

  let scaleX = 1, scaleY = 1;
  if (recoilMag > 1) {
    // Exaggerated deformation on recoil
    scaleX = 1 + recoilMag * 0.03;
    scaleY = 1 - recoilMag * 0.02;
  } else if (speed > 1) {
    scaleX = 1 + speed * 0.02;
    scaleY = 1 - speed * 0.015;
  }

  // Idle wobble
  const wobble = Math.sin(time * 0.003 + x * 0.01) * 0.03;
  scaleX += wobble;
  scaleY -= wobble;

  ctx.save();
  ctx.translate(x, y);

  if (speed > 1 || recoilMag > 1) {
    ctx.rotate(moveAngle * 0.1);
  }

  ctx.scale(scaleX, scaleY);

  // Body (blob)
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TWO_PI);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#2d2d2d';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Eyes
  const eyeOffX = radius * 0.3;
  const eyeOffY = -radius * 0.15;
  const eyeR = radius * 0.18;
  const pupilR = radius * 0.09;

  // Left eye
  ctx.beginPath();
  ctx.arc(-eyeOffX, eyeOffY, eyeR, 0, TWO_PI);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = '#2d2d2d';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left pupil
  ctx.beginPath();
  ctx.arc(-eyeOffX + 1, eyeOffY + 1, pupilR, 0, TWO_PI);
  ctx.fillStyle = '#2d2d2d';
  ctx.fill();

  // Right eye
  ctx.beginPath();
  ctx.arc(eyeOffX, eyeOffY, eyeR, 0, TWO_PI);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = '#2d2d2d';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Right pupil
  ctx.beginPath();
  ctx.arc(eyeOffX + 1, eyeOffY + 1, pupilR, 0, TWO_PI);
  ctx.fillStyle = '#2d2d2d';
  ctx.fill();

  // Mouth (small smile)
  ctx.beginPath();
  ctx.arc(0, radius * 0.2, radius * 0.2, 0.1, Math.PI - 0.1);
  ctx.strokeStyle = '#2d2d2d';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();

  // Name tag above
  ctx.font = "bold 13px 'Patrick Hand', cursive";
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2d2d2d';
  ctx.fillText(name, x, y - radius - 18);

  // HP bar
  const barW = radius * 2.2;
  const barH = 5;
  const barX = x - barW / 2;
  const barY = y - radius - 12;
  const hpRatio = Math.max(0, hp / maxHp);

  ctx.fillStyle = 'rgba(45,45,45,0.2)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = hpRatio > 0.5 ? '#51cf66' : hpRatio > 0.25 ? '#ffd93d' : '#ff6b6b';
  ctx.fillRect(barX, barY, barW * hpRatio, barH);
  ctx.strokeStyle = '#2d2d2d';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barY, barW, barH);

  // "ME" indicator
  if (isMe) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - radius - 26);
    ctx.lineTo(x - 5, y - radius - 33);
    ctx.lineTo(x + 5, y - radius - 33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// Draw projectiles
export function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, TWO_PI);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.strokeStyle = '#2d2d2d';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Trail effect
    const trailX = p.x - p.vx * 2;
    const trailY = p.y - p.vy * 2;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(trailX, trailY, p.radius * 0.7, 0, TWO_PI);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// Draw doodle decorations (tiny stars, dots scattered on map)
export function drawDecorations(ctx, map, time) {
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#2d2d2d';
  ctx.font = "14px 'Patrick Hand', cursive";

  const decos = ['✦', '•', '○', '~', '✿'];
  // Deterministic positions based on map size
  for (let i = 0; i < 20; i++) {
    const dx = ((i * 137 + 53) % map.width);
    const dy = ((i * 251 + 97) % map.height);
    const d = decos[i % decos.length];
    const bob = Math.sin(time * 0.001 + i) * 3;
    ctx.fillText(d, dx, dy + bob);
  }
  ctx.globalAlpha = 1;
}

// Draw HUD (timer, player count)
export function drawHUD(ctx, canvasW, canvasH, elapsed, maxTime, alivePlayers, totalPlayers) {
  const remaining = Math.max(0, maxTime - elapsed);
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  // Timer box
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform for HUD

  ctx.font = "bold 22px 'Patrick Hand', cursive";
  ctx.textAlign = 'center';
  ctx.fillStyle = remaining < 30 ? '#ff6b6b' : '#2d2d2d';
  ctx.fillText(`⏱ ${mins}:${secs.toString().padStart(2, '0')}`, canvasW / 2, 32);

  // Alive count
  ctx.font = "18px 'Patrick Hand', cursive";
  ctx.textAlign = 'right';
  ctx.fillStyle = '#2d2d2d';
  ctx.fillText(`👤 ${alivePlayers}/${totalPlayers} alive`, canvasW - 16, 32);

  ctx.restore();
}

// Draw game over screen overlay
export function drawGameOver(ctx, canvasW, canvasH, winner) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  ctx.fillStyle = 'rgba(245,241,230,0.85)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#2d2d2d';
  ctx.font = "bold 48px 'Caveat', cursive";
  ctx.fillText('🎉 Game Over! 🎉', canvasW / 2, canvasH / 2 - 40);

  if (winner) {
    ctx.font = "bold 32px 'Patrick Hand', cursive";
    ctx.fillStyle = winner.color;
    ctx.fillText(`${winner.name} wins!`, canvasW / 2, canvasH / 2 + 20);
    ctx.font = "20px 'Patrick Hand', cursive";
    ctx.fillStyle = '#7a7a7a';
    const reason = winner.reason === 'last_standing' ? 'Last one standing!' : 'Most HP remaining!';
    ctx.fillText(reason, canvasW / 2, canvasH / 2 + 55);
  }

  ctx.restore();
}

// Helper: draw a doodly rectangle with slight wobble
function _doodleRect(ctx, x, y, w, h, r, fill = false) {
  ctx.beginPath();
  const wobble = () => (Math.random() - 0.5) * 1.5;
  ctx.moveTo(x + r + wobble(), y + wobble());
  ctx.lineTo(x + w - r + wobble(), y + wobble());
  ctx.quadraticCurveTo(x + w + wobble(), y + wobble(), x + w + wobble(), y + r + wobble());
  ctx.lineTo(x + w + wobble(), y + h - r + wobble());
  ctx.quadraticCurveTo(x + w + wobble(), y + h + wobble(), x + w - r + wobble(), y + h + wobble());
  ctx.lineTo(x + r + wobble(), y + h + wobble());
  ctx.quadraticCurveTo(x + wobble(), y + h + wobble(), x + wobble(), y + h - r + wobble());
  ctx.lineTo(x + wobble(), y + r + wobble());
  ctx.quadraticCurveTo(x + wobble(), y + wobble(), x + r + wobble(), y + wobble());
  ctx.closePath();
  if (fill) ctx.fill();
  ctx.stroke();
}
