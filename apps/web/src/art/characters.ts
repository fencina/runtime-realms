import { Canvas, grid, mirror, type Grid } from './pixels.ts';

/**
 * Adventurers, seen from the side and facing right. They play the customers. Each one is a head, an
 * outfit and shared legs, stacked in a 16 by 24 body, with room around it for what they carry.
 */
interface Adventurer {
  /** The class, as in a role-playing game. */
  role: string;
  head: Grid;
  outfit: Grid;
  boots: string;
  /** Carried behind the body. Drawn on the whole frame. */
  gear: (canvas: Canvas) => void;
}

export const ADVENTURER = { width: 24, height: 30 };
const BODY = { x: 4, y: 6 };

/** Colours an outfit: `c` and `C` are the cloth and its shade, `i` the trim. */
const dye = (outfit: Grid, cloth: string, shade: string, trim: string, hand = 'f'): Grid => {
  const colors: Record<string, string> = { c: cloth, C: shade, i: trim, h: hand };
  return outfit.map((row) => [...row].map((char) => colors[char] ?? char).join(''));
};

const cut = (drawing: string): Grid => drawing.trim().split(/\s+/);

const ROBE = cut(`
  ....kccccccck...
  ...kccciicccck..
  ..kccCkciicccck.
  ..kcCkcciiccCck.
  ..kcCkcciiccCkk.
  ..khhkcciiccCk..
  ...kkccciiccCk..
  ...kccCciiccCck.
  ..kccCcciicCcck.
  ..kkkkkkkkkkkkk.`);

const TUNIC = cut(`
  ....kccccccck...
  ...kcccccccick..
  ..kccCkcccicck..
  ..kcCkcccicccck.
  ..kcCkccicccCkk.
  ..khhkcicccCk...
  ...kkNNNNyNNk...
  ....kcccccccck..
  ....kcCccCccCk..
  ....kkkkkkkkkk..`);

const PLATE = cut(`
  ...kkkllllllkk..
  ..kllekllllekek.
  ..kleekllllekkk.
  ..kkkkkclcclek..
  ..kleEkclcclek..
  ..kllEkccccCek..
  ...kkkNNNyNNk...
  ....kcckllkcck..
  ....kcCkleKcCk..
  ....kkkkkkkkkk..`).map((row) => row.replace('K', 'k'));

