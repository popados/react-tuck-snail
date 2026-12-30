import { carveH, carveV, room } from '@/games/engine/world'
import { GROUND, MOSS, THORN, WATER } from '@/games/engine/pixels'

// The long way round: the 3 x 3 crow map from tuck-snail-3x3-crow-raven.html
// (the snake route). Every room is 45 x 40 tiles (1440 x 1280 px on screen),
// seen through the shared 900 x 700 viewport. Rooms are listed row by row, top
// left first; theme picks the look (engine/tiles.js) and amb how bright it is.
export const THE_LONG_WAY_ROUND = {
  slug: 'the-long-way-round',
  title: 'The long way round',
  card: 'nine garden rooms, one winding route. a crow has the golden shell. pick up a new trick in each part.',
  page: 'a crow took pip’s golden shell. wind up through nine rooms. the game waits whenever you pause.',
  thumb: '/games/the-long-way-round-thumb.png',
  winTitle: 'Shell back',
  map: {
    id: 'long-way',
    name: 'the long way round',
    intro:
      'a crow took pip’s golden shell to the top of the garden. start in the root cellar, wind up through nine rooms, and pick up a new trick in each part.',
    cols: 3,
    rows: 3,
    goal: 'shell',
    abilities: { roll: true },
    tricks: ['hook', 'vial', 'cap'],
    moonbeams: false,
    rooms: [
      { label: 'A1', name: 'Rain gutter', theme: 3, amb: 0.97, blurb: 'a heart pod over thorns' },
      { label: 'B1', name: 'Sunflower', theme: 3, amb: 0.97, blurb: 'crawl the ceiling' },
      { label: 'C1', name: 'Crow’s nest', theme: 3, amb: 0.9, blurb: 'win back the shell' },
      { label: 'A2', name: 'Rain barrel', theme: 4, amb: 0.8, blurb: 'float up with a bottle cap' },
      {
        label: 'B2',
        name: 'Leaf litter',
        theme: 4,
        amb: 0.85,
        blurb: 'roll through the cracked wall',
      },
      { label: 'C2', name: 'Fern bed', theme: 4, amb: 0.85, blurb: 'hop the thorny ferns' },
      { label: 'A3', name: 'Root cellar', theme: 5, amb: 0.5, blurb: 'start here' },
      { label: 'B3', name: 'Drain pipe', theme: 5, amb: 0.45, blurb: 'earn slime grip' },
      {
        label: 'C3',
        name: 'Beetle tunnels',
        theme: 5,
        amb: 0.4,
        blurb: 'the dew vial, and the acorn hook',
      },
    ],
    build: buildLongWay,
  },
}

/* Route: A3 → B3 → C3, up to C2 → B2 → A2, up to A1 → B1 → C1. Ledges, steps
   and a few walls differ from the mockup so every jump fits Pip's hop (about 3
   tiles up, 3 across) and nothing seals a room shut. */
