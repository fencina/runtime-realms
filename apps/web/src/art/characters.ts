import { grid, mirror, type Grid } from './pixels.ts';

/** Villagers, seen from the side and facing right. They play the customers. 16 by 17, plus legs. */
const VILLAGERS: { name: string; boots: string; body: Grid }[] = [
  {
    // A mouse who carries messages.
    name: 'Pip',
    boots: 'N',
    body: grid(`
      ................
      ...kkk...kkk....
      ..kemek.kemek...
      ..kmmmkkkmmmk...
      ..kemekeeemekk..
      ...kkkeeeeeeeek.
      ...keeeeeekweek.
      ...keeeeeekkeeek
      ...keeeeeeeeeemk
      ...kkeeeeewwwwk.
      ....kkkkkkkkkk..
      ...krrrrrrrrrk..
      ..krkRbbbbbRk...
      ..kk.kbbbbbek...
      .....kbbbbbkk...
      .....kBbbbBk....
      .....kkkkkkk....`),
  },
  {
    // A mushroom who heals.
    name: 'Momo',
    boots: 's',
    body: grid(`
      ................
      .....kkkkkk.....
      ...kkrrrrrrkk...
      ..krrwwrrrrrrk..
      .krrrwwrrrwwrrk.
      .krrrrrrrrwwrrk.
      .kRrwrrrrrrrrrk.
      .kRRRRrrrrrrrRk.
      ..kkkkkkkkkkkk..
      ....kffffffffk..
      ....kffffkfkfk..
      ....kffffkfkfk..
      ....kfffmffffk..
      ....kkfffffffk..
      ...kwwwwwwwwk...
      ...kwwwwrwwwk...
      ....kkkkkkkk....`),
  },
  {
    // A stone guardian.
    name: 'Rune',
    boots: 'E',
    body: grid(`
      ................
      .....kkkkkkk....
      ....keeeeeeek...
      ...keetteeeeek..
      ...keteeeeeeek..
      ...keeeekkkkkk..
      ...kEeeekykykk..
      ...kEeeekkkkkk..
      ...kEEeeeeeek...
      ....kkkkkkkkk...
      ..kkeeeeeeeekk..
      .keEkeeteeekeek.
      .keEketttekkeek.
      .keEkeeteeekeek.
      .kkkkEeeeeekkkk.
      ....kEEEEEEk....
      ....kkkkkkkk....`),
  },
  {
    // An owl wizard.
    name: 'Echo',
    boots: 'o',
    body: grid(`
      ......kk........
      .....kppk.......
      .....kpppk......
      .....kppppk.....
      ....kpppppPk....
      ...kyyyyyyyyk...
      .kkppppppppppkk.
      ..kkkkkkkkkkkk..
      ....knnwwwwwnk..
      ....knnwkwwkwk..
      ....knnwkwwkook.
      ....knnnwwwnkk..
      ....kNnnnnnnk...
      ...kNNksssssk...
      ...kNNkswswsk...
      ....kkkssssk....
      ......kkkkk.....`),
  },
  {
    // A frog adventurer.
    name: 'Byte',
    boots: 'G',
    body: grid(`
      ................
      ................
      .......kkk.kkk..
      ......kwkgkwkgk.
      ......kwkgkwkgk.
      .....kgggggggggk
      ....kggggggggggk
      ....kggggggggggk
      ....kggkkkkkkkk.
      ....kGgggggggk..
      .....kkkkkkkk...
      ....kooooooook..
      ...kookyyyyykk..
      ...kookyyyygk...
      ...kokkyyyykk...
      ...kk.kOyyOk....
      ......kkkkkk....`),
  },
];

const STAND = grid(`
  .....kNk.kNk....
  .....kNk.kNk....
  .....kkk.kkk....`);
const STRIDE = grid(`
  ....kNNk.kNNk...
  ...kNNk...kNNk..
  ...kkkk...kkkk..`);
const PASS = grid(`
  ......kNNk......
  ......kNNNk.....
  ......kkkkk.....`);

const EMPTY_ROW: Grid = ['.'.repeat(16)];

/** The market's shopkeepers, seen from the front. They play the consumers. Drawn as half a body. */
const SHOPKEEPERS: { name: string; body: Grid }[] = [
  {
    // A cat.
    name: 'Hex',
    body: grid(`
      ........
      ..kk....
      .kokk...
      .komokkk
      .koooooo
      .kooOooO
      .koooooo
      .koowkoo
      .kookkoo
      .koooowm
      ..koowwk
      ...kkwww
      ...kkkkk
      ..kppwww
      .kpppwww
      .kokpwww
      .kkkpwww
      ...kkkkk`),
  },
  {
    // A bear.
    name: 'Bram',
    body: grid(`
      ........
      .kkk....
      knnnkkkk
      knmnnnnn
      .kknnnnn
      ..knnnnn
      ..knnnnn
      ..knwknn
      ..knkknn
      ..knnnss
      ..knnssk
      ...knsss
      ...kkkkk
      ..kggyyy
      .kgggyyy
      .knkgyyy
      .kkkgyyy
      ...kkkkk`),
  },
  {
    // A rabbit.
    name: 'Juno',
    body: grid(`
      ..kkk...
      ..kwwk..
      ..kwmk..
      ..kwmk..
      ..kwmkkk
      ..kwwwww
      ..kwwwww
      ..kwekww
      ..kwkkww
      ..kmwwwm
      ..kwwwwk
      ...kwwww
      ...kkkkk
      ..kbbsss
      .kbbbsss
      .kwkbsss
      .kkkbsss
      ...kkkkk`),
  },
];

/** Walk cycle: stand, stride, pass, stride. */
export const villagerFrames = VILLAGERS.map(({ body, boots }) =>
  [STAND, STRIDE, PASS, STRIDE].map((legs, frame) => {
    const shod = legs.map((row) => row.replaceAll('N', boots));
    // The body dips as the legs spread.
    return frame % 2 === 0 ? [...body, ...shod] : [...EMPTY_ROW, ...body.slice(0, 16), ...shod];
  }),
);

export const shopkeeperFrames = SHOPKEEPERS.map(({ body }) => {
  const front = mirror(body);
  return [front, [...EMPTY_ROW, ...front.slice(0, -1)]];
});
