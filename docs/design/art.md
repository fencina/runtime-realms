# Art and scenes

A small market town, drawn in the style of 16-bit fantasy games. All artwork is original.

## Cast

| Villagers (customers) |                            | Shopkeepers (cashiers) |          |
| --------------------- | -------------------------- | ---------------------- | -------- |
| Pip                   | Mouse who carries messages | Hex                    | A cat    |
| Momo                  | Mushroom who heals         | Bram                   | A bear   |
| Rune                  | Stone guardian             | Juno                   | A rabbit |
| Echo                  | Owl wizard                 |                        |          |
| Byte                  | Frog adventurer            |                        |          |

The cast is meant to return in other episodes, in other roles.

## What the message queue scene shows

| On screen                           | Meaning                                                         |
| ----------------------------------- | --------------------------------------------------------------- |
| Customer at the gate                | Published, no confirm recorded yet                              |
| Speech bubble with dots             | The producer has not received the confirm                       |
| Customer between the ropes          | Confirmed, no delivery recorded yet                             |
| Ovals beside a stall                | The consumer's prefetch: one per message it may hold            |
| Customer on an oval                 | Delivered and not acknowledged                                  |
| Basket size                         | Number of items, which sets the processing time                 |
| Shopkeeper moving                   | Processing                                                      |
| Coin                                | One charge. Two coins mean the message was processed twice      |
| Customer leaves                     | The consumer sent its ack                                       |
| Grey stall, stars, exclamation mark | The consumer was killed, and its customer goes back to the line |
| Closed shutter                      | The consumer exited normally                                    |

Positions are inferred from application events, not measured in the broker. The scene is hidden from
assistive technology, so anything it shows must also be available as text.

## Rules

- The stage is 320 by 180 pixels and scales by whole numbers only.
- Use the palette in `pixels.ts`. Characters have a dark outline; the ground stays low in contrast.
- Villagers are drawn facing right and flipped to walk left. Shopkeepers face the reader.
- With reduced motion, nothing walks or bobs, and steps open at their final state.

## Changing the art

- `src/art/characters.ts` and `src/art/market.ts` in `apps/web` hold the drawings. Each letter is a
  palette colour and `.` is transparent.
- `src/art/sheets.ts` lists the images. They are served at `/art/<name>.png`, also by `pnpm dev`.
- `src/styles/scene.css` holds the size of each sprite. `tests/art.test.ts` checks the sheet sizes.
- To use a PNG made elsewhere, remove the sheet from `sheets.ts` and put a file with the same name and
  size in `apps/web/public/art`.
- `src/player/scene-layout.ts` decides who stands where. Its tests replay every recording and check
  that nobody overlaps or leaves the stage.
