/**
 * The adventure itself: builds the forest and runs the knight, Fireball, monsters and boss.
 * Menus, dialogue and the HUD live in UIScene, which pauses this scene while they are open.
 */
import Phaser from 'phaser';
import { CAMP, CELL, DIFFICULTY, FONT, WEAPONS, type DifficultySettings, type WeaponSettings } from '../config';
import { BARKS, DIALOGUE, fill } from '../content/dialogue';
import { sfx } from '../audio/sfx';
import { Cerberus } from '../entities/cerberus';
import { Dragon } from '../entities/dragon';
import { Enemy, Gloomling, Spitbloom, type EnemyKind } from '../entities/enemies';
import { Knight } from '../entities/knight';
import { Pickups, type Chest } from '../entities/pickups';
import { Projectiles } from '../entities/projectiles';
import { Controls } from '../input/controls';
import { isTouchMode } from '../input/touch';
import { canCraft, craft, heal, objectiveId, recoverForRetry, type GameState } from '../state/gameState';
import { ARENA, PLACEMENTS, WORLD_HEIGHT, WORLD_WIDTH, buildLayout, buildSolidGrid, idx, px, type Layout, type Pt } from '../world/layout';
import { TOP_MARGIN, buildWorld, type World } from '../world/worldBuilder';
import type { UIScene } from './UIScene';

type BarkKey = Exclude<keyof typeof BARKS, 'quips'>;

interface Interaction {
  x: number;
  y: number;
  label: string;
  act: () => void;
}

export class GameScene extends Phaser.Scene {
  state!: GameState;
  diff!: DifficultySettings;
  controls!: Controls;
  knight!: Knight;
  dragon!: Dragon;
  boss!: Cerberus;
  projectiles!: Projectiles;
  pickups!: Pickups;
  enemies: Enemy[] = [];

  private layout!: Layout;
  private solid!: Uint8Array;
  private world!: World;
  private exitCollider: Phaser.Physics.Arcade.Collider | null = null;
  private ui!: UIScene;
  private barked = new Set<string>();
  private prompt!: Phaser.GameObjects.Container;
  private promptLabel!: Phaser.GameObjects.Text;
  private promptBg!: Phaser.GameObjects.Graphics;
  private arrow!: Phaser.GameObjects.Image;
  private healT = 0;
  private wasHealing = false;
  private lowHealthCd = 0;
  private thornCd = 0;
  private quipT = 40;
  private clock = 0;
  private ending = false;
  private diedInBossFight = false;
  private camTarget = new Phaser.Math.Vector2();

  constructor() {
    super('Game');
  }