const ADVENTURERS: Adventurer[] = [
  {
    role: 'Knight',
    boots: 'E',
    head: grid(`
      ..kkkk..........
      .krrrrkkkkkk....
      .kRrrrkllllek...
      ..kRrkllllllek..
      ..kRkelllllllk..
      ..kkkelllkkkkkk.
      ...keellkkykkyk.
      ...keellkkkkkkk.
      ...kEeelllklklk.
      ....kEeellllek..
      .....kkkkkkkk...`),
    outfit: dye(PLATE, 'r', 'R', 'y'),
    gear: (canvas) => {
      // A sword on the back.
      for (let i = 0; i < 12; i++) {
        canvas.rect(3 + Math.floor(i / 3), 13 + i, 3, 1, 'k');
        canvas.set(4 + Math.floor(i / 3), 13 + i, i > 2 ? 'l' : 'y');
      }
      canvas.rect(1, 16, 7, 1, 'y');
    },
  },
  {
    role: 'Dark wizard',
    boots: 'P',
    head: grid(`
      .....kkkkk......
      ....kpppppkk....
      ...kpppppppPk...
      ..kppppppppppk..
      ..kppPPPPPPPpk..
      ..kpPkkkkkkkPk..
      ..kpPkffkffkPk..
      ..kpPkafkffkPk..
      ..kpPkwwwwwkPk..
      ..kppPkwwwwkk...
      ...kkkkkwwkk....`),
    outfit: dye(ROBE, 'p', 'P', 'd'),
    gear: (canvas) => staff(canvas, 'r', 'm'),
  },
  {
    role: 'Priest',
    boots: 's',
    head: grid(`
      .....kkkkkk.....
      ....kwwwbwwk....
      ....kwwbbbwk....
      ...kwwwwbwwsk...
      ...kbbbbbbbbk...
      ...kYyyffyffk...
      ...kYyffkffkk...
      ...kYyffkffkk...
      ...kYyafffffk...
      ..kYyykaffffk...
      ..kYyykkkkkk....`),
    outfit: dye(ROBE, 'w', 's', 'b'),
    gear: (canvas) => staff(canvas, 'y', 'w'),
  },
  {
    role: 'Archer',
    boots: 'N',
    head: grid(`
      .kkk............
      .krrkkkkkkk.....
      ..krrgggggkk....
      ...krggggggggkk.
      ...kGGGGGGGGGGGk
      ...koooffoffkkk.
      ...kooffkffkk...
      ...kOoffkffkk...
      ...kOoafffffk...
      ..kOokkaffffk...
      ..kok..kkkkk....`),
    outfit: dye(TUNIC, 'g', 'G', 'n'),
    gear: (canvas) => {
      // A bow across the back.
      const bend = [4, 3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 4];
      bend.forEach((x, i) => {
        canvas.rect(x, 11 + i, 4, 1, 'k');
        canvas.rect(x + 1, 11 + i, 2, 1, i > 6 && i < 9 ? 'y' : 'o');
      });
    },
  },
  {
    role: 'Lancer',
    boots: 'B',
    head: grid(`
      ......kkkkk.....
      ....kkbbbbbk....
      ..kkkbbbbbbbk...
      .kwwkbbbbbbbbk..
      .klwwkbbbyyyyk..
      ..klwkBBkkkkkk..
      ...kkkBfkffkk...
      ....klkfkffkk...
      ...klwkafffffk..
      ..klwwkkaffffk..
      ..klwk.kkkkkk...`),
    outfit: dye(PLATE, 'b', 'B', 'y'),
    gear: (canvas) => {
      // A lance held upright, taller than its owner.
      canvas.rect(2, 7, 3, 21, 'k');
      canvas.rect(3, 7, 1, 20, 'n');
      canvas.rect(1, 1, 5, 7, 'k');
      canvas.rect(2, 2, 3, 5, 'l');
      canvas.rect(3, 0, 1, 2, 'k');
      canvas.set(3, 1, 'l');
      canvas.rect(4, 3, 1, 4, 'e');
      canvas.rect(2, 7, 3, 1, 'r');
    },
  },
  {
    role: 'Monk',
    boots: 'Q',
    head: grid(`
      ......kkk.......
      .....kNNNk......
      ......kkkkk.....
      ....kkqqqqqk....
      ...kqqqqqqqqk...
      .kkkrrrrrrrrk...
      krrkRqqkqqkqk...
      .kkrkqqkqqkqk...
      ..kkkQqqqqqqk...
      ....kkQqqqqk....
      .....kkkkkkk....`),
    outfit: dye(TUNIC, 'o', 'O', 'y', 'q'),
    gear: () => undefined,
  },
  {
    role: 'Chemist',
    boots: 'N',
    head: grid(`
      ................
      .....kkkkkkk....
      ...kktttttttk...
      ..kttttttttttk..
      ..kNNNkkkNkkkk..
      ..kTtkyykNkyyk..
      ..kTttkkffkkkk..
      ..kTtffkffkfk...
      ..kTtaffffffk...
      ..kTTkkaffffk...
      ...kk..kkkkk....`),
    outfit: dye(ROBE, 's', '3', 't', 'n'),
    gear: (canvas) => {
      // A satchel with flasks sticking out.
      canvas.rect(1, 16, 7, 9, 'k');
      canvas.rect(2, 19, 5, 5, 'n');
      canvas.rect(2, 19, 5, 1, 'O');
      canvas.rect(2, 15, 2, 4, 't');
      canvas.rect(5, 16, 2, 3, 'm');
      canvas.rect(2, 14, 2, 1, 'k');
      canvas.rect(5, 15, 2, 1, 'k');
    },
  },
  {
    role: 'Thief',
    boots: 'd',
    head: grid(`
      ................
      .....kkkkkk.....
      ....kvvvvvvkk...
      ...kvvvvvvvvvk..
      .kkkVVVVVVVVVk..
      kvvkNnffnffkk...
      .kkkNffkffkk....
      ..kkNffkffkk....
      ...kRrrrrrrk....
      ..kRrrrrrrrk....
      ...kkkkkkkk.....`),
    outfit: dye(TUNIC, 'v', 'V', 'e'),
    gear: (canvas) => {
      // A dagger at the hip.
      canvas.rect(3, 22, 6, 3, 'k');
      canvas.rect(3, 23, 4, 1, 'l');
      canvas.set(7, 23, 'y');
    },
  },
  {
    role: 'Bard',
    boots: 'M',
    head: grid(`
      .kkkk...........
      kwwwwkkkkkk.....
      .kkwwkmmmmmkk...
      ...kkmmmmmmmmk..
      ..kMMMMMMMMMMMk.
      .kkkkkkkkkkkkkk.
      ...kYyffkffkk...
      ...kYyffkffkk...
      ...kYyafffffk...
      ....kYkaffffk...
      .....kkkkkkk....`),
    outfit: dye(TUNIC, 'm', 'M', 'w'),
    gear: (canvas) => {
      // A lute on the back.
      canvas.rect(0, 17, 8, 8, 'k');
      canvas.rect(1, 18, 6, 6, 'o');
      canvas.rect(3, 20, 2, 2, 'k');
      canvas.rect(2, 9, 3, 9, 'k');
      canvas.rect(3, 10, 1, 9, 'n');
    },
  },
  {
    role: 'Beastmaster',
    boots: 'N',
    head: grid(`
      ...kk....kk.....
      ..knnk..knnk....
      ..knNnkknNnk....
      ..knnnnnnnnnkk..
      ..knnnknnnknnnk.
      ..kNnnnnnnnnnkk.
      ..kNwkwkwkwkk...
      ..kNnqqkqqkk....
      ..kNnqqkqqqk....
      ..kNkQqqqqk.....
      ...kkkkkkkk.....`),
    outfit: dye(TUNIC, 'n', 'N', 'w', 'q'),
    gear: (canvas) => {
      // A club over the shoulder.
      canvas.rect(0, 8, 6, 10, 'k');
      canvas.rect(1, 9, 4, 8, 'O');
      canvas.rect(1, 9, 1, 8, 'o');
      canvas.rect(2, 18, 3, 8, 'k');
      canvas.rect(3, 17, 1, 8, 'N');
    },
  },
];

