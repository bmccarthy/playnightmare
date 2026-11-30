/**
 * Everything drawn on top of the adventure: hearts, shards, objective, Fireball's
 * dialogue, the forge, the pause menu and the retry screen.
 *
 * While a menu or dialogue is open the adventure scene is paused, so nothing can
 * hurt the knight and no keys can get "stuck".
 */
import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { RETRY_LINES, SPEAKER_NAMES, fill, type DialogueLine } from '../content/dialogue';
import { dragonKeys, swordKey } from '../art/characters';
import { clawsArt } from '../art/cavern';
import { shardKey } from '../art/effects';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { KeyLatch } from '../input/keyLatch';
import { isPortraitPhone, isTouchMode } from '../input/touch';
import { canCraft, currentWeapon, nextRecipe, objectiveText, shardsMissing, type GameState } from '../state/gameState';
import { TouchPad } from '../ui/touchPad';
import { centerDesignArea, type ViewRect } from '../ui/view';
import { Button, panel, textStyle } from '../ui/widgets';
import type { GameScene } from './GameScene';

type ModalKind = 'dialogue' | 'forge' | 'pause' | 'retry';

interface Modal {
  kind: ModalKind;
  root: Phaser.GameObjects.Container;
  /** Ignore key presses until this time, so the key that opened the menu does not also close it. */
  readyAt: number;
  primary?: () => void;
}

const CX = GAME_WIDTH / 2;
const CY = GAME_HEIGHT / 2;

export class UIScene extends Phaser.Scene {
  private state!: GameState;
  private adventure!: GameScene;
  private keys!: Record<'esc' | 'e' | 'space' | 'enter', KeyLatch>;

  private hearts: Phaser.GameObjects.Image[] = [];
  private shardText!: Phaser.GameObjects.Text;
  private weaponIcon!: Phaser.GameObjects.Image;
  private weaponText!: Phaser.GameObjects.Text;
  private objectiveBg!: Phaser.GameObjects.Graphics;
  private objectiveLabel!: Phaser.GameObjects.Text;
  private bossBar!: Phaser.GameObjects.Graphics;
  private bossLabel!: Phaser.GameObjects.Text;
  private soundButton!: Button;
  /** HUD groups pinned to the screen edges (the screen can be wider or taller than 1600x900). */
  private vignette!: Phaser.GameObjects.Image;
  private hudTopLeft!: Phaser.GameObjects.Container;
  private hudTop!: Phaser.GameObjects.Container;
  private hudTopRight!: Phaser.GameObjects.Container;
  private hudBottom!: Phaser.GameObjects.Container;
  private touchPad!: TouchPad;
  private touchLayout: boolean | null = null;
  private shown = { health: -1, max: -1, shards: -1, tier: -1, objective: '', bossFraction: -1, bossVisible: false };

  private modal: Modal | null = null;
  private queue: (() => void)[] = [];
  private dialogue: { lines: DialogueLine[]; index: number; onDone?: () => void } | null = null;
  private dialogueParts: Phaser.GameObjects.GameObject[] = [];
  private forgeParts: Phaser.GameObjects.GameObject[] = [];
  private craftLockUntil = 0;

  constructor() {
    super('UI');
  }

  create(): void {
    this.state = this.registry.get('state') as GameState;
    this.adventure = this.scene.get('Game') as GameScene;
    this.hearts = [];
    this.shown = { health: -1, max: -1, shards: -1, tier: -1, objective: '', bossFraction: -1, bossVisible: false };
    this.modal = null;
    this.queue = [];
    this.dialogue = null;
    this.dialogueParts = [];
    this.forgeParts = [];
    this.craftLockUntil = 0;

    this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0, 0);

    // Top-left: hearts, shards and the current sword. (Hearts are added in refreshHud.)
    this.hudTopLeft = this.add.container(0, 0);
    this.shardText = this.add.text(64, 70, '0', textStyle(30, '#c8fdff', { fontStyle: 'bold', stroke: '#07061a', strokeThickness: 5 }));
    this.weaponIcon = this.add.image(22, 142, swordKey(this, 0)).setOrigin(0, 0.5).setScale(0.8).setRotation(-0.35);
    this.weaponText = this.add.text(92, 124, '', textStyle(22, '#ffffff', { fontStyle: 'bold', stroke: '#07061a', strokeThickness: 5 }));
    this.hudTopLeft.add([this.add.image(40, 88, shardKey(this)).setScale(0.85), this.shardText, this.weaponIcon, this.weaponText]);

