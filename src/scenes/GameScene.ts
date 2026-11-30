/**
 * The adventure itself: builds the current level and runs the knight, Fireball, monsters and boss.
 * Menus, dialogue and the HUD live in UIScene, which pauses this scene while they are open.
 */
import Phaser from 'phaser';
import { CAMP, CELL, DIFFICULTY, FONT, WEAPONS, type DifficultySettings, type WeaponSettings } from '../config';
import { BARKS, BOSS_BARKS, CRAFTED, ENEMY_BARKS, ENOUGH_FOR, fill } from '../content/dialogue';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { createBoss, type Boss } from '../entities/boss';
import { Dragon } from '../entities/dragon';
import type { Enemy, EnemyKind } from '../entities/enemies';
import { Knight } from '../entities/knight';
import { createEnemy } from '../entities/monsters';
import { Pickups, type Chest } from '../entities/pickups';
import { Projectiles } from '../entities/projectiles';
import { Controls } from '../input/controls';
import { isTouchMode } from '../input/touch';
import type { LevelDef } from '../levels/types';
import { writeSave } from '../state/save';
import {
  canCraft,
  craft,
  currentLevel,
  heal,
  isLastLevel,
  nextRecipe,
  objectiveId,
  recoverForRetry,
  startLevel,
  type GameState,
} from '../state/gameState';
import { buildLayout, buildSolidGrid, monsterList, px, type Layout, type Pt } from '../world/layout';
import { THEMES } from '../world/themes';
import { TOP_MARGIN, buildWorld, type World } from '../world/worldBuilder';
import type { UIScene } from './UIScene';

interface Interaction {
  x: number;
  y: number;
  label: string;
  act: () => void;
}

export class GameScene extends Phaser.Scene {
  state!: GameState;
  level!: LevelDef;
  diff!: DifficultySettings;
  controls!: Controls;
  knight!: Knight;
  dragon!: Dragon;
  boss!: Boss;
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
  private gateCd = 0;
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
    this.level = currentLevel(this.state);
    this.diff = DIFFICULTY[this.state.difficulty];
    this.layout = buildLayout(this.level);
    this.solid = buildSolidGrid(this.layout, { gateOpen: false, exitOpen: false });
    this.enemies = [];
    this.barked = new Set();
    this.healT = 0;
    this.wasHealing = false;
    this.lowHealthCd = 0;
    this.gateCd = 0;
    this.quipT = 40;
    this.clock = 0;
    this.ending = false;
    this.diedInBossFight = false;
    writeSave(this.state);

    const theme = THEMES[this.level.theme];
    const variant = this.level.theme === 'caverns' ? 'cave' : 'forest';
    this.physics.world.setBounds(0, 0, this.layout.width, this.layout.height);
    this.world = buildWorld(this, this.layout, theme);
    this.controls = new Controls(this);
    this.projectiles = new Projectiles(this);
    this.pickups = new Pickups(this);

    const start = px(this.level.start.knight);
    this.knight = new Knight(this, start.x, start.y);
    const dragonStart = px(this.level.start.fireball);
    this.dragon = new Dragon(this, dragonStart.x, dragonStart.y);
    if (this.state.metFireball) this.dragon.join();

    for (const p of this.level.shards.map(px)) this.pickups.spawnShard(p.x, p.y);
    for (const p of this.level.chests.map(px)) {
      const chest = this.pickups.addChest(p.x, p.y);
      const block = this.add.zone(chest.x, chest.y - 8, 50, 26);
      this.physics.add.existing(block, true);
      this.world.props.add(block);
    }

    const groundBodies: Phaser.GameObjects.GameObject[] = [];
    for (const m of monsterList(this.level)) {
      const p = px(m.at);
      const enemy = createEnemy(m.kind, this, p.x, p.y, variant);
      this.enemies.push(enemy);
      if (enemy.physicsBody) groundBodies.push(enemy.physicsBody);
    }

    const bossAt = px(this.level.bossAt);
    this.boss = createBoss(this.level.boss, this, bossAt.x, bossAt.y);

