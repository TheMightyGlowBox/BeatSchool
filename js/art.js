/* The studio dog and the icons. Every picture is a webp in art/.
   To add new art, drop the file in art/ and name it below. */
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pic = (name, cls = '', alt = '') => `<img class="${cls}" src="art/${name}.webp" alt="${alt}" draggable="false">`;
/* Moving versions of a few pictures; people who ask for less motion get the still */
const MOVES = { break: 1, dougie: 1, disco: 1, thumbs: 1, notyet: 1 };
const pup = (name, moving) => pic((moving && MOVES[name] && !calm ? 'a-' : '') + name, 'ev', 'The studio dog');

/* The dog on a clay stage. Dancers stand on it; chest-up pictures pop up from behind it. */
const onStage = name => `<img class="floor" src="art/clay/stand.webp" alt="">${pup(name, true).replace('class="ev"', `class="ev${DANCES.includes(name) ? '' : ' bust'}"`)}`;

/* Looks: the picture in your round window. Bones unlock them. */
const LOOKS = [
  { id: 'face', name: 'Classic', cost: 0 }, { id: 'tilt', name: 'Huh?', cost: 0 },
  { id: 'wink', name: 'Winker', cost: 10 }, { id: 'curious', name: 'Beat detective', cost: 15 },
  { id: 'drums', name: 'Drummer', cost: 20 }, { id: 'mic', name: 'On the mic', cost: 25 },
  { id: 'keys', name: 'Keys player', cost: 30 }, { id: 'guitar', name: 'Strummer', cost: 30 },
  { id: 'hearts', name: 'Heart eyes', cost: 40 }, { id: 'racer', name: 'Racer', cost: 45 },
  { id: 's-space', name: 'Astronaut', cost: 60, scene: '56% 40%' }, { id: 'robot', name: 'Robot pal', cost: 70 },
  { id: 'lasers', name: 'Laser eyes', cost: 100 }
];
function port(look) {
  const l = LOOKS.find(x => x.id === look) || LOOKS[0];
  return `<span class="port ${l.scene ? 'scene' : /^(face|tilt|wink|curious)$/.test(l.id) ? 'face' : ''}">${l.scene ? `<img src="art/${l.id}.webp" alt="" style="object-position:${l.scene}">` : pic(l.id)}</span>`;
}
/* Who shows up in each lesson, and the picture for each unit */
const POSE = { l1: 'thumbs', l2: 'drums', l3: 'notyet', l4: 'book', l5: 'curious', l6: 'drums', l7: 'mic', l8: 'disco', l9: 'dougie', l10: 'curious', l11: 'notyet', l12: 'mic', l13: 'mic', l14: 'tilt', l15: 'guitar', l16: 'keys' };
const UNIT_ART = { u1: 's-console', u2: 'drums', u3: 'dougie', u4: 'mic', u5: 'keys', u6: 'clapper', u7: 's-space', u8: 'party', u9: 'robot', u10: 's-stage' };
const DANCES = ['break', 'dougie', 'disco'];

const line = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  fire: '<svg viewBox="0 0 24 24"><path d="M13 1c1 5 7 7 7 13a8 8 0 0 1-16 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 0-6 3-9z" fill="#E8641B"/><path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z" fill="#FFD166"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.400 4.800L18.300 22 12 18l-6.300 4 1.700-7.600L2 9.600 9 9z" fill="var(--star,#F0A81C)"/></svg>',
  bone: '<svg viewBox="0 0 24 24"><path d="M7 4a3 3 0 0 0-3 4 3 3 0 1 0 3 4l8 4a3 3 0 1 0 5 2 3 3 0 1 0-2-5L10 9a3 3 0 0 0-3-5z" fill="#FFF7EA" stroke="#B59A7E" stroke-width="1.500"/></svg>',
  lock: line('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  learn: line('<rect x="3" y="3" width="7.500" height="7.500" rx="2"/><rect x="13.500" y="3" width="7.500" height="7.500" rx="2"/><rect x="3" y="13.500" width="7.500" height="7.500" rx="2"/><rect x="13.500" y="13.500" width="7.500" height="7.500" rx="2"/>'),
  lab: line('<path d="M5 3v7M5 16v5M12 3v3M12 12v9M19 3v9M19 18v3"/><rect x="2.500" y="10" width="5" height="6" rx="1.500"/><rect x="9.500" y="6" width="5" height="6" rx="1.500"/><rect x="16.500" y="12" width="5" height="6" rx="1.500"/>'),
  crate: line('<rect x="9" y="2.500" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.500M8.500 21.500h7"/>'),
  crew: line('<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6"/><path d="M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .7 3.500 2.500 3.500 5.500"/>'),
  sun: line('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>'),
  moon: line('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>')
};
