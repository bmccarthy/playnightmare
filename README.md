# Nightmare

*Trapped in a nightmare. One tiny dragon. Three very big problems.*

A small, colorful, spooky-but-friendly adventure game for the browser. You are a
knight trapped in a glowing nightmare. With help from **Fireball**, a little red
dragon, you collect dream shards, forge better swords, and beat the monsters
guarding the way out: first the three-headed dog in the forest, then Claws, half
cat and half dragon, deep in the Crystal Caverns. Level 1 takes about 5 to 10
minutes and level 2 about 10 to 15. There is no gore, and nothing is ever lost
for good.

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
| `E`                     | Use a forge, open chests                 |
| `Esc`                   | Pause (resume, sound on/off, start over) |

## How the adventure goes

1. Type your knight's name, pick armor, helmet style and hair color, choose Easy or Normal.

**Level 1: The Nightmare Forest**

2. Meet Fireball at the campsite. A campfire heals you whenever you stand near it.
3. Follow the glowing trails. Fight Gloomlings (they wiggle, then pounce) and
   Spitblooms (they puff up, then spit a slow orb). Every monster drops a dream shard.
4. Bring 5 shards to the forge for the **Knight's Sword**. It can cut the thorn wall.
5. Optional: 8 more shards make the glowing **Fire Sword**.
6. Beat the three-headed dog. Pink head: fireballs. Blue head: an icy cone that
   slows you. Green head: poison puddles. Each one shows a warning shape first.
7. Walk through the glowing gate... and fall deeper into the dream.

**Level 2: The Crystal Caverns**

8. You keep your sword. There are two camps, each with a campfire and a forge.
   After resting at the second campfire, that is where you wake up if you are knocked out.
9. New monsters: **Shellbacks** are armored in front (swords bounce off). They paw
   the ground while an orange arrow shows where they will charge. Step aside and
   let them bonk the wall, then hit them while they are dizzy. **Swoopers** fly
   too high for your sword, but Fireball can hit them. A pink dashed line shows where
   they will dive, and after the dive they are stuck on the ground for a moment.
10. Collect shards for the **Crystal Sword** (10 shards with the Knight's Sword,
    only 6 if you made the Fire Sword). It can smash the crystal wall.
11. Beat **Claws**. It prowls around its den. A red wedge means a claw swipe (step
    back), a red lane of paw prints means a pounce (step aside; if it misses it gets
    dizzy), and from half health a long orange cone means fire breath.
12. Walk through the glowing gate and wake up!

If you are knocked out you keep your sword and shards. Losing to a boss lets you
retry right at its door.

**Saving:** the game saves at the start of each level. The start screen then shows
**Continue** and lets you pick any level you have reached. Shards left over at the
end of a level stay behind; every level's forge starts from zero.

## Easy things to change

**Difficulty and balance** are all in [`src/config.ts`](src/config.ts):

- `DIFFICULTY` - hearts, monster speed, warning time, and how long bosses rest between attacks, for Easy and Normal.
- `WEAPONS` - damage and reach for the four swords.
- `BOSS` (the dog) and `CLAWS` - health, attack timings, and when each new attack starts.
- `GLOOMLING`, `SPITBLOOM`, `SHELLBACK`, `SWOOPER`, `COMPANION` - the monsters and how often Fireball shoots.
- `CAMP`, `SHARDS` - healing speed, shards per chest.

**Each level** - the map, monsters, shards, chests, camps, forge prices, gate,
boss and story are in one file per level in [`src/levels/`](src/levels/). See
**Make your own level** below.

**Other story text** - Fireball's remarks that are the same in every level are in [`src/content/dialogue.ts`](src/content/dialogue.ts). Write `{name}` where the knight's name should appear.

**Music** - the songs are written as notes and chords in [`src/audio/songs.ts`](src/audio/songs.ts)
(how to write them is explained at the top of [`src/audio/score.ts`](src/audio/score.ts)). Each
level picks a song for exploring and one for its boss. Boss songs get bigger at each mark on the
boss's health bar. `npm test` checks that every song adds up.

**Your own drawings** - any character can be replaced with a picture. See [`public/sprites/README.md`](public/sprites/README.md).

## Make your own level

A level is one file of plain data. The easiest way to start is to copy one:

1. Copy [`src/levels/level2.ts`](src/levels/level2.ts) to a new file, for example
   `src/levels/level3.ts`, and rename `LEVEL_2` inside it to `LEVEL_3`.
