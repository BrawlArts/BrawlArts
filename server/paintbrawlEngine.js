// PaintBrawl — Server-Authoritative Game Engine
const { getMapForPlayerCount, getSpawnPoint, getPlayerColor } = require('./paintbrawlMaps');

const TICK_RATE = 60, TICK_MS = 1000 / TICK_RATE, GAME_DURATION = 300;
const MAX_SPLATS = 500, MAX_FOOTPRINTS = 200;
const PLAYER_SPEED = 4, PLAYER_RADIUS = 18;
const PROJ_SPEED = 9, PROJ_RADIUS = 6, PROJ_LIFETIME = 3000, SHOOT_CD = 300;
const RECOIL_FORCE = 7, RECOIL_DECAY = 0.88, WALL_BOUNCE = 0.5;
const PROJ_DMG = 15, ZONE_DMG = 0.3, ZONE_DELAY = 30, ZONE_SHRINK = 0.12;

class PaintBrawlGame {
  constructor(code) {
    this.roomCode = code;
    this.players = new Map();
    this.projectiles = [];
    this.splats = [];
    this.footprints = [];
    this.map = null;
    this.zone = null;
    this.state = 'lobby';
    this.startTime = null;
    this.elapsed = 0;
    this.tickInterval = null;
    this.nextProjId = 0;
    this.winner = null;
  }

  addPlayer(sid, name) {
    if (this.players.size >= 8) return { error: 'Room full!' };
    if (this.state !== 'lobby') return { error: 'Game in progress!' };
    const idx = this.players.size;
    this.players.set(sid, {
      id: sid, name, color: getPlayerColor(idx),
      x: 0, y: 0, vx: 0, vy: 0, recoilVx: 0, recoilVy: 0,
      hp: 100, maxHp: 100, alive: true, radius: PLAYER_RADIUS,
      lastShot: 0, input: { up:false, down:false, left:false, right:false, shooting:false, mouseAngle:0 },
      spawnIdx: idx, kills: 0,
    });
    return { success: true, color: getPlayerColor(idx) };
  }

  removePlayer(sid) {
    this.players.delete(sid);
    if (this.state === 'playing') this._checkWin();
  }

  getPlayerList() {
    return Array.from(this.players.values()).map(p => ({ id:p.id, name:p.name, color:p.color, alive:p.alive }));
  }

  startGame() {
    if (this.players.size < 2) return { error: 'Need 2+ players!' };
    this.map = getMapForPlayerCount(this.players.size);
    let i = 0;
    for (const p of this.players.values()) {
      const sp = getSpawnPoint(this.map, i++);
      Object.assign(p, { x:sp.x, y:sp.y, hp:100, alive:true, vx:0, vy:0, recoilVx:0, recoilVy:0, kills:0 });
    }
    const maxR = Math.max(this.map.width, this.map.height) * 0.7;
    this.zone = { centerX:this.map.width/2, centerY:this.map.height/2, maxRadius:maxR, currentRadius:maxR, shrinking:false };
    this.projectiles = []; this.splats = []; this.footprints = [];
    this.state = 'playing'; this.startTime = Date.now(); this.elapsed = 0; this.winner = null;
    this.tickInterval = setInterval(() => this.tick(), TICK_MS);
    return { success:true, map:this.map, zone:this.zone };
  }

  setInput(sid, input) {
    const p = this.players.get(sid);
    if (p && p.alive) p.input = input;
  }

  tick() {
    if (this.state !== 'playing') return;
    const now = Date.now();
    this.elapsed = (now - this.startTime) / 1000;
    if (this.elapsed >= GAME_DURATION) { this._endGame(); return; }
    this._updateZone();
    for (const p of this.players.values()) { if (p.alive) this._updatePlayer(p, now); }
    this._updateProjectiles(now);
    this._applyZoneDmg();
    this._checkWin();
  }

  _updateZone() {
    if (this.elapsed >= ZONE_DELAY) {
      this.zone.shrinking = true;
      if (this.zone.currentRadius > 60) {
        this.zone.currentRadius -= ZONE_SHRINK;
        if (this.zone.currentRadius < 60) this.zone.currentRadius = 60;
      }
    }
  }