    // Top-centre: the objective.
    this.objectiveBg = this.add.graphics();
    this.objectiveLabel = this.add
      .text(CX, 40, '', textStyle(22, '#fff7c2', { fontStyle: 'bold', align: 'center', wordWrap: { width: 800 } }))
      .setOrigin(0.5);

    // The boss health bar (hidden until the fight).
    this.bossBar = this.add.graphics().setVisible(false);
    this.bossLabel = this.add
      .text(CX, 96, '', textStyle(20, '#ffffff', { fontStyle: 'bold', stroke: '#07061a', strokeThickness: 5 }))
      .setOrigin(0.5)
      .setVisible(false);
    this.hudTop = this.add.container(0, 0, [this.objectiveBg, this.objectiveLabel, this.bossBar, this.bossLabel]);

    // Top-right: sound and pause, placed relative to the right edge.
    this.soundButton = new Button(this, -220, 40, 170, 46, this.soundLabel(), () => this.toggleSound(), { fontSize: 20 });
    const pause = new Button(this, -70, 40, 110, 46, 'Pause', () => this.openPause(), { fontSize: 20, color: COLORS.purple });
    this.hudTopRight = this.add.container(0, 0, [this.soundButton.container, pause.container]);

    // Bottom: a compact reminder of the keyboard controls (hidden on touch screens).
    const hint = this.add
      .text(
        CX,
        -24,
        'Move: WASD / Arrows     Swing: Space / Click     Dodge: Shift     Use: E     Pause: Esc',
        textStyle(18, '#d9d4ff', { stroke: '#07061a', strokeThickness: 5 }),
      )
      .setOrigin(0.5)
      .setAlpha(0.85);
    this.hudBottom = this.add.container(0, 0, [hint]);

