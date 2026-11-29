/** The start screen: title, knight name and look, difficulty, and the controls guide. */
import Phaser from 'phaser';
import { COLORS, DIFFICULTY, GAME_HEIGHT, GAME_WIDTH, type Difficulty } from '../config';
import { dragonKeys, knightKeys, swordKey, SWORD_ORIGIN_X } from '../art/characters';
import { mushroomKeys, treeKeys } from '../art/environment';
import { fitArt } from '../art/overrides';
import { ARMOR_COLORS, HAIR_COLORS, HELMET_STYLES, cssToNumber } from '../art/palette';
import { sfx } from '../audio/sfx';
import { canFullscreen, isFullscreen, isTouchMode, toggleFullscreen } from '../input/touch';
import { LEVELS } from '../levels';
import { DEFAULT_LOOK, DEFAULT_NAME, MAX_NAME_LENGTH, createState, sanitizeName, type HelmetStyle, type KnightLook } from '../state/gameState';
import { readSave, type SaveData } from '../state/save';
import { centerDesignArea } from '../ui/view';
import { Button, keyCap, panel, textStyle } from '../ui/widgets';

const PREFS_KEY = 'nightmare.prefs';
const CX = GAME_WIDTH / 2;

interface Prefs {
  name: string;
  look: KnightLook;
  difficulty: Difficulty;
}

function loadPrefs(): Prefs {
  const prefs: Prefs = { name: '', look: { ...DEFAULT_LOOK }, difficulty: 'easy' };
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? 'null');
    if (raw && typeof raw === 'object') {
      const r = raw as Partial<Prefs>;
      if (typeof r.name === 'string') prefs.name = r.name.slice(0, MAX_NAME_LENGTH);
      if (r.difficulty === 'easy' || r.difficulty === 'normal') prefs.difficulty = r.difficulty;
      const look = r.look;
      if (look && typeof look === 'object') {
        if (Number.isInteger(look.armor) && look.armor >= 0 && look.armor < ARMOR_COLORS.length) prefs.look.armor = look.armor;
        if (Number.isInteger(look.hair) && look.hair >= 0 && look.hair < HAIR_COLORS.length) prefs.look.hair = look.hair;
        if (HELMET_STYLES.some((s) => s.id === look.style)) prefs.look.style = look.style;
      }
    }
  } catch {
    // Saved choices are only a convenience; ignore anything unreadable.
  }
  return prefs;
}

function savePrefs(prefs: Prefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Storage may be unavailable; the game still works.
  }
}

export class TitleScene extends Phaser.Scene {
  private prefs!: Prefs;
  private nameInput!: HTMLInputElement;
  private preview!: Phaser.GameObjects.Image;
  private swatchRings: { armor: Phaser.GameObjects.Arc[]; hair: Phaser.GameObjects.Arc[] } = { armor: [], hair: [] };
  private styleButtons: { id: HelmetStyle; button: Button }[] = [];
  private difficultyButtons: { id: Difficulty; button: Button }[] = [];
  private difficultyBlurb!: Phaser.GameObjects.Text;
  private save: SaveData | null = null;
  private starting = false;

  constructor() {
    super('Title');
  }

  create(): void {
    this.prefs = loadPrefs();
    this.save = readSave();
    this.swatchRings = { armor: [], hair: [] };
    this.styleButtons = [];
    this.difficultyButtons = [];
    this.starting = false;

    this.drawBackdrop();
    this.drawTitle();
    this.buildKnightPanel();
    this.buildHowToPanel();

    const touch = isTouchMode();
    const save = this.save;
    if (save && save.level > 0) {
      // There is an adventure to continue: make that the big button.
      new Button(this, CX - 290, 836, 400, 72, 'New Adventure', () => this.startGame(0), { color: COLORS.purple, fontSize: 28 });
      new Button(this, CX + 170, 836, 500, 80, `Continue: Level ${save.level + 1}`, () => this.continueGame(), { color: COLORS.pink, fontSize: 32 });
      if (!touch) this.add.text(CX + 432, 836, 'or press Enter', textStyle(20, '#b7b0e6')).setOrigin(0, 0.5);
    } else {
      new Button(this, CX, 836, 480, 80, 'Start the Adventure!', () => this.startGame(0), { color: COLORS.pink, fontSize: 34 });
      if (!touch) this.add.text(CX + 262, 836, 'or press Enter', textStyle(20, '#b7b0e6')).setOrigin(0, 0.5);
    }

    // Top-right corner of the screen: sound, and on phones a fullscreen switch to hide the address bar.
    const sound = new Button(this, -110, 44, 180, 46, sfx.muted ? 'Sound: Off' : 'Sound: On', () => {
      sfx.toggleMuted();
      sound.setText(sfx.muted ? 'Sound: Off' : 'Sound: On');
    }, { fontSize: 20 });
    const corner = this.add.container(0, 0, [sound.container]);
    if (touch && canFullscreen()) {
      const label = () => (isFullscreen() ? 'Exit Full Screen' : 'Full Screen');
      const full = new Button(this, -320, 44, 220, 46, label(), () => {
        void toggleFullscreen().then(() => full.setText(label()));
      }, { fontSize: 20, color: COLORS.purple });
      corner.add(full.container);
    }
    if (touch) corner.setScale(1.3);
    centerDesignArea(this, (view) => corner.setPosition(view.right, view.top));

    const enter = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER, false);
    enter.on('down', () => this.startDefault());

