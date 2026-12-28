/**
 * The planter stands a tree clear of a wall with its trunk, not with its crown: of 1,400 trees the branches came out of the bricks in the rooms behind.
 * What a gardener would have cut back is cut here. Each pair is a tree (steps from the one before) and the share of its width that ends before the wall,
 * in twentieths, both in base 36. Made by tools/city/trim-crowns.mjs from the footprints of the houses with rooms.
 */
const CUT =
  '89d f 3 8 1 8 mg f 4 8 kf 8 1 f 1 f 3 8 1 e 29k f 181 8 1 d 2 8 m2 8 2 a lw d 3 h 2 f 13 8 1 b li b 11 i kp e 1g 8 1 e kk a 1d 9 3 8 1 8 kn 8 1 9 1 8 1 a 1 g 1 j 1 e a b ' +
  'h f 1 8 1 9 1 8 le i 1 8 b d 1 8 4 8 1 8 4 j 6 i d a 1 b 1 8 1 f 1 d l4 8 2 9 6 f 4 h 9 8 3 8 1 8 2 c 1 f 6 8 1 9 5 8 1 h 1 a 2 b g3 b 1 h 1 h 6 j 2 8 3 8 3x f 1 f 1 8 1 ' +
  '8 1 8 1 b 8 8 2 g 3 b 1 8 2 8 8 8 1 8 1 e 1 b 1 c 2 8 2 a 3 i 1 8 4 i 1 c 1 8 ez 8 2 d 7 f 3y h 3 c 1 i 1 8 1 f 1 9 1 f 8 8 2 9 1 f 1 8 1 8 1 e 1 d 3 8 b e 2 h 1 8 2 9 1 ' +
  '8 1 8 3 9 2 8 1 8 3 8 3 8 1 e 6 a fd 8 1 b 3e i 1 e 1 d 1 k 7 8 1 f 2 a 2 8 1 8 1 j 1 a 1 8 1 j a h 1 a 1 e 2 8 2 d 1 8 2 d 1 8 1 e 1 8 1 8 1 e 4 a 1 h 4 9 i9 8 2 b 11 8 ' +
  '1 8 1 d 1 8 7 8 6 g 1 8 1 i 2 8 1 8 1 8 2 a 2 8 3 8 1 c 2 b 1 8 2 c 1 8 2 8 1 8 1 i 9 9 54 c 5k g 4 i 1 8 1 8 1 8 1 8 2 8 1 8 h i 1 h 1 8 1 8 1 f 1 8 1 8 1 d 7y 8 3 g 1 8 ' +
  '1 e 6 e 1 8 1 e 1 f 1 9 9 8 1 b 2 c 1 8 2 9 1 d 2 8 2 f 1 8 6 h 4 i 50 8 3 i 4 e 62 b 1 a 1 j 1 8 1 8 2 8 1 8 1 d 1 8 4 8 3 8 1 8 2 8 1 8 5 8 1 i 1 8 7n d 1 e 2 8 1 8 3 f ' +
  '1 a 1 d 1 d 5 e 3 9 1 d 1 8 3 h h c au 9 5 j 1 8 4 f 5 8 1 8 1 f 2 9 1 8 1 j 3 9 f f 3 g f j 4j i 1k 8 3 8 1 8 1 f 1 8 m g 4 e 3 g ag c 5 h 3 g 4 i 4 8 2 8 1 8 1 a 1 c 1 ' +
  '8 1 f 2 8 1 i 4 8 2 j 2 i 4o h 8 e k d w 8 1 8 2 b 3 a 1 8 1 g 1 8 1 8 1 e k g 1 h 4k 8 2 c 5f h 7 f 2 c 2 b 1 g 1 j 1 8 2 d 1 9 1 g 2 9 1 g 1 e 2 c 5 h 31 8 1 f 1 e 1 a ' +
  '1 h 1 8 1 8 1 8 1 j 38 i 1 8 1 8 3 8 9 8 1 e 1 9 1 9 2 i a c 52 j 5x c 1 d 2 f 1 f 2 e 5 i d h 4 i 3 f 5v 8 1 a 2 b 1 8 1 8 1 e 1 d 4 c 1 h 1 d 1 b 2 e 1 8 1 8 1 d 1 9 3 ' +
  'a 9 9 5m 9 1 e 3 f 1 k 1 b 3y e 17 d 8 i 1 d 2 k 1 8 5 e 6 d 35 8 1 8 3v e 5 c 2 a 1 e 1 g 2 8 3 8 1 g 5 9 3 f 5y b 7 c 2 k 2 j 3u d t b 3 f 1 d b 8 1 8 4 j 8 h 8 j t i ' +
  '17 a 1 e 1 a 4h 8 1 8 1 d 1 e 5l a e a 2 i 3 f 29 d 1 j 2 8 h j 1 k 2 i 3 8 1 a 2 8 3 g i i 1 8 1 8 1 j 3 j 2 h 1 k o d 4 9 1 8 3 a 8 c 1f 8 3h 8 1 i 4 c 8 8 1 a 1 a 1 8 ' +
  '1 i 1 g 1 a g 8 5 8 7 8 1 8 1 8 1 8 54 8 1 f 7 9 1 8 1 a 2z f 4 h 1 i 1 h i 8 1 8 2 8 1 g 1 9 1 g 1 d 2 d 1 8 2 a 9 a 1 j 2 d 2 g 2 h 2 9 1 d 1 8 1 8 1 a 2 f 1 8 23 8 x 8 ' +
  '2 a 2 8 1 8 2v d 2 8 5 f 1 c 4 8 1 8 3 8 1 e 6 a 2 8 1 8 3 8 1 8 1 8 2 8 5 j 3 8 5 9 1 f 2 a b 8 1 c 1 8 5r j 2 c 1 b 2d i 3 j k k 4 9 1 k 1 d b k c h c 8 4 g 1 k 1 8 1 8 ' +
  '1 i 2 8 1 f 2 d 3 f 2 d t h 1i e 1 f 14 8 4 8 2 8 3o 8 1 8 1 b 1 8 2 8 5 8 1 c 1 8 1 8 2 9 1 8 4 d 2 8 1 8 1 b 1 d 1 8 1 8 2 d 1 8 1 8 1 8 7t i 2 e 1 g 3 j 2 a 3 8 4 8 8 ' +
  'i 2 8 2 8 7 8 2 d 1 f 1 8 1 g 1 g 1 8 3 8 6 h 1 e 5 h 1 d 8 9 6 a 4 e 1 g 1i h 1 8 15 8 4 e 1 8 5 8 4 f 2u 8 1 f 1 8 1 e 1 b 2 k 4 j 1 8 1 8 1 8 1 8 5 b 1 9 2 a 1 9 1 d 5 ' +
  '8 1 8 2 g 1 8 1 e 1 d 1 8 6d 8 1 8 1r g i g 2 j 2 e 1 h 2 i 4 k 3 c 2 9 1 9 a f 6 c 1 c 2 8 1 g 1 d 1 9 1 8 3 i l j 3 a c e 1 9 1 h 2 e 2 c 3 f 2h b 1 b 2 9 2 h 1 i 2e 8 ' +
  '1 j 1 8 2 8 6 8 1 9 7 9 2 8 1 c 2 9 1 c 2 8 3 8 1 f 1 e 1 8 5r 8 3 8 1 8 1 8 2 g 2 a 1a i 1 g 2 k b j 3 c 4 i 2 h 2 i 1 d 7 8 1 i 2 k 1 k 1 g 1 j 1 f 2 d 1 h 1 f 1 f 2 8 ' +
  '1 8 5 8 1 8 1 h 2 f 1 c 1 f 2 g 6 j 6 e 4 c 2 e 2 h 1 i 1 d 3 f c j 1 g 2o b 1 9 1 8 2 8 1 c 1 8 1 8 2i f 2 d f 8 1 i 1 8 2 9 1 8 1 8 1 8 1 8 4 a 50 c q h 3 i 3 8 3 e 1 g ' +
  '5 g b c 2 h 3 g 7 h 4 e 1 8 1 8 1 d 1 h 4 j 1 h 2 a 1 g 1 h 2 9 1 k 3 a 1 f 4 h 4 8 1 b 1 i 1 f 1 i 2 j o i 1g a 22 8 2 8 1 d 1y 8 1 b 1 h 2 8 g 8 4 f 1 f 3 e 7e j 5 f 6 ' +
  'i 2 h 1 h 2 j 1 i q h 1 g 3 i 1 j 3 8 2 h 1 g 1 9 1 e 2 f 1 e 1 8 3 g 2 h 1 a 1 g 1 b d 8 1 b 4 g 1 h 1 h 1b 8 1 8 2 8 22 b 1 8 1 8 3 8 2p j 5t j x a f g 1 h g i 6 k 2 e ' +
  '1 j 1 h 7 k 1 j 7 g 5 j 3 8 2 h 3 h 7 f 2 j 7 8 1 8 h j 1 i 2 h t b 1 e 1 g 46 j 6t 8 5 8 2 j 1 g 1h j 3 g 1 i 1 a 1 j 2 e 1 h 1 h 1 j 3 g 4 e 1 g 5 j 4 g 2 h 3 h 4 h 2 k ' +
  '5 8 6 c 1 h 2 9 1 8 3 g 1 j 1 8 1 c 1 b 4 8 1 e 1 8 1 9 1 8 1 j 1h h 3 d b6 d f j 1 f 6 i 3 e 6 g 1 g 1 g s 9 1 8 3 j 2 h 2 g 9 8 3 j 2 c 3 d 7 b e g 1 d 1 8 1 g 1 9 1 d ' +
  '1 h 2 h 1 d 1 8 1 h 1 g 1 8 1 i 1 f 2 h 1 f 1 g 1 e 1 e g g 1c i 1 8 b8 e 1 h 1 8 1 8 1 8 1 e 10 8 1 8 1 8 1 d 1 8 1 c 1 8 1 j 1 g 2 d 9 i 1 j 4 i 2 e 2 j 1 k 3 8 2 i 1 i ' +
  '1 f 3 k a d 1 b 1 g 1 g 1 d 3 b 1 b 3 g 1 c 2 c 1 i 1r h 2 j 2 i 3 g 1 i 1 g 1 d 1 g p 8 1 8 1 8 aa c 1 i 1 d 1 f 1 g 4 8 1 8 1 g 1 f 1 d 4 8 2 b i c 1 h 4 8 1 8 1 8 1 8 ' +
  '2 8 a k 4 8 4 e 5 c 1 e 6 c 3 h 2 h 1 8 4 8 1 f 1 g 1 8 1 j 3 i 1 h 5 8 1 8 2 j 1 j 4 d 1 h 1 j 4 g 1 f 2 h 2 h 4 h 2 g 10 8 1 8 1 e 1 8 3 d 1 h 1 h c4 g 4 a 1 c 1 8 1 8 ' +
  '1 j 1 i 1 9 2 a 1 b 1 d 1 8 2 9 n b 1 8 1 f 1 b 3 h 3 8 1 8 3 j 2 d g 8 1 a 1 8 1 8 1 g 4 c 1 8 2 8 1 c 1 8 1 8 2 f 1 a 4 8 1 g 1 c 1 b 1 8 6 i 2 f 3 h 2 f 1 f 2 8 1 9 t ' +
  'a 1 8 1 i 2 g 1 d 1 h 1 e 2 i 1 h 2 e 12 8 2 c 2 b 1 c 2 8 d0 h 2 g 2 e 1 h 2 8 1 8 1 8 1 8 1 d 1 8 1 b 3 e q a 1 9 6 i 2 i 2 g 2 8 h g 4 f 1 9 4 b 1 8 4 8 1 h 1 i 1 c 4 ' +
  'i 1 k 1 i 2 j 5 g 1 h 1 h 1 f 2 e 1 b r g cw d 2 8 2 j 1 h 2 i 1 e 3 8 1 8 1 a 1 8 1 8 4 8 s i 1 f 1 f 4 h 4 e 1 c 2 c 3 j 8 8 1 b 2 c 1 8 1 8 1 8 1 8 1 8 1 8 2 k 3 c 4 k ' +
  'e a 6 k 1 8 1 9 1 d 1 h 1 h co k 3 8 1 8 s g 1 g 2 i 1 c 1 b a c 1 e d 8 2 8 1 a 1 f 1 h 1 8 4 8 1 i 4 j 1 f 2 b 4 c 6 a 1 a 2 d 1 f 1 f 2 f 6 e 1 c du 8 u 8 1 j 6 g i 8 ' +
  '1 a 1 g 1 8 2 g 3 8 2 f 1 8 1 8 4 g 4 j 7 8 1 a 5 c 2 j 1 c 1 a 1 b f1 9 7 a 1 b 1 8 2 a g d 1 8 1 8 1 j 6 j gf 8 1 b 1 8 3 8 2 8 3 8 1h j 2 8 em 8 1 8 1 9 1 h 1 8 1 j 1 ' +
  'i 8 8 2 9 1 h 3 i 2 i 2 8 4 i 1q i e2 8 1 8 1 j 1 a 1 8 1 k id b 4 8 2 8 1 8 gm 8 6 8 1 8 1 8 4 9 1 8 2 b 2 f 1 b 5 e 2 j 1 b b k 1 8 8 9 fm 8 2 8 3 8 1 8 1 b 2 a 3 9 3 9 ' +
  '2 i 9 8 3 d 1 8 1 8 2 c 6 8 5j 8 1 8 am g 1 a 2 9 1 f 1 8 1 h 1 8 1 8 8 c g e 1 i 1 i 1 k 8 i 2 d 1 k 3 8 3 a 1 8 3 8 2 9 52 8 2 g 2 8 al 9 14 g 5t 8 2 8 5 8 b9 j 1 h 4 j ' +
  '1 d 1 b 3 j 5z 8 3 8 1 8 1 8 4 8 1 9 az k 7 d 8 i 61 8 1 8 1 8 1 f 3 8 4 8 bd h g e 5m 8 5 8 1 i 7 8 1 8 1 c cj 8 5 8 1 j 2 g 2 i 5n 8 3 8 1 a 1 8 1 c 1 b 2 8 2 8 1 8 4 8 ' +
  'ck d 1 h 1 h 6j 8 1 8 1 8 1 8 2 a 3 8 2 8 4 d jj f 3 e 1 8 2 8 1 i 1 c 2 e 2 e 1 d hs a 3 8 2 j 1 f at 8 1 f 7v f 34g h 1 9 10d 8 1 i 2mv h 2 b i2 f eb j 1 f 1 e 1 c 3 h ' +
  '1 h 2td f 3 h';

const TREES = 66980;
/** Rows of eight, as they lie in instances.bin. Another list of trees than the one that was measured stays as it is. */
export function trimCrowns(rows: Float32Array, trees: number): void {
  if (trees !== TREES) return;
  const cut = CUT.split(' ');
  for (let k = 0, row = 0; k + 1 < cut.length; k += 2) {
    row += parseInt(cut[k], 36);
    rows[row * 8 + 4] *= parseInt(cut[k + 1], 36) / 20;
  }
}
