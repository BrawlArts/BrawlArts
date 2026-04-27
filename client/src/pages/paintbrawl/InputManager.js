// PaintBrawl — Input Manager
// Tracks keyboard + mouse state, sends to server each frame

export class InputManager {
  constructor(canvasRef) {
    this.keys = { up: false, down: false, left: false, right: false };
    this.mouse = { x: 0, y: 0, down: false };
    this.canvasRef = canvasRef;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onContextMenu = this._onContextMenu.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('contextmenu', this._onContextMenu);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('contextmenu', this._onContextMenu);
  }

  _setKey(code, val) {
    switch (code) {
      case 'KeyW': case 'ArrowUp': this.keys.up = val; break;
      case 'KeyS': case 'ArrowDown': this.keys.down = val; break;
      case 'KeyA': case 'ArrowLeft': this.keys.left = val; break;
      case 'KeyD': case 'ArrowRight': this.keys.right = val; break;
    }
  }

  _onKeyDown(e) {
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) {
      e.preventDefault();
      this._setKey(e.code, true);
    }
  }

  _onKeyUp(e) { this._setKey(e.code, false); }

  _onMouseMove(e) {
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
  }

  _onMouseDown(e) {
    if (e.button === 0) this.mouse.down = true;
  }

  _onMouseUp(e) {
    if (e.button === 0) this.mouse.down = false;
  }

  _onContextMenu(e) { e.preventDefault(); }

  // Get angle from player position (in canvas coords) to mouse position
  getMouseAngle(playerScreenX, playerScreenY) {
    return Math.atan2(
      this.mouse.y - playerScreenY,
      this.mouse.x - playerScreenX
    );
  }

  getInput(playerScreenX, playerScreenY) {
    return {
      up: this.keys.up,
      down: this.keys.down,
      left: this.keys.left,
      right: this.keys.right,
      shooting: this.mouse.down,
      mouseAngle: this.getMouseAngle(playerScreenX, playerScreenY),
    };
  }
}