2. Give it a new `id` and `name`.
3. Add it to the list in [`src/levels/index.ts`](src/levels/index.ts). Levels are played
   in the order of that list.
4. Change things. Every field is explained in [`src/levels/types.ts`](src/levels/types.ts).
   The main ones:
   - `theme`: `'forest'` or `'caverns'` (how the ground and walls look).
   - `clearings` and `trails`: the open places and the paths between them. Positions
     are map squares, x to the right and y down from the top-left corner.
   - `arena`: the boss clearing. It goes at the top of the map, with the gate (`gate`)
     on the trail just below it and the exit (`exitCells`, `exit`) in its top wall.
   - `camps`: campfires (they heal, keep monsters away, and are where you wake up),
     each with an optional forge and tent. The first camp is where the level starts.
   - `monsters`: lists of spots for `gloomling`, `spitbloom`, `shellback` and `swooper`.
   - `forge`: which swords the forges make here and what they cost.
   - `boss`: `'dog'` or `'claws'`.
   - `music`: the song while exploring (`'forest'` or `'caverns'`) and for the boss
     (`'dogFight'` or `'clawsFight'`).
   - `story` and `gateBarks`: what is said at the start, at the boss and at the end.
5. Run `npm test`. It checks every level: that everything can be reached, that
   the gate really blocks the boss, that there are enough shards for the swords,
   that no monster sits inside a camp, and that the map is not too big
   (at most 64 x 64 squares).
6. While `npm run dev` is running, open <http://localhost:5173/?level=3> and press
   Enter to jump straight into level 3.

## How the code is organized

```
src/
  config.ts            tuning values (start here)
  main.ts              starts Phaser
  levels/              one file per level, plus the list of levels (tested)
  content/dialogue.ts  story text shared by every level
  state/gameState.ts   progression rules: shards, crafting, health, objectives (tested)
  state/save.ts        saving and continuing (tested)
  world/layout.ts      turns a level's map into open and solid squares (tested)
  world/themes.ts      the forest and cave looks
  world/worldBuilder.ts  paints the ground, places walls, camps, the gate and the exit
  input/controls.ts    keyboard and mouse
  entities/knight.ts   movement, sword, dodge, getting hurt
  entities/dragon.ts   Fireball: following, shooting, speech bubbles
  entities/enemies.ts  the monster base, Gloomling and Spitbloom
  entities/caveMonsters.ts  Shellback and Swooper
  entities/cerberus.ts the three-headed dog
  entities/claws.ts    Claws
  entities/projectiles.ts, pickups.ts   shots, shards and chests
  scenes/              Boot, Title, Game, UI (HUD + menus), Deeper (between levels), Victory
  ui/widgets.ts        buttons and panels
  art/                 all artwork, drawn in code
  audio/sfx.ts         all sound effects, synthesized in code
  audio/songs.ts       the background music, written as notes (tested)
  audio/score.ts, instruments.ts, music.ts   reading songs, the synth instruments, the player
```

## Art, sound and licenses

- **Artwork**: original, drawn in code with the canvas API (`src/art/`). No image files are bundled.
- **Sound effects and music**: original, generated at run time with the Web Audio API (`src/audio/`). No audio files are bundled.
- **Fonts**: the fonts already on your computer (Trebuchet MS / Georgia, with fallbacks).
- **Libraries**: [Phaser 3](https://phaser.io) (MIT license) for the game engine; Vite, TypeScript and Vitest (all MIT / Apache-2.0) for building and testing.

There are no third-party art or audio assets.

## What is in this version, and what is not

Implemented: start screen with name and knight customization, Easy/Normal,
two levels (the Nightmare Forest and the Crystal Caverns) built from level files,
Fireball the companion, four monster types, dream shards, chests, three forge
upgrades, thorn and crystal gates, two bosses with several phases each, healing
campfires that are also respawn points, friendly retry (including retry at the
boss), saving at the start of each level with Continue and a level picker, pause
menu, mute, victory screen, window scaling, touch controls, sound effects.

Known limits:

- No gamepad controls yet.
- The game saves at the start of each level, not in the middle of one.
- Levels are made by editing files; there is no level editor inside the game yet.
- Sound effects only, no music.
- Characters face left or right only, with simple two-frame animation.
- Monsters walk straight at you and can snag on a tree corner for a moment.
- Difficulty was tuned with automated play, not yet with real children - expect to adjust `src/config.ts` after a family play-test.
  Level 2 is meant to be a little harder than level 1.