function staff(canvas: Canvas, gem: string, shine: string): void {
  canvas.rect(2, 9, 3, 19, 'k');
  canvas.rect(3, 9, 1, 18, 'n');
  canvas.rect(1, 3, 5, 7, 'k');
  canvas.rect(0, 4, 7, 5, 'k');
  canvas.rect(1, 4, 5, 5, 'y');
  canvas.rect(2, 4, 3, 5, gem);
  canvas.rect(2, 5, 1, 2, shine);
}

const STAND = cut(`
  .....kNk.kNk....
  .....kNk.kNk....
  .....kkk.kkk....`);
const STRIDE = cut(`
  ....kNNk.kNNk...
  ...kNNk...kNNk..
  ...kkkk...kkkk..`);
const PASS = cut(`
  ......kNNk......
  ......kNNNk.....
  ......kkkkk.....`);

/** Walk cycle: stand, stride, pass, stride. The body dips as the legs spread. */
export const adventurerFrames = ADVENTURERS.map(({ head, outfit, boots, gear }) =>
  [STAND, STRIDE, PASS, STRIDE].map((legs, frame) => {
    const dip = frame % 2;
    const canvas = new Canvas(ADVENTURER.width, ADVENTURER.height);
    gear(canvas);
    canvas.draw(
      legs.map((row) => row.replaceAll('N', boots)),
      BODY.x,
      BODY.y + head.length + outfit.length,
    );
    canvas.draw(outfit, BODY.x, BODY.y + head.length + dip);
    canvas.draw(head, BODY.x, BODY.y + dip);
    return canvas.toGrid();
  }),
);

/** Friendly monsters who run the shops, seen from the front. They play the consumers. Half a body. */
const MONSTERS: { kind: string; body: Grid }[] = [
  {
    kind: 'Goblin',
    body: grid(`
      ...........
      ......kkkkk
      .....kggggg
      ....kgggggg
      kkk.kgggggg
      kgGkkgGGggg
      .kgmggkkGgg
      ..kggkyykgg
      ..kkgkykkgG
      ....kGkkggG
      ....kgggggG
      ....kgkkkkk
      ....kGkwkkk
      .....kGkkkk
      .....kkGGGG
      ...kknnkkkk
      ..knnnnyyww
      ..kNnnnyyww
      .kggNnnnyyy
      .kggkNnnnnn
      .kkkkkkkkkk`),
  },
  {
    kind: 'Dragon',
    body: grid(`
      ..kk.......
      ..kwk......
      ..kswk.....
      ...kswkkkkk
      ....kkrrrrr
      ....krrrrrr
      ..kkrrrrrrr
      .krkrkkkrrr
      .kRrrkykrrr
      ..kRrkykrrr
      ...krrrroor
      ...kroooooo
      ...kRokoooo
      ....koooooo
      ....kkwkkwk
      ...krrkkkkk
      ..krrrryyyy
      ..kRrrrooyy
      .krrRrryyyy
      .kwwkRrooyy
      .kkkkkkkkkk`),
  },
  {
    kind: 'Mimic',
    body: grid(`
      ...........
      ...kkkkkkkk
      ..kOnnnnnyy
      .kyOnnnnnyy
      .kyOnnnnnyy
      .kyONNNNNyy
      .kyyyyyyyyy
      .kkkkkkkkkk
      .kPPPPPPPPP
      .kPkkkPPPPd
      .kPkyykPPPd
      .kPkykkPPPd
      .kPPkkPPPPd
      .kwkPwkPwkP
      .kwwkwwkwwk
      .kyyyyyyyyy
      .kyOnnnnkyy
      .kyOnnnnkyk
      .kyOnnnnkyy
      .kyONNNNNkk
      .kkkkkkkkkk`),
  },
];

/** At rest, and leaning down to scan an item. */
export const monsterFrames = MONSTERS.map(({ body }) => {
  const front = mirror(body);
  return [front, ['.'.repeat(22), ...front.slice(0, -1)]];
});
