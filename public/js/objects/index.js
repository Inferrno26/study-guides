// The catalogue: every kind of object the site can draw.
// To add a new kind, add one entry to one of the files below. It then appears in the "Add" list by itself.
// To let it be swapped for similar things, add its name to a line in KINDS.
import bedroom from './bedroom.js';
import bathroom from './bathroom.js';
import living from './living.js';
import kids from './kids.js';
import lobby from './lobby.js';
import building from './building.js';
export { HEIGHT } from './building.js';
export const CATALOGUE = { ...bedroom, ...bathroom, ...living, ...kids, ...lobby, ...building };
export const isPanel = type => type.endsWith('-panel'); // flat things on the wall behind a bed
export const isBuilding = type => CATALOGUE[type]?.group === 'Building';

// Things that can take each other's place with "Swap".
export const KINDS = {
  bed: ['bed', 'padded-bed', 'king-bed', 'canopy-bed', 'twin-beds'],
  single: ['single-bed', 'daybed', 'bunk-bed', 'loft-bed', 'house-bed', 'extra-bed', 'sofa-bed', 'cot'],
  bedside: ['nightstand', 'round-nightstand', 'bedside-shelf', 'stool'],
  storage: ['wall-wardrobe', 'closed-wardrobe', 'wardrobe', 'mirror-wardrobe', 'open-wardrobe', 'dresser', 'bookshelf', 'shelf', 'linen-cabinet', 'coat-hooks', 'minibar'],
  small: ['luggage-rack', 'fold-rack', 'end-bench', 'hall-bench', 'toy-chest', 'toy-shelf', 'basket', 'minibar'],
  sofa: ['sofa-bed', 'loveseat', 'corner-sofa', 'daybed'],
  seat: ['chair', 'armchair', 'rattan-chair', 'pouf', 'stool', 'bean-bag'],
  desk: ['desk', 'folding-desk', 'makeup-table', 'console'],
  table: ['table', 'square-table', 'side-table', 'coffee-table', 'dining-set', 'dining-table-2', 'kids-desk'],
  panel: ['accent-panel', 'slat-panel', 'arch-panel', 'cane-panel'],
  tv: ['tv', 'tv-arm', 'tv-unit'],
  ceiling: ['lamp', 'rattan-lamp', 'globe-lamp', 'ceiling-fan', 'spot'],
  lamp: ['floor-lamp', 'lantern'], wallLamp: ['wall-lamp', 'reading-lamp'],
  wall: ['picture', 'big-picture', 'gallery', 'wall-hanging', 'plates', 'round-mirror', 'wall-mirror', 'clock', 'wall-shelf', 'column-shelf'],
  rug: ['rug', 'round-rug', 'striped-rug', 'runner'],
  plant: ['plant', 'tall-plant', 'olive-tree', 'vase', 'hanging-plant'],
  shower: ['shower', 'walk-in-shower', 'corner-shower', 'bathtub'],
  toilet: ['toilet', 'wall-toilet', 'bidet'],
  basin: ['washbasin', 'stone-washbasin', 'slim-washbasin', 'double-washbasin'],
  towel: ['towel-rail', 'towel-hooks', 'bath-shelf', 'bath-cabinet'],
  terrace: ['lounger', 'balcony-set', 'outdoor-sofa', 'hanging-chair', 'planter', 'towel-rack', 'parasol']
};
export const similar = type => [...new Set(Object.values(KINDS).filter(l => l.includes(type)).flat())].filter(t => t !== type);
// Things whose back belongs against a wall when you add them.
export const wantsWall = type => { const c = CATALOGUE[type]; return !c.line && !c.opening && !c.fixed && !['Rugs', 'Plants', 'Terrace', 'Building'].includes(c.group) && !['rug', 'chair', 'armchair', 'rattan-chair', 'pouf', 'stool', 'table', 'square-table', 'side-table', 'coffee-table', 'dining-set', 'dining-table-2', 'long-table', 'kids-desk', 'bean-bag', 'lamp', 'spot', 'rattan-lamp', 'globe-lamp', 'ceiling-fan', 'floor-lamp', 'lantern', 'plant', 'basket', 'bin', 'bath-mat', 'luggage-trolley', 'room-divider', 'end-bench', 'reception-desk', 'parasol', 'lounger'].includes(type); };