    this.touchPad = new TouchPad(this);
    this.touchLayout = null;
    centerDesignArea(this, (view) => this.layoutHud(view));

    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      esc: new KeyLatch(kb.addKey(K.ESC, false)),
      e: new KeyLatch(kb.addKey(K.E, false)),
      space: new KeyLatch(kb.addKey(K.SPACE, false)),
      enter: new KeyLatch(kb.addKey(K.ENTER, false)),
    };

    // Clicking away from the game pauses it.
    this.game.events.on(Phaser.Core.Events.BLUR, this.onBlur, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, this.onBlur, this);
      music.duck('menu', 1);
    });

    this.refreshHud();
  }

  get modalOpen(): boolean {
    return this.modal !== null;
  }

  get modalKind(): ModalKind | null {
    return this.modal?.kind ?? null;
  }

  // ------------------------------------------------------------------ frame loop

  update(): void {
    // Quieter while talking or in a menu, and quieter still when paused.
    const kind = this.modal?.kind;
    music.duck('menu', kind === 'pause' ? 0.35 : kind ? 0.6 : 1);
    this.refreshHud();
    this.refreshTouch();
    // Always read every key, so a press from before a menu opened cannot leak into it.
    const esc = this.keys.esc.take();
    const e = this.keys.e.take();
    const space = this.keys.space.take();
    const enter = this.keys.enter.take();

    const modal = this.modal;
    if (!modal) {
      // Esc, or turning a phone upright (the page asks to turn it back), pauses the game.
      if (esc || isPortraitPhone()) this.openPause();
      return;
    }
    if (this.time.now < modal.readyAt) return;
    switch (modal.kind) {
      case 'dialogue':
        if (e || space || enter) this.advanceDialogue();
        break;
      case 'forge':
        if (e || esc) this.closeModal();
        else if (space || enter) this.tryCraft();
        break;
      case 'pause':
        if (esc) this.closeModal();
        break;
      case 'retry':
        if (e || space || enter) modal.primary?.();
        break;
    }
  }

  private onBlur(): void {
    this.openPause();
  }

  /** Pin each HUD group to its edge of the screen. Runs at start and whenever the window resizes. */
  private layoutHud(view: ViewRect): void {
    this.vignette.setPosition(view.left, view.top).setDisplaySize(view.width, view.height);
    this.hudTopLeft.setPosition(view.left, view.top);
    this.hudTop.setPosition(0, view.top);
    this.hudTopRight.setPosition(view.right, view.top);
    this.hudBottom.setPosition(0, view.bottom);
    this.touchPad.layout(view);
  }

  /** Show the on-screen controls while playing on a touch screen. */
  private refreshTouch(): void {
    const touch = isTouchMode();
    if (touch !== this.touchLayout) {
      this.touchLayout = touch;
      this.hudBottom.setVisible(!touch);
      // Bigger sound and pause buttons for fingers.
      this.hudTopRight.setScale(touch ? 1.35 : 1);
    }
    this.touchPad.setVisible(touch && !this.modal && this.adventure.canPause);
    this.touchPad.setCanInteract(this.adventure.canInteract);
  }

  // ------------------------------------------------------------------ HUD

  private refreshHud(): void {
    const s = this.state;
    const shown = this.shown;

    if (shown.max !== s.maxHealth) {
      for (const h of this.hearts) h.destroy();
      this.hearts = [];
      for (let i = 0; i < s.maxHealth; i++) this.hearts.push(this.add.image(38 + i * 40, 36, 'heart_full'));
      this.hudTopLeft.add(this.hearts);
      shown.max = s.maxHealth;
      shown.health = -1;
    }
    if (shown.health !== s.health) {
      this.hearts.forEach((h, i) => h.setTexture(i < s.health ? 'heart_full' : 'heart_empty'));
      shown.health = s.health;
    }
    if (shown.shards !== s.shards) {
      this.shardText.setText(String(s.shards));
      if (shown.shards >= 0 && s.shards > shown.shards) {
        this.tweens.add({ targets: this.shardText, scale: 1.3, duration: 90, yoyo: true });
      }
      shown.shards = s.shards;
    }
    if (shown.tier !== s.weaponTier) {
      this.weaponIcon.setTexture(swordKey(this, s.weaponTier));
      this.weaponText.setText(currentWeapon(s).name);
      shown.tier = s.weaponTier;
    }
    const objective = objectiveText(s);
    if (shown.objective !== objective) {
      shown.objective = objective;
      this.objectiveLabel.setText(objective);
      const w = Math.max(420, this.objectiveLabel.width + 56);
      const h = this.objectiveLabel.height + 26;
      this.objectiveBg.clear();
      this.objectiveBg.fillStyle(COLORS.panel, 0.86).fillRoundedRect(CX - w / 2, 40 - h / 2, w, h, 16);
      this.objectiveBg.lineStyle(3, COLORS.yellow, 0.9).strokeRoundedRect(CX - w / 2, 40 - h / 2, w, h, 16);
      this.tweens.add({ targets: this.objectiveLabel, scale: 1.08, duration: 160, yoyo: true });
    }

    const boss = this.adventure.boss;
    const bossVisible = Boolean(boss) && this.adventure.bossFightActive;
    const fraction = bossVisible ? boss.healthFraction : -1;
    if (shown.bossVisible !== bossVisible || shown.bossFraction !== fraction) {
      shown.bossVisible = bossVisible;
      shown.bossFraction = fraction;
      this.bossBar.setVisible(bossVisible).clear();
      this.bossLabel.setVisible(bossVisible);
      if (bossVisible) {
        if (this.bossLabel.text !== boss.name) this.bossLabel.setText(boss.name);
        const w = 640;
        const x = CX - w / 2;
        const y = 112;
        this.bossBar.fillStyle(COLORS.ink, 0.85).fillRoundedRect(x - 5, y - 5, w + 10, 32, 12);
        if (fraction > 0) this.bossBar.fillStyle(COLORS.bossPink, 1).fillRoundedRect(x, y, Math.max(12, w * fraction), 22, 8);
        this.bossBar.lineStyle(3, 0xffffff, 0.9).strokeRoundedRect(x - 5, y - 5, w + 10, 32, 12);
        // Marks where the fight changes.
        this.bossBar.fillStyle(0xffffff, 0.8);
        for (const mark of boss.marks) this.bossBar.fillRect(x + w * mark - 1.5, y, 3, 22);
      }
    }
  }

  private soundLabel(): string {
    return sfx.muted ? 'Sound: Off' : 'Sound: On';
  }

  private toggleSound(): void {
    sfx.toggleMuted();
    this.soundButton.setText(this.soundLabel());
    sfx.play('ui');
  }

  // ------------------------------------------------------------------ modal plumbing

  private beginModal(kind: ModalKind, shade: number): Phaser.GameObjects.Container {
    this.scene.pause('Game');
    const root = this.add.container(0, 0).setDepth(1000);
    // A full-screen sheet behind the menu also swallows clicks meant for the game.
    // Drawn oversized so it still covers screens wider or taller than 1600x900.
    const sheet = this.add.rectangle(CX, CY, GAME_WIDTH * 3, GAME_HEIGHT * 3, 0x05031a, shade).setInteractive();
    root.add(sheet);
    if (kind === 'dialogue') {
      sheet.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        if (this.modal && this.time.now >= this.modal.readyAt) this.advanceDialogue();
      });
    }
    this.modal = { kind, root, readyAt: this.time.now + 260 };
    return root;
  }

  private closeModal(): void {
    if (!this.modal) return;
    this.modal.root.destroy(true);
    this.modal = null;
    this.dialogueParts = [];
    this.forgeParts = [];
    const next = this.queue.shift();
    if (next) next();
    else this.scene.resume('Game');
  }

  // ------------------------------------------------------------------ dialogue

  showDialogue(lines: DialogueLine[], onDone?: () => void): void {
    if (this.modal) {
      this.queue.push(() => this.showDialogue(lines, onDone));
      return;
    }
    this.dialogue = { lines, index: 0, onDone };
    const root = this.beginModal('dialogue', 0.22);
    root.add(panel(this, CX, GAME_HEIGHT - 150, 1180, 210, COLORS.pink, 0.96));
    root.add(
      this.add
        .text(CX + 560, GAME_HEIGHT - 66, isTouchMode() ? 'Tap to continue' : 'E, Space or click to continue', textStyle(18, '#b7b0e6'))
        .setOrigin(1, 0.5),
    );
    this.renderDialogueLine();
  }

  private renderDialogueLine(): void {
    const d = this.dialogue;
    const modal = this.modal;
    if (!d || !modal) return;
    for (const part of this.dialogueParts) part.destroy();
    this.dialogueParts = [];
    const line = d.lines[d.index];
    const top = GAME_HEIGHT - 150;
    const add = <T extends Phaser.GameObjects.GameObject>(obj: T): T => {
      this.dialogueParts.push(obj);
      modal.root.add(obj);
      return obj;
    };
    const text = fill(line.text, this.state.name);

    if (line.speaker === 'story') {
      add(
        this.add
          .text(CX, top - 6, text, textStyle(30, '#fff7c2', { fontStyle: 'italic', align: 'center', wordWrap: { width: 1040 } }))
          .setOrigin(0.5),
      );
    } else {
      if (line.speaker === 'fireball') {
        add(this.add.image(CX - 480, top - 4, dragonKeys(this)[0]).setScale(2.3));
      } else if (line.speaker === 'claws') {
        const art = clawsArt(this);
        const img = add(this.add.image(CX - 470, top + 70, art.whole ?? art.poses.roar).setOrigin(0.5, 1));
        img.setScale(Math.min(140 / img.height, 190 / img.width));
      } else {
        add(this.add.image(CX - 520, top + 10, 'dog_head_pink_1').setScale(0.95));
        add(this.add.image(CX - 440, top + 10, 'dog_head_green_1').setScale(0.95));
        add(this.add.image(CX - 480, top - 16, 'dog_head_blue_1').setScale(1.05));
      }
      const color = line.speaker === 'fireball' ? '#ff9a3d' : line.speaker === 'claws' ? '#ffb13d' : '#ff7fd0';
      add(this.add.text(CX - 370, top - 82, SPEAKER_NAMES[line.speaker], textStyle(24, color, { fontStyle: 'bold' })));
      add(this.add.text(CX - 370, top - 46, text, textStyle(28, '#ffffff', { wordWrap: { width: 900 }, lineSpacing: 6 })));
    }
    sfx.play('talk');
  }

  private advanceDialogue(): void {
    const d = this.dialogue;
    if (!d) return;
    d.index += 1;
    if (d.index < d.lines.length) {
      this.renderDialogueLine();
      return;
    }
    this.dialogue = null;
    this.closeModal();
    d.onDone?.();
  }

  // ------------------------------------------------------------------ forge

  openForge(): void {
    if (this.modal) return;
    const root = this.beginModal('forge', 0.6);
    root.add(panel(this, CX, CY, 920, 560, COLORS.orange));
    root.add(this.add.text(CX, CY - 232, 'The Dream Forge', textStyle(44, '#ffb13d', { fontStyle: 'bold' })).setOrigin(0.5));
    if (!isTouchMode()) {
      root.add(
        this.add
          .text(CX, CY + 250, 'Space or Enter: craft          E or Esc: leave', textStyle(18, '#b7b0e6'))
          .setOrigin(0.5),
      );
    }
    sfx.play('ui');
    this.renderForge();
  }

  private renderForge(): void {
    const modal = this.modal;
    if (!modal || modal.kind !== 'forge') return;
    for (const part of this.forgeParts) part.destroy();
    this.forgeParts = [];
    const add = <T extends Phaser.GameObjects.GameObject>(obj: T): T => {
      this.forgeParts.push(obj);
      modal.root.add(obj);
      return obj;
    };
    const s = this.state;
    const current = currentWeapon(s);
    const next = nextRecipe(s);

    const card = (x: number, title: string, tier: number, name: string, tint: number) => {
      const g = add(this.add.graphics());
      g.fillStyle(0x211a52, 0.95).fillRoundedRect(x - 170, CY - 180, 340, 210, 18);
      g.lineStyle(3, tint, 1).strokeRoundedRect(x - 170, CY - 180, 340, 210, 18);
      add(this.add.text(x, CY - 154, title, textStyle(20, '#b7b0e6', { fontStyle: 'bold' })).setOrigin(0.5));
      add(this.add.image(x, CY - 80, swordKey(this, tier)).setScale(2.6).setRotation(-0.5));
      add(this.add.text(x, CY - 2, name, textStyle(26, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5));
    };

    if (!next) {
      card(CX, 'YOUR SWORD', s.weaponTier, current.name, COLORS.orange);
      add(
        this.add
          .text(CX, CY + 86, `The ${current.name} is the best this forge can make.\nNothing left to craft here - go get ${this.adventure.boss.nickname}!`, textStyle(26, '#fff7c2', { align: 'center', lineSpacing: 8 }))
          .setOrigin(0.5),
      );
      add(new Button(this, CX, CY + 182, 260, 60, 'Leave', () => this.closeModal(), { color: COLORS.purple }).container);
      return;
    }

    card(CX - 230, 'YOU HAVE', s.weaponTier, current.name, COLORS.purple);
    card(CX + 230, 'THE FORGE CAN MAKE', next.tier, next.weapon.name, COLORS.orange);
    const arrow = add(this.add.graphics());
    arrow.fillStyle(COLORS.yellow, 1).fillTriangle(CX - 22, CY - 108, CX - 22, CY - 52, CX + 26, CY - 80);

    add(this.add.text(CX, CY + 66, next.weapon.blurb, textStyle(24, '#ffffff', { align: 'center', wordWrap: { width: 800 } })).setOrigin(0.5));

    const affordable = canCraft(s);
    const missing = shardsMissing(s);
    add(this.add.image(CX - 250, CY + 122, shardKey(this)).setScale(0.8));
    add(
      this.add
        .text(
          CX - 224,
          CY + 122,
          `Costs ${next.cost} dream shards.   You have ${s.shards}.`,
          textStyle(24, affordable ? '#c8fdff' : '#ff9ad0', { fontStyle: 'bold' }),
        )
        .setOrigin(0, 0.5),
    );

    const craftLabel = affordable ? `Craft the ${next.weapon.name}!` : `Find ${missing} more shard${missing === 1 ? '' : 's'}`;
    const craftButton = new Button(this, CX - 110, CY + 188, 430, 62, craftLabel, () => this.tryCraft(), { color: COLORS.orange });
    craftButton.setEnabled(affordable);
    add(craftButton.container);
    add(new Button(this, CX + 240, CY + 188, 200, 62, 'Leave', () => this.closeModal(), { color: COLORS.purple }).container);
  }

  private tryCraft(): void {
    // The short lock stops a double click or held key from buying twice.
    if (!this.modal || this.modal.kind !== 'forge' || this.time.now < this.craftLockUntil) return;
    if (!canCraft(this.state)) return;
    if (!this.adventure.craftNext()) return;
    this.craftLockUntil = this.time.now + 700;
    this.renderForge();
    for (let i = 0; i < 14; i++) {
      const spark = this.add.image(CX, CY - 80, 'spark').setTint(i % 2 ? COLORS.yellow : COLORS.orange).setDepth(1001);
      const a = (i / 14) * Math.PI * 2;
      this.tweens.add({
        targets: spark,
        x: CX + Math.cos(a) * 170,
        y: CY - 80 + Math.sin(a) * 120,
        alpha: 0,
        angle: 180,
        duration: 650,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  // ------------------------------------------------------------------ pause

  openPause(): void {
    if (this.modal || !this.scene.isActive('Game') || !this.adventure.canPause) return;
    const root = this.beginModal('pause', 0.6);
    root.add(panel(this, CX, CY, 600, 560, COLORS.turquoise));
    root.add(this.add.text(CX, CY - 220, 'Paused', textStyle(48, '#35e0d0', { fontStyle: 'bold' })).setOrigin(0.5));
    root.add(new Button(this, CX, CY - 120, 400, 64, 'Keep Playing', () => this.closeModal()).container);

    const sound = new Button(this, CX, CY - 36, 400, 64, this.soundLabel(), () => {
      this.toggleSound();
      sound.setText(this.soundLabel());
    });
    root.add(sound.container);

    let confirming = false;
    const restart = new Button(
      this,
      CX,
      CY + 48,
      400,
      64,
      'Start Over',
      () => {
        if (!confirming) {
          confirming = true;
          restart.setText(isTouchMode() ? 'Really? Tap again' : 'Really? Click again');
          return;
        }
        this.restartAdventure();
      },
      { color: COLORS.pink },
    );
    root.add(restart.container);
    root.add(
      this.add
        .text(
          CX,
          CY + 170,
          isTouchMode()
            ? 'Walk: drag a thumb on the left side\nSwing, Dodge and Use: the buttons on the right'
            : 'Move: WASD or arrows\nSwing: Space or click     Dodge: Shift\nUse things: E     Resume: Esc',
          textStyle(20, '#d9d4ff', { align: 'center', lineSpacing: 8 }),
        )
        .setOrigin(0.5),
    );
  }

  private restartAdventure(): void {
    this.modal?.root.destroy(true);
    this.modal = null;
    this.queue = [];
    this.scene.stop('Game');
    this.scene.start('Title');
  }

  // ------------------------------------------------------------------ retry

  showRetry(inBossFight: boolean): void {
    if (this.modal) {
      this.queue.push(() => this.showRetry(inBossFight));
      return;
    }
    const root = this.beginModal('retry', 0.66);
    root.add(panel(this, CX, CY, 860, 480, COLORS.pink));
    root.add(this.add.text(CX, CY - 180, 'Whoops! Knocked out!', textStyle(46, '#ff7fd0', { fontStyle: 'bold' })).setOrigin(0.5));
    root.add(this.add.image(CX - 300, CY - 50, dragonKeys(this)[0]).setScale(2.4));
    const line = RETRY_LINES[Math.floor(Math.random() * RETRY_LINES.length)];
    root.add(
      this.add
        .text(CX - 210, CY - 54, fill(line, this.state.name), textStyle(28, '#ffffff', { wordWrap: { width: 560 }, lineSpacing: 6 }))
        .setOrigin(0, 0.5),
    );
    root.add(
      this.add
        .text(CX, CY + 44, 'You keep your sword and every dream shard.', textStyle(22, '#c8fdff'))
        .setOrigin(0.5),
    );

    const go = (where: 'camp' | 'boss') => {
      if (!this.modal || this.modal.kind !== 'retry') return;
      this.adventure.respawn(where);
      this.closeModal();
    };
    if (inBossFight) {
      root.add(new Button(this, CX - 190, CY + 140, 350, 68, `Fight ${this.adventure.boss.nickname} again`, () => go('boss'), { color: COLORS.pink }).container);
      root.add(new Button(this, CX + 190, CY + 140, 350, 68, 'Rest at camp first', () => go('camp'), { color: COLORS.purple }).container);
      this.modal!.primary = () => go('boss');
    } else {
      root.add(new Button(this, CX, CY + 140, 400, 68, 'Wake up at camp', () => go('camp'), { color: COLORS.pink }).container);
      this.modal!.primary = () => go('camp');
    }
    if (!isTouchMode()) {
      root.add(this.add.text(CX, CY + 208, 'Press Space or Enter to try again', textStyle(18, '#b7b0e6')).setOrigin(0.5));
    }
  }
}