    const solids = [this.world.walls, this.world.props, this.world.gateBodies];
    for (const s of solids) {
      this.physics.add.collider(this.knight.body, s);
      this.physics.add.collider(groundBodies, s);
    }
    this.exitCollider = this.physics.add.collider(this.knight.body, this.world.exitBody);
    this.physics.add.collider(this.knight.body, this.boss.blocker);
    this.physics.add.collider(groundBodies, groundBodies);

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
    cam.setBackgroundColor(theme.background);
    cam.setBounds(0, -TOP_MARGIN, this.layout.width, this.layout.height + TOP_MARGIN);
    this.camTarget = new Phaser.Math.Vector2(start.x, start.y);
    cam.startFollow(this.camTarget, false, 0.1, 0.1);
    cam.centerOn(start.x, start.y);
    cam.fadeIn(600, 7, 6, 26);

    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
      music.stop(0.4);
      music.duck('camp', 1);
    });

    this.scene.launch('UI');
    this.ui = this.scene.get('UI') as UIScene;
    this.time.delayedCall(700, () => this.ui.showDialogue(this.level.story.intro));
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

    this.updateCamps(dt);
    this.updateStory(dt);
    this.updateMusic();
    this.updateInteraction();
    this.updateArrow();
    this.updateTreeFade(dt);
  }

  private afterPhysics(): void {
    // In the boss clearing the camera holds still on the whole arena; elsewhere it follows the knight.
    // (The screen may be taller than 900 on some shapes, so use its real height.)
    if (this.knightNearArena()) this.camTarget.set(this.level.arena.x * CELL, this.scale.height / 2 - TOP_MARGIN);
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
    return this.solid[r * this.layout.cols + c] === 1;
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

  /** Camps are safe: monsters and their shots stay out. */
  inSafeZone(x: number, y: number): boolean {
    return this.world.camps.some((c) => Math.hypot(x - c.campfire.x, y - c.campfire.y) < CAMP.safeRadius);
  }

  /** The bottom edge of the boss clearing, in pixels. */
  private get arenaBottom(): number {
    return (this.level.arena.y + this.level.arena.ry) * CELL;
  }

  private knightWithinArenaColumns(): boolean {
    const a = this.level.arena;
    return Math.abs(this.knight.x - a.x * CELL) < (a.rx + 1) * CELL;
  }

  private knightInArena(): boolean {
    return this.knight.y < this.arenaBottom - 0.15 * CELL && this.knightWithinArenaColumns();
  }

  private knightNearArena(): boolean {
    return this.knight.y < this.arenaBottom + 0.3 * CELL && this.knightWithinArenaColumns();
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
      if (!e.alive || !inArc(e.cx, e.cy, e.radius)) continue;
      if (e.swordProof) {
        this.sayOnce('tooHigh', "It's flying too high! Wait until it lands.");
        continue;
      }
      e.hurt(weapon.damage, x, y);
      hit = true;
    }
    if (this.boss.alive && inArc(this.boss.cx, this.boss.cy, this.boss.radius)) {
      this.boss.hurt(weapon.damage);
      hit = true;
    }
    if (!this.state.gateCleared) {
      const touched = this.world.gateSprites.some((b) => inArc(b.x, b.y - 30, 34));
      if (touched) {
        if (this.state.weaponTier >= this.level.gate.needsTier) {
          this.clearGate();
          hit = true;
        } else if (this.gateCd <= 0) {
          this.gateCd = 4;
          this.say(this.level.gateBarks.tooTough);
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

  private say(text: string): void {
    if (!this.state.metFireball) return;
    this.dragon.say(fill(text, this.state.name));
  }

  /** Say something only the first time it comes up in this level. */
  private sayOnce(key: string, text: string): void {
    if (this.barked.has(key)) return;
    this.barked.add(key);
    this.say(text);
  }

  // ------------------------------------------------------------------ things that happened

  onShardCollected(): void {
    this.sayOnce('firstShard', BARKS.firstShard);
    const next = nextRecipe(this.state);
    if (next && canCraft(this.state)) this.sayOnce(`enough${next.tier}`, ENOUGH_FOR[next.tier] ?? ENOUGH_FOR[1]);
  }

  onEnemyNoticed(kind: EnemyKind): void {
    this.sayOnce(`enemy_${kind}`, ENEMY_BARKS[kind]);
  }

  onEnemyDeflect(_enemy: Enemy): void {
    this.sayOnce('armor', 'Clang! Its front is too tough. Get behind it, or make it bonk a wall!');
  }

  onShellbackBonk(): void {
    this.sayOnce('bonk', "BONK! It's dizzy - hit it now, from any side!");
  }

  onEnemyDown(_enemy: Enemy): void {
    this.quipT = Math.max(this.quipT, 12);
  }

  /** A boss reached a new part of its fight (the key matches BOSS_BARKS in the dialogue file). */
  onBossPhase(key: string): void {
    const line = BOSS_BARKS[this.level.boss][key];
    if (line) this.say(line);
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
    this.solid = buildSolidGrid(this.layout, { gateOpen: true, exitOpen: true });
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
      this.ui.showDialogue(this.level.story.bossDefeated);
    });
  }

  /** Called by the forge menu. Returns true if a sword was made. */
  craftNext(): boolean {
    const next = nextRecipe(this.state);
    if (!next || !craft(this.state)) return false;
    this.knight.refreshWeapon();
    sfx.play('craft');
    this.barked.add(`enough${next.tier}`);
    this.time.delayedCall(250, () => this.say(CRAFTED[next.tier] ?? ''));
    return true;
  }

  private clearGate(): void {
    this.state.gateCleared = true;
    this.solid = buildSolidGrid(this.layout, { gateOpen: true, exitOpen: false });
    this.world.gateBodies.clear(true, true);
    const crystal = this.level.gate.look === 'crystal';
    const tint = crystal ? 0x7df9ff : 0xff7fd0;
    sfx.play(crystal ? 'crystal' : 'thorns');
    for (const b of this.world.gateSprites) {
      this.puff(b.x, b.y - 30, tint, 1.6);
      this.tweens.add({
        targets: b,
        scale: 0.2,
        alpha: 0,
        angle: (Math.random() - 0.5) * 120,
        duration: 380,
        onComplete: () => b.destroy(),
      });
    }
    const at = px(this.level.gate.at);
    this.sparks(at.x, at.y - 20, tint, 12);
    this.world.gateSprites = [];
    this.say(this.level.gateBarks.broken);
  }

  /** Where the knight wakes up at a camp. */
  private campSpawn(index: number): Pt {
    if (index <= 0) return px(this.level.start.knight);
    const fire = this.level.camps[Math.min(index, this.level.camps.length - 1)].campfire;
    return px({ x: fire.x, y: fire.y + 2.2 });
  }

  /** Stand the knight back up after a knock-out. Everything earned is kept. */
  respawn(where: 'camp' | 'boss'): void {
    this.projectiles.clear();
    this.boss.resetFight();
    for (const e of this.enemies) e.reset();
    recoverForRetry(this.state);
    const spot = where === 'boss' ? px(this.level.bossDoor) : this.campSpawn(this.state.checkpoint);
    this.knight.revive(spot.x, spot.y);
    this.knight.syncVisuals();
    this.dragon.teleportTo(spot.x - 50, spot.y - 50);
    this.camTarget.set(spot.x, spot.y);
    this.cameras.main.centerOn(spot.x, spot.y);
    this.healT = 0;
    this.diedInBossFight = false;
    if (where === 'boss') this.time.delayedCall(400, () => this.onBossPhase('retry'));
  }

  // ------------------------------------------------------------------ per-frame helpers

  private updateCamps(dt: number): void {
    const k = this.knight;
    let near = -1;
    if (!k.dead) {
      this.world.camps.forEach((c, i) => {
        if (Math.hypot(k.x - c.campfire.x, k.y - c.campfire.y) < CAMP.healRadius) near = i;
      });
    }
    // Resting at a campfire makes it the place to wake up after a knock-out.
    if (near >= 0 && near !== this.state.checkpoint) {
      this.state.checkpoint = near;
      if (near > 0) {
        sfx.play('checkpoint');
        this.sayOnce(`camp${near}`, BARKS.checkpoint);
      }
    }
    if (near >= 0 && this.state.health < this.state.maxHealth) {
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
      if (this.wasHealing && this.state.health >= this.state.maxHealth) this.say(BARKS.healed);
      this.wasHealing = false;
    }
  }

  private updateStory(dt: number): void {
    const k = this.knight;
    const s = this.state;
    this.gateCd = Math.max(0, this.gateCd - dt);
    this.lowHealthCd = Math.max(0, this.lowHealthCd - dt);
    if (k.dead) return;

    // Meeting Fireball.
    if (!s.metFireball && Math.hypot(k.x - this.dragon.x, k.y - 40 - this.dragon.y) < 100) {
      s.metFireball = true;
      this.ui.showDialogue(this.level.story.meetFireball ?? [], () => this.dragon.join());
      return;
    }

    // Low on hearts (outside the boss fight, where there is no time to walk back).
    if (s.health > 0 && s.health <= 2 && this.lowHealthCd <= 0 && !this.bossFightActive && !this.inSafeZone(k.x, k.y)) {
      this.lowHealthCd = 40;
      this.say(BARKS.lowHealth);
    }

    // The thorn or crystal wall.
    if (!s.gateCleared) {
      const g = px(this.level.gate.at);
      if (Math.hypot(k.x - g.x, k.y - g.y) < 230) {
        if (s.weaponTier >= this.level.gate.needsTier) this.sayOnce('gateNear', this.level.gateBarks.near);
        else this.sayOnce('gateTough', this.level.gateBarks.tooTough);
      }
    }

    // The boss clearing.
    if (this.boss.alive) {
      if (this.knightInArena()) {
        if (!s.bossMet) {
          s.bossMet = true;
          this.dragon.hush();
          sfx.play('bossGrowl');
          this.ui.showDialogue(this.level.story.bossIntro, () => this.boss.activate());
        } else if (!this.boss.active && !this.ui.modalOpen) {
          this.boss.activate();
        }
      } else if (this.boss.active && k.y > this.arenaBottom + 0.8 * CELL) {
        this.boss.deactivate();
      }
    }

    // Walking through the open gate.
    const exit = px(this.level.exit);
    if (s.bossDefeated && k.y < exit.y - 4 && Math.abs(k.x - exit.x) < CELL * 1.1) {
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

  /** Pick the song for where the knight is and how the boss fight is going. */
  private updateMusic(): void {
    if (this.ending) return;
    const k = this.knight;
    if (k.dead) {
      music.stop(0.4);
      return;
    }
    const songs = this.level.music;
    if (this.boss.alive && (this.boss.active || this.knightInArena())) {
      // Each mark on the boss's health bar it has passed makes the music bigger.
      const stage = this.boss.marks.filter((m) => this.boss.healthFraction <= m).length;
      music.play(songs.boss, stage, 0.5);
    } else if (this.state.bossDefeated) {
      music.play(songs.explore, 1, 3);
    } else {
      music.play(songs.explore, 0, 1.5);
    }
    music.duck('camp', this.inSafeZone(k.x, k.y) ? 0.6 : 1);
  }

  private finish(): void {
    if (this.ending) return;
    this.ending = true;
    music.stop(0.9);
    this.prompt.setVisible(false);
    this.arrow.setVisible(false);
    const last = isLastLevel(this.state);
    if (last) this.cameras.main.fadeOut(800, 255, 243, 190);
    else this.cameras.main.fadeOut(900, 7, 6, 26);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.stop('UI');
      if (last) {
        this.scene.start('Victory');
      } else {
        startLevel(this.state, this.state.level + 1);
        this.scene.start('Deeper');
      }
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
      for (const camp of this.world.camps) {
        if (camp.forge) consider(camp.forge.x, camp.forge.y + 30, 96, 'Use the forge', () => this.ui.openForge());
      }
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
    this.sayOnce('chest', BARKS.chest);
  }

  private nearest(spots: Pt[]): Pt | null {
    const k = this.knight;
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

  /** Where the current objective is, for the little guiding arrow. */
  private objectiveTarget(): Pt | null {
    switch (objectiveId(this.state)) {
      case 'meet':
        return { x: this.dragon.x, y: this.dragon.y + 40 };
      case 'collect':
        return this.nearest([
          ...this.pickups.shardSpots(),
          ...this.pickups.chests.filter((c) => !c.opened),
          ...this.enemies.filter((e) => e.alive).map((e) => ({ x: e.x, y: e.y })),
        ]);
      case 'forge': {
        const forge = this.nearest(this.world.camps.flatMap((c) => (c.forge ? [c.forge] : [])));
        return forge ? { x: forge.x, y: forge.y + 40 } : null;
      }
      case 'gate':
        return px(this.level.gate.at);
      case 'boss':
        return { x: this.boss.x, y: this.boss.y };
      case 'exit':
        return px(this.level.exit);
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

  /** Walls in front of the knight turn see-through so nothing important is hidden. */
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