  _updatePlayer(p, now) {
    const inp = p.input;
    let mx=0, my=0;
    if (inp.up) my--; if (inp.down) my++; if (inp.left) mx--; if (inp.right) mx++;
    if (mx && my) { const l=Math.SQRT2; mx/=l; my/=l; }
    p.vx = mx*PLAYER_SPEED + p.recoilVx;
    p.vy = my*PLAYER_SPEED + p.recoilVy;
    p.recoilVx *= RECOIL_DECAY; p.recoilVy *= RECOIL_DECAY;
    if (Math.abs(p.recoilVx)<0.1) p.recoilVx=0;
    if (Math.abs(p.recoilVy)<0.1) p.recoilVy=0;

    let nx = p.x+p.vx, ny = p.y+p.vy;
    for (const w of this.map.walls) {
      const c = this._crCol(nx, ny, p.radius, w);
      if (c) { if (c.ax==='x') { nx=c.rx; p.recoilVx=-p.recoilVx*WALL_BOUNCE; } else { ny=c.ry; p.recoilVy=-p.recoilVy*WALL_BOUNCE; } }
    }
    if (nx<=p.radius||nx>=this.map.width-p.radius) p.recoilVx=-p.recoilVx*WALL_BOUNCE;
    if (ny<=p.radius||ny>=this.map.height-p.radius) p.recoilVy=-p.recoilVy*WALL_BOUNCE;
    p.x = Math.max(p.radius, Math.min(this.map.width-p.radius, nx));
    p.y = Math.max(p.radius, Math.min(this.map.height-p.radius, ny));

    // Footprints
    if ((Math.abs(p.vx)>0.5||Math.abs(p.vy)>0.5) && this.footprints.length<MAX_FOOTPRINTS) {
      for (const s of this.splats) {
        if (Math.hypot(p.x-s.x, p.y-s.y) < p.radius+s.radius && Math.random()<0.08) {
          this.footprints.push({ x:p.x+(Math.random()-0.5)*6, y:p.y+(Math.random()-0.5)*6, color:s.color, timestamp:now });
          break;
        }
      }
    }

    if (inp.shooting && now-p.lastShot>=SHOOT_CD) { this._shoot(p, inp.mouseAngle, now); p.lastShot=now; }
  }

  _shoot(p, angle, now) {
    const cos=Math.cos(angle), sin=Math.sin(angle);
    this.projectiles.push({
      id:this.nextProjId++, ownerId:p.id,
      x:p.x+cos*(p.radius+PROJ_RADIUS+2), y:p.y+sin*(p.radius+PROJ_RADIUS+2),
      vx:cos*PROJ_SPEED, vy:sin*PROJ_SPEED, radius:PROJ_RADIUS, color:p.color, spawn:now, alive:true,
    });
    p.recoilVx -= cos*RECOIL_FORCE;
    p.recoilVy -= sin*RECOIL_FORCE;
  }