function buildLongWay(w) {
  const rm = (r, c) => room(w, r * 3 + c)
  for (let i = 0; i < 9; i++) room(w, i).borders()
  const [A1, B1, C1] = [rm(0, 0), rm(0, 1), rm(0, 2)]
  const [A2, B2, C2] = [rm(1, 0), rm(1, 1), rm(1, 2)]
  const [A3, B3, C3] = [rm(2, 0), rm(2, 1), rm(2, 2)]

  // A3 · root cellar: start, a save, one ant
  A3.rect(2, 34, 41, 4, GROUND)
  A3.rect(14, 2, 2, 10, GROUND)
  A3.rect(30, 2, 2, 8, GROUND)
  A3.rect(20, 33, 2, 1, THORN)
  A3.plat(15, 31, 4)
  A3.plat(21, 28, 4)
  A3.start(5, 33)
  A3.save(10, 33)
  A3.ant(32, 33)
  A3.sign(7, 33, 'arrows to crawl · space to hop, hold it to hop higher · x to roll')
  A3.dew([16, 30], [22, 27], [30, 33], [38, 33])

  // B3 · drain pipe: a puddle to hop, slime grip, then a moss wall up
  B3.rect(2, 34, 41, 4, GROUND)
  B3.rect(14, 34, 12, 2, WATER)
  B3.plat(17, 33, 2)
  B3.plat(22, 33, 2)
  B3.rect(39, 14, 4, 20, MOSS)
  B3.plat(28, 27, 5)
  B3.pickup('grip', 31, 33)
  B3.ant(8, 33)
  B3.ant(35, 33)
  B3.sign(36, 33, 'hold toward moss to climb it')
  B3.dew([11, 33], [20, 31], [30, 26], [40, 13])

  // C3 · beetle tunnels: platforms over thorns, the dew vial, moss up
  C3.rect(2, 34, 41, 4, GROUND)
  C3.rect(2, 14, 12, 2, GROUND)
  C3.rect(41, 2, 2, 32, MOSS)
  C3.rect(14, 33, 26, 1, THORN)
  C3.plat(16, 20, 5)
  C3.plat(24, 24, 5)
  C3.plat(31, 21, 5)
  // a way back up for anyone who drops under the shelf
  C3.plat(3, 30, 4)
  C3.plat(8, 27, 4)
  C3.plat(3, 24, 4)
  C3.plat(8, 21, 4)
  C3.plat(14, 18, 2)
  C3.pickup('vial', 33, 20)
  // the acorn in the back left corner, under the shelf: the grappling hook
  C3.pickup('hook', 3, 33)
  C3.sign(9, 13, 'something glints in the corner down below')
  C3.sign(35, 20, 'climb the moss up')
  C3.dew([8, 13], [18, 19], [26, 23])

  // C2 · fern bed: in from below, thorny ferns, out to the left
  C2.rect(2, 34, 41, 4, GROUND)
  C2.rect(41, 28, 2, 10, MOSS)
  C2.rect(13, 33, 8, 1, THORN)
  C2.plat(21, 31, 3)
  C2.plat(16, 28, 4)
  C2.plat(10, 30, 3)
  C2.save(30, 33)
  C2.ant(6, 33)
  C2.dew([22, 30], [17, 27], [11, 29], [24, 33])

  // B2 · leaf litter: a mound, then roll through the cracked wall into A2
  B2.rect(2, 34, 41, 4, GROUND)
  B2.rect(17, 31, 10, 3, GROUND)
  B2.rect(19, 29, 6, 2, GROUND)
  B2.rect(31, 33, 2, 1, THORN)
  B2.plat(29, 28, 5)
  B2.plat(8, 26, 5)
  B2.ant(12, 33)
  B2.ant(38, 33)
  B2.sign(5, 33, 'roll into the cracked wall to break it')
  B2.dew([10, 25], [31, 27], [40, 33], [14, 33])

  // A2 · rain barrel: in at the bottom, float up with the bottle cap. The
  // barrel runs the full height of the room, with a gap at the bottom of its
  // wall so Pip can always walk back out.
  A2.rect(2, 34, 41, 4, GROUND)
  A2.rect(2, 0, 9, 34, WATER)
  A2.rect(11, 2, 1, 30, GROUND)
  A2.pickup('cap', 30, 33)
  A2.ant(34, 33)
  A2.sign(15, 33, 'float up the barrel with the bottle cap')
  A2.dew([6, 20], [6, 6], [25, 33], [38, 33])

  // A1 · rain gutter: out of the puddle, over the thorns
  A1.rect(2, 34, 41, 4, GROUND)
  A1.rect(2, 30, 12, 4, WATER)
  A1.rect(14, 28, 2, 6, GROUND)
  A1.rect(20, 33, 14, 1, THORN)
  A1.plat(16, 31, 3) // a step out of the pit between the wall and the thorns
  A1.plat(18, 25, 5)
  A1.plat(25, 22, 5)
  A1.plat(33, 26, 6)
  A1.plat(38, 31, 4)
  A1.plat(33, 28, 3)
  A1.pickup('heart', 27, 21)
  A1.dew([19, 24], [35, 25], [10, 28], [38, 33])

  // B1 · sunflower: up the stem, along the mossy ceiling, through the crack
  B1.rect(2, 34, 41, 4, GROUND)
  B1.rect(21, 8, 3, 26, MOSS)
  B1.rect(21, 2, 22, 3, MOSS)
  B1.rect(26, 33, 14, 1, THORN)
  B1.plat(6, 29, 6)
  B1.plat(9, 24, 5)
  B1.save(3, 25)
  B1.pickup('lore', 11, 23)
  B1.ant(8, 33)
  B1.sign(18, 33, 'climb the stem')
  B1.sign(22, 7, 'hop up and hold on to the mossy ceiling')
  B1.dew([8, 28], [16, 33], [30, 5], [36, 5])

  // C1 · crow's nest: the crow, then the golden shell
  C1.rect(2, 32, 41, 6, GROUND)
  C1.rect(28, 28, 12, 4, GROUND)
  C1.plat(4, 18, 6)
  C1.plat(12, 24, 6)
  C1.plat(24, 29, 3)
  C1.save(5, 17)
  C1.crow(20, 31, 13, 26)
  C1.pickup('shell', 34, 27, { hidden: true })
  C1.sign(15, 31, 'the crow has your shell. roll into it.')
  C1.dew([8, 17], [14, 23])

  carveH(A3, B3, 30)
  carveH(B3, C3, 10)
  carveV(C2, C3, 36)
  carveH(B2, C2, 30)
  carveH(A2, B2, 30, 'B')
  carveH(A1, B1, 22)
  carveH(B1, C1, 8, 'A')
  // The moss wall runs on from C3 up into C2, and the barrel's water runs on
  // up into the gutter's puddle, so both climbs are unbroken.
  C3.rect(41, 0, 2, 2, MOSS)
  C2.rect(41, 38, 2, 2, MOSS)
  A1.rect(2, 34, 9, 6, WATER)
}
