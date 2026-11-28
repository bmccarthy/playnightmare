# Nightmare

*Trapped in a nightmare. One tiny dragon. Three very big problems.*

A small, colorful, spooky-but-friendly adventure game for the browser. You are a
knight trapped in a glowing nightmare forest. With help from **Fireball**, a
little red dragon, you collect dream shards, forge a better sword, and beat the
three-headed dog guarding the way out. One play-through takes about 5 to 10
minutes. There is no gore, and nothing is ever lost for good.

## Run the game

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints (normally <http://localhost:5173>).

Other commands:

| Command           | What it does                                                    |
| ----------------- | --------------------------------------------------------------- |
| `npm run dev`     | Run the game with live reload while you edit                    |
| `npm run build`   | Type-check and build the finished game into `dist/`             |
| `npm run preview` | Serve the built game from `dist/` (run `npm run build` first)   |
| `npm test`        | Run the progression and map tests                               |

The game needs no internet connection, accounts, or keys once installed.

## Controls

| Key                     | Action                                   |
| ----------------------- | ---------------------------------------- |
| `W A S D` or arrow keys | Walk                                     |
| `Space`                 | Swing the sword the way you last walked  |
| Left mouse click        | Swing the sword toward the mouse         |
| `Shift`                 | Dodge roll (nothing can hurt you mid-roll) |
| `E`                     | Use the forge, open chests               |
| `Esc`                   | Pause (resume, sound on/off, start over) |

## How the adventure goes

1. Type your knight's name, pick armor, helmet style and hair color, choose Easy or Normal.
2. Meet Fireball at the campsite. The campfire heals you whenever you stand near it.
3. Follow the glowing trails. Fight Gloomlings (they wiggle, then pounce) and
   Spitblooms (they puff up, then spit a slow orb). Every monster drops a dream shard.
4. Bring 5 shards to the forge for the **Knight's Sword**. It can cut the thorn wall.
5. Optional: 8 more shards make the glowing **Fire Sword**.
6. Beat the three-headed dog. Pink head: fireballs. Blue head: an icy cone that
   slows you. Green head: poison puddles. Each one shows a warning shape first.
7. Walk through the glowing gate.

If you are knocked out you keep your sword and shards. Losing to the dog lets you
retry right at its door.

## Easy things to change

**Difficulty and balance** are all in [`src/config.ts`](src/config.ts):

- `DIFFICULTY` - hearts, monster speed, warning time, boss health and how long the dog rests between attacks, for Easy and Normal.
- `WEAPONS` - damage, reach and forge prices for the three swords.
- `BOSS` - attack timings, when the blue and green heads wake up, puddle size and duration.
- `GLOOMLING`, `SPITBLOOM`, `COMPANION` - the monsters and how often Fireball shoots.
- `CAMP`, `SHARDS` - healing speed, shards per chest.

**Story text** - everything Fireball says is in [`src/content/dialogue.ts`](src/content/dialogue.ts). Write `{name}` where the knight's name should appear.

**The map** - clearings, trails and where every monster, shard and chest sits are in [`src/world/layout.ts`](src/world/layout.ts). Run `npm test` afterwards; it checks that everything is still reachable and that there are enough shards.

**Your own drawings** - any character can be replaced with a picture. See [`public/sprites/README.md`](public/sprites/README.md).

## How the code is organized

```
src/
  config.ts            tuning values (start here)
  main.ts              starts Phaser
  content/dialogue.ts  all story text
  state/gameState.ts   progression rules: shards, crafting, health, objectives (tested)
  world/layout.ts      the map as data (tested)
  world/worldBuilder.ts  paints the ground, plants trees, builds the camp
  input/controls.ts    keyboard and mouse
  entities/knight.ts   movement, sword, dodge, getting hurt
  entities/dragon.ts   Fireball: following, shooting, speech bubbles
  entities/enemies.ts  Gloomling and Spitbloom
  entities/cerberus.ts the three-headed dog
  entities/projectiles.ts, pickups.ts   shots, shards and chests
  scenes/              Boot, Title, Game, UI (HUD + menus), Victory
  ui/widgets.ts        buttons and panels
  art/                 all artwork, drawn in code
  audio/sfx.ts         all sound effects, synthesized in code
```

## Art, sound and licenses

- **Artwork**: original, drawn in code with the canvas API (`src/art/`). No image files are bundled.
- **Sound effects**: original, generated at run time with the Web Audio API (`src/audio/sfx.ts`). No audio files are bundled.
- **Fonts**: the fonts already on your computer (Trebuchet MS / Georgia, with fallbacks).
- **Libraries**: [Phaser 3](https://phaser.io) (MIT license) for the game engine; Vite, TypeScript and Vitest (all MIT / Apache-2.0) for building and testing.

There are no third-party art or audio assets.

## What is in this first version, and what is not

Implemented: start screen with name and knight customization, Easy/Normal,
one hand-built forest map, Fireball the companion, two monster types, dream
shards, three chests, two forge upgrades, thorn gate, three-phase boss, healing
campfire, friendly retry (including retry at the boss), pause menu, mute,
victory screen, window scaling, sound effects.

Known limits:

- Desktop keyboard and mouse only. No touch or gamepad controls yet.
- No save file. Closing the tab starts the adventure over (the name, look and difficulty are remembered).
- Sound effects only, no music.
- Characters face left or right only, with simple two-frame animation.
- Monsters walk straight at you and can snag on a tree corner for a moment.
- Difficulty was tuned with automated play, not yet with real children - expect to adjust `src/config.ts` after a family play-test.