  create(): void {
    this.state = this.registry.get('state') as GameState;
    this.diff = DIFFICULTY[this.state.difficulty];
    this.layout = buildLayout();
    this.solid = buildSolidGrid(this.layout, { bramblesOpen: false, exitOpen: false });
    this.enemies = [];
    this.barked = new Set();
    this.healT = 0;
    this.wasHealing = false;
    this.lowHealthCd = 0;
    this.thornCd = 0;
    this.quipT = 40;
    this.clock = 0;
    this.ending = false;
    this.diedInBossFight = false;

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.world = buildWorld(this, this.layout);
    this.controls = new Controls(this);
    this.projectiles = new Projectiles(this);
    this.pickups = new Pickups(this);

    const start = px(PLACEMENTS.playerStart);
    this.knight = new Knight(this, start.x, start.y);
    const dragonStart = px(PLACEMENTS.dragonStart);
    this.dragon = new Dragon(this, dragonStart.x, dragonStart.y);

    for (const p of PLACEMENTS.shards.map(px)) this.pickups.spawnShard(p.x, p.y);
    for (const p of PLACEMENTS.chests.map(px)) {
      const chest = this.pickups.addChest(p.x, p.y);
      const block = this.add.zone(chest.x, chest.y - 8, 50, 26);
      this.physics.add.existing(block, true);
      this.world.props.add(block);
    }

    const gloomBodies: Phaser.GameObjects.GameObject[] = [];
    for (const p of PLACEMENTS.gloomlings.map(px)) {
      const g = new Gloomling(this, p.x, p.y);
      this.enemies.push(g);
      gloomBodies.push(g.physicsBody);
    }
    for (const p of PLACEMENTS.spitblooms.map(px)) this.enemies.push(new Spitbloom(this, p.x, p.y));

    const bossAt = px(PLACEMENTS.boss);
    this.boss = new Cerberus(this, bossAt.x, bossAt.y);

    const solids = [this.world.walls, this.world.props, this.world.brambleBodies];
    for (const s of solids) {
      this.physics.add.collider(this.knight.body, s);
      this.physics.add.collider(gloomBodies, s);
    }
    this.exitCollider = this.physics.add.collider(this.knight.body, this.world.exitBody);
    this.physics.add.collider(this.knight.body, this.boss.blocker);
    this.physics.add.collider(gloomBodies, gloomBodies);

    // "Press E" prompt and the "this way" arrow.
    this.promptBg = this.add.graphics();
    this.promptLabel = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#ffffff' })
      .setOrigin(0.5);
    this.prompt = this.add.container(0, 0, [this.promptBg, this.promptLabel]).setDepth(95000).setVisible(false);
    this.arrow = this.add.image(0, 0, 'arrow').setDepth(94000).setVisible(false);

    // The camera may look a little above the top of the map, so the boss clearing
    // (which sits right at the top) is not hidden behind the hearts and objective.
    const cam = this.cameras.main;
    cam.setBackgroundColor('#0a0822');
    cam.setBounds(0, -TOP_MARGIN, WORLD_WIDTH, WORLD_HEIGHT + TOP_MARGIN);
    this.camTarget = new Phaser.Math.Vector2(start.x, start.y);
    cam.startFollow(this.camTarget, false, 0.1, 0.1);
    cam.centerOn(start.x, start.y);
    cam.fadeIn(600, 7, 6, 26);

    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
    });

    this.scene.launch('UI');
    this.ui = this.scene.get('UI') as UIScene;
    this.time.delayedCall(700, () => this.ui.showDialogue(DIALOGUE.wakeUp));
  }

  // ------------------------------------------------------------------ frame loop

  update(_time: number, delta: number): void {
    if (this.ending) {
      this.knight.body.setVelocity(0, 0);
      return;
    }
    const dt = Math.min(delta, 50) / 1000;
    this.clock += dt;

    this.knight.update(dt);
    this.dragon.update(dt);
    for (const e of this.enemies) e.update(dt);
    this.boss.update(dt);
    this.projectiles.update(dt);
    this.pickups.update(dt);

    this.updateCamp(dt);
    this.updateStory(dt);
    this.updateInteraction();
    this.updateArrow();
    this.updateTreeFade(dt);
  }

  private afterPhysics(): void {
    // In the boss clearing the camera holds still on the whole arena; elsewhere it follows the knight.
    // (The screen may be taller than 900 on some shapes, so use its real height.)
    if (this.knightNearArena()) this.camTarget.set(ARENA.x * CELL, this.scale.height / 2 - TOP_MARGIN);
    else this.camTarget.set(this.knight.x, this.knight.y);
    this.knight.syncVisuals();
    for (const e of this.enemies) e.syncVisuals();
    this.boss.syncVisuals();
  }

  // ------------------------------------------------------------------ world queries

  isSolidAt(x: number, y: number): boolean {
    const c = Math.floor(x / CELL);
    const r = Math.floor(y / CELL);
    if (c < 0 || r < 0 || c >= this.layout.cols || r >= this.layout.rows) return true;
    return this.solid[idx(c, r)] === 1;
  }

  hasLineOfSight(x0: number, y0: number, x1: number, y1: number): boolean {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.ceil(dist / 24);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isSolidAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
    }
    return true;
  }

  /** The camp is safe: monsters and their shots stay out. */
  inSafeZone(x: number, y: number): boolean {
    return Math.hypot(x - this.world.campfire.x, y - this.world.campfire.y) < CAMP.safeRadius;
  }

  private knightInArena(): boolean {
    const k = this.knight;
    return k.y < 10.95 * CELL && k.x > 32 * CELL && k.x < 48 * CELL;
  }

  private knightNearArena(): boolean {
    const k = this.knight;
    return k.y < 11.4 * CELL && k.x > 32 * CELL && k.x < 48 * CELL;
  }

  get bossFightActive(): boolean {
    return this.boss.alive && this.boss.active;
  }

  /** True when it is fine to open the pause menu. */
  get canPause(): boolean {
    return !this.ending && !this.knight.dead;
  }

  /** Is the knight next to something they can use (lights up the touch Use button)? */
  get canInteract(): boolean {
    return this.prompt.visible;
  }

  // ------------------------------------------------------------------ combat

  /** Work out what a sword swing hits. */
  resolveSwing(x: number, y: number, angle: number, weapon: WeaponSettings): void {
    const half = (weapon.arcDeg * Math.PI) / 360;
    const inArc = (tx: number, ty: number, r: number): boolean => {
      const dx = tx - x;
      const dy = ty - y;
      const d = Math.hypot(dx, dy);
      if (d - r > weapon.range) return false;
      if (d < r + 16) return true;
      const off = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - angle));
      return off <= half + Math.asin(Math.min(1, r / d));
    };

    let hit = false;
    for (const e of this.enemies) {
      if (e.alive && inArc(e.cx, e.cy, e.radius)) {
        e.hurt(weapon.damage, x, y);
        hit = true;
      }
    }
    if (this.boss.alive && inArc(this.boss.cx, this.boss.cy, this.boss.radius)) {
      this.boss.hurt(weapon.damage);
      hit = true;
    }
    if (!this.state.bramblesCleared) {
      const touched = this.world.brambleSprites.some((b) => inArc(b.x, b.y - 30, 34));
      if (touched) {
        if (this.state.weaponTier >= 1) {
          this.clearBrambles();
          hit = true;
        } else if (this.thornCd <= 0) {
          this.thornCd = 4;
          this.say('thornsTooTough');
        }
      }
    }
    if (hit) this.cameras.main.shake(60, 0.002);
  }

  /** Fireball's shots: hurt the first monster touched. */
  hitEnemiesAt(x: number, y: number, radius: number, damage: number): boolean {
    for (const e of this.enemies) {
      if (e.alive && Math.hypot(e.cx - x, e.cy - y) < radius + e.radius) {
        e.hurt(damage, x, y);
        return true;
      }
    }
    if (this.bossFightActive && Math.hypot(this.boss.cx - x, this.boss.cy - y) < radius + this.boss.radius * 0.8) {
      this.boss.hurt(damage);
      return true;
    }
    return false;
  }

  /** The closest monster Fireball could shoot at. */
  findTarget(x: number, y: number, range: number): Pt | null {
    let best: Pt | null = null;
    let bestDist = range;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.cx - x, e.cy - y);
      if (d < bestDist && this.hasLineOfSight(x, y, e.cx, e.cy)) {
        bestDist = d;
        best = { x: e.cx, y: e.cy };
      }
    }
    if (this.bossFightActive) {
      const d = Math.hypot(this.boss.cx - x, this.boss.cy - y) - this.boss.radius;
      if (d < bestDist) best = { x: this.boss.cx, y: this.boss.cy };
    }
    return best;
  }

  // ------------------------------------------------------------------ effects

  sparks(x: number, y: number, tint: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 26 + Math.random() * 34;
      const s = this.add
        .image(x, y, 'spark')
        .setTint(tint)
        .setScale(0.4 + Math.random() * 0.4)
        .setDepth(90000);
      this.tweens.add({
        targets: s,
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        alpha: 0,
        angle: 120,
        scale: 0.1,
        duration: 320 + Math.random() * 160,
        ease: 'Quad.easeOut',
        onComplete: () => s.destroy(),
      });
    }
  }

  puff(x: number, y: number, tint: number, scale: number): void {
    const p = this.add.image(x, y, 'puff').setTint(tint).setScale(scale * 0.5).setAlpha(0.8).setDepth(89000);
    this.tweens.add({ targets: p, scale: scale * 1.6, alpha: 0, duration: 300, onComplete: () => p.destroy() });
  }

  // ------------------------------------------------------------------ Fireball's speech bubbles

  private say(key: BarkKey): void {
    if (!this.state.metFireball) return;
    this.dragon.say(fill(BARKS[key], this.state.name));
  }

  private sayOnce(key: BarkKey): void {
    if (this.barked.has(key)) return;
    this.barked.add(key);
    this.say(key);
  }

  // ------------------------------------------------------------------ things that happened

  onShardCollected(): void {
    this.sayOnce('firstShard');
    if (this.state.weaponTier === 0 && canCraft(this.state)) this.sayOnce('enoughForSword');
    else if (this.state.weaponTier === 1 && canCraft(this.state)) this.sayOnce('enoughForFire');
  }

  onEnemyNoticed(kind: EnemyKind): void {
    this.sayOnce(kind === 'gloomling' ? 'firstGloomling' : 'firstSpitbloom');
  }

  onEnemyDown(_enemy: Enemy): void {
    this.quipT = Math.max(this.quipT, 12);
  }

  onBossPhase(phase: 'blue' | 'green' | 'frenzy'): void {
    this.say(phase === 'blue' ? 'blueHead' : phase === 'green' ? 'greenHead' : 'frenzy');
  }

  onKnightDown(): void {
    this.diedInBossFight = this.bossFightActive;
    this.dragon.hush();
    sfx.play('defeat');
    this.time.delayedCall(1200, () => this.ui.showRetry(this.diedInBossFight));
  }

  onBossDefeated(): void {
    this.state.bossDefeated = true;
    this.projectiles.clear('foe');
    this.dragon.hush();
    sfx.play('enemyDown');
    // Open the gate.
    this.world.exitSprite.setTexture('exit_open');
    this.exitCollider?.destroy();
    this.exitCollider = null;
    this.world.exitBody.destroy();
    this.solid = buildSolidGrid(this.layout, { bramblesOpen: true, exitOpen: true });
    this.tweens.add({ targets: this.world.exitGlow, alpha: 0.45, duration: 1200 });
    this.tweens.add({
      targets: this.world.exitGlow,
      scale: 4.6,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.time.delayedCall(1900, () => {
      sfx.play('chest');
      this.ui.showDialogue(DIALOGUE.bossDefeated);
    });
  }

  /** Called by the forge menu. Returns true if a sword was made. */
  craftNext(): boolean {
    if (!craft(this.state)) return false;
    this.knight.refreshWeapon();
    sfx.play('craft');
    this.barked.add(this.state.weaponTier === 1 ? 'enoughForSword' : 'enoughForFire');
    this.time.delayedCall(250, () => this.say(this.state.weaponTier === 1 ? 'craftedKnight' : 'craftedFire'));
    return true;
  }

  private clearBrambles(): void {
    this.state.bramblesCleared = true;
    this.solid = buildSolidGrid(this.layout, { bramblesOpen: true, exitOpen: false });
    this.world.brambleBodies.clear(true, true);
    sfx.play('thorns');
    for (const b of this.world.brambleSprites) {
      this.puff(b.x, b.y - 30, 0xff7fd0, 1.6);
      this.tweens.add({
        targets: b,
        scale: 0.2,
        alpha: 0,
        angle: (Math.random() - 0.5) * 120,
        duration: 380,
        onComplete: () => b.destroy(),
      });
    }
    this.sparks(PLACEMENTS.bramble.x * CELL, PLACEMENTS.bramble.y * CELL - 20, 0xff7fd0, 12);
    this.world.brambleSprites = [];
    this.say('thornsCut');
  }

  /** Stand the knight back up after a knock-out. Everything earned is kept. */
  respawn(where: 'camp' | 'boss'): void {
    this.projectiles.clear();
    this.boss.resetFight();
    for (const e of this.enemies) e.reset();
    recoverForRetry(this.state);
    const spot = px(where === 'boss' ? PLACEMENTS.bossDoor : PLACEMENTS.playerStart);
    this.knight.revive(spot.x, spot.y);
    this.knight.syncVisuals();
    this.dragon.teleportTo(spot.x - 50, spot.y - 50);
    this.camTarget.set(spot.x, spot.y);
    this.cameras.main.centerOn(spot.x, spot.y);
    this.healT = 0;
    this.diedInBossFight = false;
    if (where === 'boss') this.time.delayedCall(400, () => this.say('bossRetry'));
  }

  // ------------------------------------------------------------------ per-frame helpers

  private updateCamp(dt: number): void {
    const k = this.knight;
    const fire = this.world.campfire;
    const near = !k.dead && Math.hypot(k.x - fire.x, k.y - fire.y) < CAMP.healRadius;
    if (near && this.state.health < this.state.maxHealth) {
      this.healT += dt;
      if (this.healT >= CAMP.healEvery) {
        this.healT = 0;
        if (heal(this.state)) {
          sfx.play('heal');
          this.sparks(k.x, k.chestY - 20, 0xff7fa8, 3);
          this.wasHealing = true;
        }
      }
    } else {
      this.healT = 0;
      if (this.wasHealing && this.state.health >= this.state.maxHealth) this.say('healed');
      this.wasHealing = false;
    }
  }

  private updateStory(dt: number): void {
    const k = this.knight;
    const s = this.state;
    this.thornCd = Math.max(0, this.thornCd - dt);
    this.lowHealthCd = Math.max(0, this.lowHealthCd - dt);
    if (k.dead) return;

    // Meeting Fireball.
    if (!s.metFireball && Math.hypot(k.x - this.dragon.x, k.y - 40 - this.dragon.y) < 100) {
      s.metFireball = true;
      this.ui.showDialogue(DIALOGUE.meetFireball, () => this.dragon.join());
      return;
    }

    // Low on hearts (outside the boss fight, where there is no time to walk back).
    if (s.health > 0 && s.health <= 2 && this.lowHealthCd <= 0 && !this.bossFightActive && !this.inSafeZone(k.x, k.y)) {
      this.lowHealthCd = 40;
      this.say('lowHealth');
    }

    // The thorn wall.
    if (!s.bramblesCleared) {
      const b = px(PLACEMENTS.bramble);
      if (Math.hypot(k.x - b.x, k.y - b.y) < 230) this.sayOnce(s.weaponTier >= 1 ? 'thornsNear' : 'thornsTooTough');
    }

    // The boss clearing.
    if (this.boss.alive) {
      if (this.knightInArena()) {
        if (!s.bossMet) {
          s.bossMet = true;
          this.dragon.hush();
          sfx.play('bossGrowl');
          this.ui.showDialogue(DIALOGUE.bossIntro, () => this.boss.activate());
        } else if (!this.boss.active && !this.ui.modalOpen) {
          this.boss.activate();
        }
      } else if (this.boss.active && k.y > 11.9 * CELL) {
        this.boss.deactivate();
      }
    }

    // Walking through the open gate.
    if (s.bossDefeated && k.y < 2 * CELL - 4 && Math.abs(k.x - PLACEMENTS.exit.x * CELL) < CELL * 1.1) {
      this.finish();
      return;
    }

    // An occasional silly remark while exploring.
    this.quipT -= dt;
    if (this.quipT <= 0 && s.metFireball && !this.dragon.isTalking && !this.bossFightActive && !s.bossDefeated) {
      this.quipT = 45 + Math.random() * 25;
      this.dragon.say(BARKS.quips[Math.floor(Math.random() * BARKS.quips.length)]);
    }
  }

  private finish(): void {
    if (this.ending) return;
    this.ending = true;
    this.prompt.setVisible(false);
    this.arrow.setVisible(false);
    this.cameras.main.fadeOut(800, 255, 243, 190);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.stop('UI');
      this.scene.start('Victory');
    });
  }

  private updateInteraction(): void {
    const k = this.knight;
    // Read the key every frame, so an old press cannot trigger something later.
    const pressed = this.controls.interactPressed();
    let best: Interaction | null = null;
    let bestDist = Infinity;
    const consider = (x: number, y: number, reach: number, label: string, act: () => void) => {
      const d = Math.hypot(k.x - x, k.y - y);
      if (d < reach && d < bestDist) {
        bestDist = d;
        best = { x, y, label, act };
      }
    };

    if (!k.dead) {
      const forge = this.world.forge;
      consider(forge.x, forge.y + 30, 96, 'Use the forge', () => this.ui.openForge());
      for (const chest of this.pickups.chests) {
        if (!chest.opened) consider(chest.x, chest.y, 84, 'Open', () => this.openChest(chest));
      }
    }

    const found = best as Interaction | null;
    if (!found) {
      this.prompt.setVisible(false);
      return;
    }
    const text = isTouchMode() ? found.label : `E   ${found.label}`;
    if (this.promptLabel.text !== text) {
      this.promptLabel.setText(text);
      const w = this.promptLabel.width + 28;
      this.promptBg.clear();
      this.promptBg.fillStyle(0x130f33, 0.92).fillRoundedRect(-w / 2, -19, w, 38, 12);
      this.promptBg.lineStyle(3, 0x35e0d0, 1).strokeRoundedRect(-w / 2, -19, w, 38, 12);
    }
    this.prompt.setPosition(found.x, found.y - 96 + Math.sin(this.clock * 3) * 3).setVisible(true);
    if (pressed) found.act();
  }

  private openChest(chest: Chest): void {
    this.pickups.openChest(chest);
    this.sayOnce('chest');
  }

  /** Where the current objective is, for the little guiding arrow. */
  private objectiveTarget(): Pt | null {
    const k = this.knight;
    switch (objectiveId(this.state)) {
      case 'meet':
        return { x: this.dragon.x, y: this.dragon.y + 40 };
      case 'collect': {
        const spots: Pt[] = [
          ...this.pickups.shardSpots(),
          ...this.pickups.chests.filter((c) => !c.opened),
          ...this.enemies.filter((e) => e.alive).map((e) => ({ x: e.x, y: e.y })),
        ];
        let best: Pt | null = null;
        let bestDist = Infinity;
        for (const p of spots) {
          const d = Math.hypot(p.x - k.x, p.y - k.y);
          if (d < bestDist) {
            bestDist = d;
            best = p;
          }
        }
        return best;
      }
      case 'forge':
        return { x: this.world.forge.x, y: this.world.forge.y + 40 };
      case 'thorns':
        return px(PLACEMENTS.bramble);
      case 'boss':
        return { x: this.boss.x, y: this.boss.y };
      case 'exit':
        return px(PLACEMENTS.exit);
    }
  }

  private updateArrow(): void {
    const k = this.knight;
    const target = k.dead ? null : this.objectiveTarget();
    if (!target) {
      this.arrow.setVisible(false);
      return;
    }
    const dx = target.x - k.x;
    const dy = target.y - k.chestY;
    const dist = Math.hypot(dx, dy);
    if (dist < 240) {
      this.arrow.setVisible(false);
      return;
    }
    const a = Math.atan2(dy, dx);
    const r = 74 + Math.sin(this.clock * 4) * 5;
    this.arrow
      .setVisible(true)
      .setPosition(k.x + Math.cos(a) * r, k.chestY + Math.sin(a) * r)
      .setRotation(a)
      .setAlpha(0.85);
  }

  /** Trees in front of the knight turn see-through so nothing important is hidden. */
  private updateTreeFade(dt: number): void {
    const k = this.knight;
    const step = Math.min(1, dt * 8);
    for (const t of this.world.fadingTrees) {
      const dx = Math.abs(t.x - k.x);
      if (dx > 400) continue;
      const hiding = dx < 58 && k.y < t.y - 16 && k.y > t.y - 150;
      const want = hiding ? 0.4 : 1;
      if (t.img.alpha !== want) {
        const next = t.img.alpha + (want - t.img.alpha) * step;
        t.img.setAlpha(Math.abs(next - want) < 0.02 ? want : next);
      }
    }
  }

  /** Names shown in the HUD. */
  get weaponName(): string {
    return WEAPONS[this.state.weaponTier].name;
  }
}