  _updateProjectiles(now) {
    for (const pr of this.projectiles) {
      if (!pr.alive) continue;
      if (now-pr.spawn>PROJ_LIFETIME) { pr.alive=false; continue; }
      pr.x+=pr.vx; pr.y+=pr.vy;
      for (const w of this.map.walls) {
        if (this._crOvlp(pr.x,pr.y,pr.radius,w)) { pr.alive=false; this._addSplat(pr.x,pr.y,pr.color); break; }
      }
      if (!pr.alive) continue;
      if (pr.x<0||pr.x>this.map.width||pr.y<0||pr.y>this.map.height) {
        pr.alive=false; this._addSplat(Math.max(0,Math.min(this.map.width,pr.x)),Math.max(0,Math.min(this.map.height,pr.y)),pr.color); continue;
      }
      for (const pl of this.players.values()) {
        if (!pl.alive||pl.id===pr.ownerId) continue;
        const dx=pr.x-pl.x, dy=pr.y-pl.y;
        if (Math.hypot(dx,dy)<pr.radius+pl.radius) {
          pr.alive=false; pl.hp-=PROJ_DMG; this._addSplat(pr.x,pr.y,pr.color);
          const a=Math.atan2(dy,dx); pl.recoilVx+=Math.cos(a)*3; pl.recoilVy+=Math.sin(a)*3;
          if (pl.hp<=0) { pl.hp=0; pl.alive=false; const sh=this.players.get(pr.ownerId); if(sh) sh.kills++; this._deathSplat(pl.x,pl.y,pl.color); }
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter(p=>p.alive);
  }

  _addSplat(x,y,color) {
    if (this.splats.length>=MAX_SPLATS) this.splats.shift();
    this.splats.push({ x,y, radius:8+Math.random()*14, color, timestamp:Date.now() });
  }

  _deathSplat(x,y,color) {
    for (let i=0;i<6;i++) { const a=Math.PI*2*i/6+Math.random()*0.5, d=15+Math.random()*25; this._addSplat(x+Math.cos(a)*d, y+Math.sin(a)*d, color); }
    if (this.splats.length<MAX_SPLATS) this.splats.push({ x,y, radius:25+Math.random()*10, color, timestamp:Date.now() });
  }

  _applyZoneDmg() {
    if (!this.zone.shrinking) return;
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      if (Math.hypot(p.x-this.zone.centerX, p.y-this.zone.centerY)>this.zone.currentRadius) {
        p.hp-=ZONE_DMG;
        if (p.hp<=0) { p.hp=0; p.alive=false; this._deathSplat(p.x,p.y,p.color); }
      }
    }
  }

  _checkWin() {
    const alive = Array.from(this.players.values()).filter(p=>p.alive);
    if (alive.length<=1 && this.players.size>=2) {
      if (alive.length===1) this.winner = { id:alive[0].id, name:alive[0].name, color:alive[0].color, reason:'last_standing' };
      this._endGame();
    }
  }

  _endGame() {
    this.state = 'gameover';
    if (this.tickInterval) { clearInterval(this.tickInterval); this.tickInterval=null; }
    if (!this.winner) {
      const sorted = Array.from(this.players.values()).filter(p=>p.alive).sort((a,b)=>b.hp-a.hp);
      if (sorted.length>0) this.winner = { id:sorted[0].id, name:sorted[0].name, color:sorted[0].color, reason:'highest_hp' };
    }
  }

  getState() {
    const now = Date.now();
    this.footprints = this.footprints.filter(f=>now-f.timestamp<5000);
    const players = {};
    for (const [id,p] of this.players) {
      players[id] = { id:p.id, name:p.name, color:p.color, x:~~(p.x*10)/10, y:~~(p.y*10)/10,
        vx:~~(p.vx*10)/10, vy:~~(p.vy*10)/10, recoilVx:~~(p.recoilVx*10)/10, recoilVy:~~(p.recoilVy*10)/10,
        hp:Math.round(p.hp), maxHp:p.maxHp, alive:p.alive, radius:p.radius, kills:p.kills };
    }
    return {
      players,
      projectiles: this.projectiles.map(p=>({ id:p.id, x:~~(p.x*10)/10, y:~~(p.y*10)/10, vx:p.vx, vy:p.vy, radius:p.radius, color:p.color })),
      splats: this.splats, footprints: this.footprints,
      zone: { centerX:this.zone.centerX, centerY:this.zone.centerY, currentRadius:Math.round(this.zone.currentRadius), shrinking:this.zone.shrinking },
      map: { width:this.map.width, height:this.map.height, walls:this.map.walls },
      elapsed: Math.round(this.elapsed), maxTime: GAME_DURATION, state: this.state, winner: this.winner,
    };
  }

  destroy() { if (this.tickInterval) { clearInterval(this.tickInterval); this.tickInterval=null; } }

  _crOvlp(cx,cy,cr,r) { const nx=Math.max(r.x,Math.min(cx,r.x+r.w)), ny=Math.max(r.y,Math.min(cy,r.y+r.h)); return (cx-nx)**2+(cy-ny)**2<cr*cr; }

  _crCol(cx,cy,cr,r) {
    const nx=Math.max(r.x,Math.min(cx,r.x+r.w)), ny=Math.max(r.y,Math.min(cy,r.y+r.h));
    const dx=cx-nx, dy=cy-ny;
    if (dx*dx+dy*dy>=cr*cr) return null;
    const ox=cr-Math.abs(dx), oy=cr-Math.abs(dy);
    return ox<oy ? { ax:'x', rx:cx+(dx>=0?ox:-ox), ry:cy } : { ax:'y', rx:cx, ry:cy+(dy>=0?oy:-oy) };
  }
}

module.exports = { PaintBrawlGame };