    this.cameras.main.fadeIn(500, 7, 6, 26);
    this.refreshChoices();
  }

  private drawBackdrop(): void {
    const g = this.add.graphics();
    // Oversized, so screens wider or taller than 1600x900 are covered too.
    g.fillStyle(0x0a0822, 1).fillRect(-GAME_WIDTH, -GAME_HEIGHT, GAME_WIDTH * 3, GAME_HEIGHT * 3);
    g.fillStyle(0x1c1650, 1).fillEllipse(CX, GAME_HEIGHT + 60, GAME_WIDTH * 2, 620);
    g.fillStyle(0x2b2462, 1).fillEllipse(CX, GAME_HEIGHT + 150, GAME_WIDTH * 1.8, 560);

    for (const [x, y, tint, scale] of [
      [260, 150, COLORS.pink, 6],
      [1340, 170, COLORS.turquoise, 6],
      [CX, 110, COLORS.purple, 8],
    ] as const) {
      this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setScale(scale).setAlpha(0.14);
    }

    const trees = treeKeys(this);
    const spots = [-10, 70, 150, 1450, 1530, 1610, 36, 1572, -170, -90, 1690, 1770];
    spots.forEach((x, i) => {
      const img = this.add.image(x, 560 + (i % 3) * 110, trees[i % trees.length]).setOrigin(0.5, 0.955);
      img.setScale(fitArt(img, 140) * (1.6 + (i % 3) * 0.5));
    });
    const mushrooms = mushroomKeys(this);
    [[52, 880], [150, 850], [1470, 870], [1560, 846], [1380, 890]].forEach(([x, y], i) => {
      const img = this.add.image(x, y, mushrooms[i % mushrooms.length]).setOrigin(0.5, 0.95);
      img.setScale(fitArt(img, 48) * 1.5);
    });
    [[96, 300, COLORS.yellow], [1500, 330, COLORS.pink], [60, 470, COLORS.turquoise]].forEach(([x, y, tint], i) => {
      const eyes = this.add.image(x, y, 'eyes').setTint(tint).setAlpha(0).setScale(1.3);
      this.tweens.add({ targets: eyes, alpha: 0.9, duration: 1400, hold: 1800, yoyo: true, repeat: -1, repeatDelay: 2600, delay: i * 1500 });
    });
  }

  private drawTitle(): void {
    const word = 'NIGHTMARE';
    const colors = ['#ff5fb8', '#35e0d0', '#a57bff', '#ffe066'];
    const spacing = 106;
    const startX = CX - ((word.length - 1) * spacing) / 2;
    [...word].forEach((ch, i) => {
      const letter = this.add
        .text(startX + i * spacing, 104, ch, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '110px',
          fontStyle: 'bold',
          color: colors[i % colors.length],
          stroke: '#07061a',
          strokeThickness: 12,
        })
        .setOrigin(0.5)
        .setAngle(i % 2 ? 4 : -4);
      letter.setShadow(0, 0, colors[i % colors.length], 18, true, true);
      this.tweens.add({ targets: letter, y: 112, angle: i % 2 ? -3 : 3, duration: 1900 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    this.add
      .text(CX, 196, 'Trapped in a nightmare. One tiny dragon. Three very big problems.', textStyle(24, '#c8fdff', { fontStyle: 'italic' }))
      .setOrigin(0.5);
  }

  private buildKnightPanel(): void {
    const px = 470;
    panel(this, px, 510, 720, 520, COLORS.pink, 0.9);
    this.add.text(150, 276, 'Your Knight', textStyle(34, '#ff7fd0', { fontStyle: 'bold' }));

    // Name
    this.add.text(150, 352, 'Name', textStyle(24, '#d9d4ff', { fontStyle: 'bold' })).setOrigin(0, 0.5);
    const dom = this.add.dom(420, 352, 'input');
    this.nameInput = dom.node as HTMLInputElement;
    this.nameInput.className = 'name-input';
    this.nameInput.type = 'text';
    this.nameInput.maxLength = MAX_NAME_LENGTH;
    this.nameInput.placeholder = DEFAULT_NAME;
    this.nameInput.autocomplete = 'off';
    this.nameInput.spellcheck = false;
    this.nameInput.value = this.prefs.name;
    this.nameInput.setAttribute('aria-label', "Knight's name");
    this.nameInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') this.startDefault();
    });
    dom.updateSize();

    // Armor colors
    this.add.text(150, 436, 'Armor', textStyle(24, '#d9d4ff', { fontStyle: 'bold' })).setOrigin(0, 0.5);
    ARMOR_COLORS.forEach((c, i) => {
      this.swatchRings.armor.push(this.swatch(280 + i * 58, 436, cssToNumber(c.base), () => {
        this.prefs.look.armor = i;
        this.refreshChoices();
      }));
    });

    // Helmet style
    this.add.text(150, 520, 'Helmet', textStyle(24, '#d9d4ff', { fontStyle: 'bold' })).setOrigin(0, 0.5);
    HELMET_STYLES.forEach((s, i) => {
      const button = new Button(this, 322 + i * 124, 520, 114, 46, s.label, () => {
        this.prefs.look.style = s.id;
        this.refreshChoices();
      }, { fontSize: 20, color: COLORS.purple });
      this.styleButtons.push({ id: s.id, button });
    });

    // Hair / plume color
    this.add.text(150, 604, 'Hair', textStyle(24, '#d9d4ff', { fontStyle: 'bold' })).setOrigin(0, 0.5);
    HAIR_COLORS.forEach((c, i) => {
      this.swatchRings.hair.push(this.swatch(280 + i * 50, 604, cssToNumber(c.color), () => {
        this.prefs.look.hair = i;
        this.refreshChoices();
      }, 19));
    });
    this.add.text(150, 650, '(also colors the plume)', textStyle(17, '#8f88b8'));

    // Preview with Fireball
    this.add.image(716, 700, 'shadow').setScale(2.4);
    this.add.image(716, 500, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(COLORS.purple).setScale(3).setAlpha(0.18);
    this.preview = this.add.image(716, 704, knightKeys(this, this.prefs.look)[0]).setOrigin(0.5, 0.96);
    this.add.image(760, 612, swordKey(this, 0)).setOrigin(SWORD_ORIGIN_X, 0.5).setScale(2.4).setRotation(-1.15);
    const dragon = this.add.image(590, 676, dragonKeys(this)[0]);
    dragon.setScale(fitArt(dragon, 64) * 1.7);
    this.tweens.add({ targets: dragon, y: 666, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.text(590, 742, 'Fireball', textStyle(18, '#ff9a3d', { fontStyle: 'bold' })).setOrigin(0.5);
  }

  private swatch(x: number, y: number, color: number, onPick: () => void, radius = 22): Phaser.GameObjects.Arc {
    const ring = this.add.circle(x, y, radius + 6).setStrokeStyle(4, 0xffffff).setVisible(false);
    const dot = this.add.circle(x, y, radius, color).setStrokeStyle(3, COLORS.ink).setInteractive({ useHandCursor: true });
    dot.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      sfx.unlock();
      sfx.play('ui');
      onPick();
    });
    return ring;
  }

  private buildHowToPanel(): void {
    const px = 1200;
    panel(this, px, 510, 660, 520, COLORS.turquoise, 0.9);
    this.add.text(900, 276, 'How to Play', textStyle(34, '#35e0d0', { fontStyle: 'bold' }));

    const rows: [string[], string][] = isTouchMode()
      ? [
          [['Left thumb'], 'drag to walk'],
          [['Swing'], 'swing your sword'],
          [['Dodge'], 'dodge roll (nothing can hurt you!)'],
          [['Use'], 'use the forge, open chests'],
          [['Pause'], 'top-right corner'],
        ]
      : [
          [['W', 'A', 'S', 'D'], 'or arrow keys: walk'],
          [['Space'], 'or mouse click: swing your sword'],
          [['Shift'], 'dodge roll (nothing can hurt you!)'],
          [['E'], 'use the forge, open chests'],
          [['Esc'], 'pause'],
        ];
    rows.forEach(([keys, what], i) => {
      const y = 350 + i * 50;
      let x = 912;
      for (const k of keys) {
        const cap = keyCap(this, 0, y, k, 20);
        cap.setX(x + cap.width / 2);
        x += cap.width + 8;
      }
      this.add.text(x + 8, y, what, textStyle(22, '#ffffff')).setOrigin(0, 0.5);
    });

    this.add.text(900, 616, 'How tricky?', textStyle(24, '#d9d4ff', { fontStyle: 'bold' })).setOrigin(0, 0.5);
    (Object.keys(DIFFICULTY) as Difficulty[]).forEach((id, i) => {
      const button = new Button(this, 1150 + i * 180, 616, 164, 52, DIFFICULTY[id].label, () => {
        this.prefs.difficulty = id;
        this.refreshChoices();
      }, { fontSize: 24, color: COLORS.yellow });
      this.difficultyButtons.push({ id, button });
    });
    this.difficultyBlurb = this.add.text(px, 676, '', textStyle(20, '#fff7c2', { align: 'center', wordWrap: { width: 600 } })).setOrigin(0.5);
    const reached = this.save?.reached ?? 0;
    if (reached > 0) {
      // Levels already reached can be played again (or skipped to).
      this.add.text(900, 730, 'Play a level:', textStyle(22, '#d9d4ff', { fontStyle: 'bold' })).setOrigin(0, 0.5);
      for (let i = 0; i <= reached && i < LEVELS.length; i++) {
        new Button(this, 1110 + i * 110, 730, 96, 46, String(i + 1), () => (i === this.save?.level ? this.continueGame() : this.startGame(i)), {
          fontSize: 22,
          color: COLORS.turquoise,
        });
      }
    } else {
      this.add
        .text(px, 730, 'Collect dream shards, forge swords, and beat the nightmare bosses!', textStyle(19, '#b7b0e6', { align: 'center', wordWrap: { width: 600 } }))
        .setOrigin(0.5);
    }
  }

  /** Update highlights and the preview after any choice changes. */
  private refreshChoices(): void {
    const look = this.prefs.look;
    this.swatchRings.armor.forEach((ring, i) => ring.setVisible(i === look.armor));
    this.swatchRings.hair.forEach((ring, i) => ring.setVisible(i === look.hair));
    for (const s of this.styleButtons) s.button.setSelected(s.id === look.style);
    for (const d of this.difficultyButtons) d.button.setSelected(d.id === this.prefs.difficulty);
    const diff = DIFFICULTY[this.prefs.difficulty];
    this.difficultyBlurb.setText(`${diff.blurb} (${diff.hearts} hearts)`);
    this.preview.setTexture(knightKeys(this, look)[0]);
    this.preview.setScale(fitArt(this.preview, 80) * 2.5);
  }

  /** Enter key: continue if there is something to continue, otherwise start fresh. */
  private startDefault(): void {
    const dev = this.devLevel();
    if (dev !== null) this.startGame(dev);
    else if (this.save && this.save.level > 0) this.continueGame();
    else this.startGame(0);
  }

  /** While developing, add ?level=2 to the address to jump straight to a level. */
  private devLevel(): number | null {
    if (!import.meta.env.DEV) return null;
    const n = Number(new URLSearchParams(window.location.search).get('level'));
    return Number.isInteger(n) && n >= 1 && n <= LEVELS.length ? n - 1 : null;
  }

  private continueGame(): void {
    const save = this.save;
    if (!save) {
      this.startGame(0);
      return;
    }
    this.startGame(save.level, (state) => {
      state.weaponTier = Math.max(state.weaponTier, save.weaponTier);
      state.shardsCollected = save.shardsCollected;
      state.retries = save.retries;
    });
  }

  private startGame(level: number, adjust?: (state: ReturnType<typeof createState>) => void): void {
    if (this.starting) return;
    this.starting = true;
    sfx.unlock();
    sfx.play('ui');
    // The typed name is only ever drawn as canvas text, never inserted into the page as HTML.
    const typed = this.nameInput.value;
    this.prefs.name = typed.slice(0, MAX_NAME_LENGTH);
    savePrefs(this.prefs);
    const state = createState(sanitizeName(typed), this.prefs.look, this.prefs.difficulty, level);
    adjust?.(state);
    this.registry.set('state', state);
    this.nameInput.blur();
    this.cameras.main.fadeOut(350, 7, 6, 26);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Game'));
  }
}
