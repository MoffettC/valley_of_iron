import { CARDS } from '../data/cards.js';
import { POINTS, RULES } from '../data/strongpoints.js';
import { unitText, showTip, hideTip } from './tooltip.js';

const W = 200, BLUE = 0x4f8fd0, RED = 0xc4533a;

export class BoardScene extends Phaser.Scene {
  constructor(app) { super('board'); this.app = app; }

  create() { this.redraw(); }

  text(x, y, value, size = 13, color = '#ece6d2') {
    return this.add.text(x, y, value, { fontSize: `${size}px`, color }).setOrigin(0.5);
  }

  // A zigzag trench segment. Filled segments are bright, lost ones are dim.
  trench(x, y, color, on, width = 40) {
    const g = this.add.graphics().lineStyle(4, color, on ? 1 : 0.2).beginPath().moveTo(x, y);
    for (let i = 1; i <= 4; i++) g.lineTo(x + i * width / 4, y + (i % 2 ? -7 : 0));
    g.strokePath();
  }

  redraw() {
    this.children.removeAll();
    const points = this.app.view();
    for (const p of points) this.drawPoint(p, POINTS.find(i => i.id === p.id));
  }

  drawPoint(p, info) {
    const { x, y } = info;
    const held = p.owner === 'F';
    const inner = info.after.length > 0;
    const box = this.add.rectangle(x, y, W, 136, held ? 0x333a2b : 0x4a2a22)
      .setStrokeStyle(inner ? 4 : 2, inner ? 0xe8b84a : 0x8a9486)
      .setInteractive({ useHandCursor: true });
    box.on('pointerdown', () => this.app.clickPoint(p.id));
    box.on('pointerover', pointer => this.app.hoverPoint(p.id, pointer.event));
    box.on('pointerout', hideTip);
    if (this.app.focus() === p.id) box.setStrokeStyle(6, 0xffffff);

    this.text(x, y - 56, `${info.name}${inner ? ' (inner)' : ''}`, 15);
    p.V.forEach((u, i) => this.unit(x - 66 + i * 66, y - 33, u, 0x6e2a1b, i === 0, p));
    // Each bar has its count beside it and a number under every section.
    this.text(x - 74, y - 10, `SAP ${p.sap}/${RULES.maxSap}`, 11, '#ff9c86');
    for (let i = 0; i < RULES.maxSap; i++) {
      this.trench(x - 46 + i * 36, y - 9, RED, i < p.sap, 30);
      this.text(x - 31 + i * 36, y - 2, `${i + 1}`, 9, i < p.sap ? '#ff9c86' : '#777777');
    }
    this.text(x - 74, y + 13, `TR ${p.hp}/${p.maxHp}`, 11, '#9cc9ff');
    for (let i = 0; i < p.maxHp; i++) this.trench(x - 46 + i * 36, y + 16, BLUE, i < p.hp, 30);
    this.text(x, y + 28, `Defences ${p.def}`, 11);
    p.F.forEach((u, i) => this.unit(x - 66 + i * 66, y + 52, u, 0x27425f, i === 0, p));
    if (p.traps.length) this.text(x + 82, y - 56, `${p.traps.length} trap`, 10, '#8fc3ff');
    if (!held) this.text(x, y + 52, 'HELD BY VIET MINH', 11, '#ffb0a0');
  }

  unit(x, y, u, color, front, point) {
    const r = this.add.rectangle(x, y, 62, 26, color).setInteractive();
    r.on('pointerdown', () => this.app.clickPoint(point.id));
    if (front) r.setStrokeStyle(2, 0xffffff);
    const unknown = u.hidden && CARDS[u.id].side === 'V';
    this.text(x, y, unknown ? '?' : `${CARDS[u.id].name.split(' ').pop().slice(0, 8)}\n${u.atk}/${u.hp}${u.hidden ? ' *' : ''}`, 10);
    r.on('pointerover', pointer => showTip(unknown ? 'Unknown Viet Minh card: decoy or real force.' : unitText(u.id, u, point), pointer.event));
    r.on('pointerout', hideTip);
  }
}
