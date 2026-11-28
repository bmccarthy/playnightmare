# Use your own drawings

Every character in Nightmare is drawn by the code, but you can swap any of them
for a picture of your own, for example a scanned or photographed drawing.

1. Save the picture as a PNG with a **transparent background** in this folder.
   Around 200 to 400 pixels tall is plenty. The game shrinks it to fit.
2. List it in `overrides.json` next to this file:

   ```json
   {
     "fireball": "fireball.png",
     "gloomling": "my-monster.png"
   }
   ```

3. Reload the game.

To go back to the built-in art, remove the line (an empty file is `{}`).

## What can be replaced

| Name in `overrides.json` | What it replaces            | Draw it...                               |
| ------------------------ | --------------------------- | ---------------------------------------- |
| `knight`                 | The knight                  | standing, facing right, without a sword  |
| `fireball`               | Fireball the dragon         | facing right                             |
| `gloomling`              | The small pouncing monster  | facing right                             |
| `spitbloom`              | The spitting plant monster  | facing forward, roots at the bottom      |
| `dog`                    | The whole three-headed dog  | facing forward, pink head on the left, blue in the middle, green on the right |
| `shard`                  | Dream shards                |                                          |
| `chest`                  | Treasure chests             |                                          |
| `tree`                   | Every forest tree           | trunk at the bottom                      |
| `mushroom`               | Glowing mushrooms           |                                          |

Notes:

- The sword is always drawn by the game, so the three sword upgrades still show.
- A custom knight ignores the armor and hair choices on the start screen.
- Custom pictures do not animate (no walking legs or flapping wings), but they
  still move, bounce and flash when hit.
- File names may use letters, numbers, spaces, dashes and dots, and must end in
  `.png`, `.jpg` or `.webp`.
