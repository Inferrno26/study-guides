// Starting styles, the parts that can be coloured, and the colours on offer.
// To add a style, copy a block and change its colours.
export const STYLES = [
  { id: 'ionian', name: 'Warm Ionian', wall: '#f3ede4', floor: '#c9a47c', wood: '#c49a6c', bed: '#f2ece2', metal: '#3a302a', rug: '#e4d3bc', stone: '#d8cdbd', tile: '#e9dfd0', curtain: '#efe4d2',
    pals: [{ n: 'Terracotta', acc: '#b5552f', thr: '#6e7a4e', sofa: '#6e7a4e' }, { n: 'Olive', acc: '#7d8556', thr: '#b5552f', sofa: '#d8c3a3' }, { n: 'Sand', acc: '#d7b98f', thr: '#8a4a2c', sofa: '#b08d6a' }] },
  { id: 'coastal', name: 'Coastal', wall: '#f8f8f6', floor: '#dccfbd', wood: '#e4d6c2', bed: '#ffffff', metal: '#a8a196', rug: '#e9e4da', stone: '#e3ddd3', tile: '#dfe9ea', curtain: '#ffffff',
    pals: [{ n: 'Sea blue', acc: '#2f5d7c', thr: '#8fb3c9', sofa: '#a9c2d1' }, { n: 'Seafoam', acc: '#7fa99b', thr: '#2f5d7c', sofa: '#cfe0da' }, { n: 'Driftwood', acc: '#9c8b77', thr: '#5f7f95', sofa: '#d9d0c3' }] },
  { id: 'minimal', name: 'Modern minimal', wall: '#ebe9e5', floor: '#b8b3ab', wood: '#8c7b68', bed: '#f5f4f1', metal: '#1e1e1e', rug: '#d6d2cb', stone: '#c9c5be', tile: '#d3d0ca', curtain: '#dcd8d1',
    pals: [{ n: 'Charcoal', acc: '#3a3a38', thr: '#9a9286', sofa: '#77736c' }, { n: 'Clay', acc: '#a06b52', thr: '#3a3a38', sofa: '#8f8a82' }, { n: 'Stone', acc: '#a7a198', thr: '#4a4a47', sofa: '#6d6a64' }] },
  { id: 'rustic', name: 'Rustic Mediterranean', wall: '#f1e6d3', floor: '#b8734e', wood: '#7a5535', bed: '#efe6d6', metal: '#3b2f2a', rug: '#d9c3a0', stone: '#c9b293', tile: '#e6d3b3', curtain: '#eadbc0',
    pals: [{ n: 'Aegean', acc: '#3f6e8c', thr: '#c8a951', sofa: '#c8a951' }, { n: 'Ochre', acc: '#c8a951', thr: '#3f6e8c', sofa: '#9b5c3a' }, { n: 'Lime', acc: '#e9dcc0', thr: '#7a5535', sofa: '#a0784f' }] },
  { id: 'lemon', name: 'Lemon grove', decor: 'island', wall: '#faf5e6', floor: '#d8c6a4', wood: '#d3b48c', bed: '#ffffff', metal: '#7a5a3a', rug: '#ece0c0', stone: '#ddd2ba', tile: '#f0e8cc', curtain: '#fbf6e6', pot: '#c07a55',
    pals: [{ n: 'Lemon', acc: '#e0bb45', thr: '#7f9560', sofa: '#8fa56f' }, { n: 'Leaf', acc: '#8aa06a', thr: '#e0bb45', sofa: '#e6d9ae' }, { n: 'Sea', acc: '#5b93ad', thr: '#e0bb45', sofa: '#bcd3dc' }] },
  { id: 'bougainvillea', name: 'Bougainvillea', decor: 'island', wall: '#fbf8f4', floor: '#e4dccf', wood: '#ead9c3', bed: '#ffffff', metal: '#b8934a', rug: '#f0dfd8', stone: '#e6dfd6', tile: '#f3e6e0', curtain: '#fdf8f4', pot: '#f2efe9',
    pals: [{ n: 'Dusty pink', acc: '#d39a93', thr: '#8d4a60', sofa: '#e8cfc6' }, { n: 'Magenta', acc: '#a83e6c', thr: '#e3a7b4', sofa: '#d9b3a8' }, { n: 'Coral', acc: '#d97b5e', thr: '#f0c3a8', sofa: '#e2b9a4' }] },
  { id: 'olive', name: 'Olive and linen', decor: 'woven', wall: '#ecebdd', floor: '#c9a47c', wood: '#b88d5c', bed: '#f4efe3', metal: '#3a302a', rug: '#dccba8', stone: '#cfc7b2', tile: '#cdd3bd', curtain: '#eee5d0', pot: '#b5764f',
    pals: [{ n: 'Olive', acc: '#717a4a', thr: '#c9ae7c', sofa: '#a9ae84' }, { n: 'Sage', acc: '#a3b08d', thr: '#6f6a45', sofa: '#d9cfb4' }, { n: 'Clay', acc: '#b1694a', thr: '#7d8556', sofa: '#c9b48f' }] },
  { id: 'sunset', name: 'Sunset clay', decor: 'woven', wall: '#f3ddcb', floor: '#b8734e', wood: '#8f5f3c', bed: '#f8efe4', metal: '#7a5a3a', rug: '#e3c19c', stone: '#d9c0a4', tile: '#e2b896', curtain: '#f6e6d4', pot: '#8a4a2c',
    pals: [{ n: 'Sunset', acc: '#cf6a47', thr: '#dca24f', sofa: '#c98d6c' }, { n: 'Plum', acc: '#7d4456', thr: '#d08a63', sofa: '#b98577' }, { n: 'Evening sea', acc: '#3f6a80', thr: '#d58a5c', sofa: '#d9b48f' }] },
  { id: 'deep', name: 'Deep Ionian blue', decor: 'boutique', wall: '#eef0ef', floor: '#9a6540', wood: '#6e4a30', bed: '#ffffff', metal: '#b8934a', rug: '#d5d9d8', stone: '#cfd0cc', tile: '#c5d6de', curtain: '#e6e9e8', pot: '#28405a',
    pals: [{ n: 'Navy', acc: '#28405a', thr: '#c2a15a', sofa: '#54728a' }, { n: 'Teal', acc: '#2f6a6d', thr: '#d2b27c', sofa: '#7fa3a1' }, { n: 'Night green', acc: '#2f4a40', thr: '#c08a5a', sofa: '#7d9183' }] },
  { id: 'stone', name: 'Albanian stone house', decor: 'timber', wall: '#e6e0d5', floor: '#a88a68', wood: '#7a5535', bed: '#f3ede1', metal: '#2f2925', rug: '#d8c7a8', stone: '#b9b0a1', tile: '#cfc6b6', curtain: '#ebe2d0', pot: '#8c857c',
    pals: [{ n: 'Woven red', acc: '#8f3430', thr: '#c6a262', sofa: '#a5785c' }, { n: 'Mountain grey', acc: '#73726c', thr: '#a34f3c', sofa: '#a39c8f' }, { n: 'Pine', acc: '#4c5f4a', thr: '#c6a262', sofa: '#a39a78' }] }
];

// Decor: which kind of object takes the place of another. Same spot, same size, so the plan stays the same.
// Things you changed yourself are never swapped. A style names its decor; "simple" is used when it names none.
export const DECORS = {
  simple: { name: 'Simple', swap: {} },
  island: { name: 'Island', swap: { lamp: 'globe-lamp', 'accent-panel': 'arch-panel', picture: 'plates', rug: 'striped-rug', nightstand: 'bedside-shelf' } },
  woven: { name: 'Rattan and weave', swap: { lamp: 'rattan-lamp', 'accent-panel': 'cane-panel', picture: 'wall-hanging', nightstand: 'round-nightstand' } },
  boutique: { name: 'Soft boutique', swap: { bed: 'padded-bed', lamp: 'globe-lamp', nightstand: 'round-nightstand', 'wall-lamp': 'reading-lamp', picture: 'round-mirror' } },
  timber: { name: 'Timber', swap: { 'accent-panel': 'slat-panel', nightstand: 'bedside-shelf', 'wall-lamp': 'reading-lamp', rug: 'striped-rug', picture: 'wall-hanging' } }
};

export const ROOM_COLOURS = { 'Couple': '#2F6FB0', '2+1': '#C06A14', '2 + kids room': '#C2185B', 'Family studio': '#2A7F4F', 'Family room': '#8E44AD', 'Corridor': '#6b6058' };

// Every part that can have its own colour: its name on screen and which set of colours it offers.
export const PARTS = {
  wall: ['Walls', 'paint'], floor: ['Floor', 'floor'], curtain: ['Curtains', 'fabric'], wood: ['Furniture wood', 'wood'], door: ['Room doors', 'wood'],
  bed: ['Bed linen', 'fabric'], throw: ['Blankets', 'fabric'], sofa: ['Sofas and seats', 'fabric'], accent: ['Accent panels and cushions', 'fabric'], rug: ['Rugs', 'fabric'],
  tile: ['Bathroom tiles', 'tile'], stone: ['Worktops and terrace', 'tile'], metal: ['Handles and metal', 'metal'], trim: ['Frames, skirting, white doors', 'paint'],
  shade: ['Lampshades', 'fabric'], pot: ['Plant pots', 'paint'], ceiling: ['Ceilings', 'paint'], outside: ['Outside walls', 'paint']
};
export const HOTEL_ONLY = ['ceiling', 'outside']; // the rest can also be set for one room

export const SWATCHES = {
  paint: { 'White': '#f8f8f6', 'Warm white': '#f3ede4', 'Linen': '#e9dfce', 'Sand': '#dfcbaa', 'Peach clay': '#dcb196', 'Terracotta': '#b5552f', 'Dusty pink': '#d9b3a8', 'Ochre': '#c8a24a', 'Pale sage': '#c5cdb0', 'Olive': '#7d8556', 'Seafoam': '#b9d3ca', 'Sky': '#c3d9e3', 'Aegean': '#5f8fa8', 'Deep blue': '#2f4f6b', 'Light grey': '#d6d3cd', 'Charcoal': '#4a4845' },
  floor: { 'White oak': '#ece2d2', 'Light oak': '#dccfbd', 'Oak': '#c9a47c', 'Honey': '#b98a57', 'Chestnut': '#9a6540', 'Walnut': '#75502f', 'Dark walnut': '#4d3626', 'Terracotta': '#b8734e', 'Grey oak': '#b8b3ab', 'Stone grey': '#98948d', 'Sandstone': '#d8c6a4', 'White': '#f1eeea' },
  wood: { 'White': '#f4f1ec', 'Whitewashed': '#e4d6c2', 'Light oak': '#d3b48c', 'Oak': '#c49a6c', 'Honey': '#b0814e', 'Chestnut': '#8f5f3c', 'Walnut': '#6e4a30', 'Dark walnut': '#46301f', 'Black': '#2a2725', 'Grey': '#8c857c', 'Olive': '#7d8556', 'Sea blue': '#4d7a94', 'Terracotta': '#a9573a', 'Sage': '#a9b594' },
  fabric: { 'White': '#ffffff', 'Cream': '#f2ece2', 'Linen': '#e4d3bc', 'Sand': '#cdb08a', 'Terracotta': '#b5552f', 'Rust': '#8a4a2c', 'Coral': '#d97b5e', 'Ochre': '#c8a951', 'Olive': '#6e7a4e', 'Sage': '#a9b594', 'Seafoam': '#a5c9bd', 'Light blue': '#a9c2d1', 'Aegean': '#3f6e8c', 'Navy': '#28405a', 'Lavender': '#a79ab8', 'Grey': '#9a9691', 'Charcoal': '#3a3a38', 'Dusty pink': '#cf9f94' },
  tile: { 'White': '#f7f6f3', 'Cream': '#ede3d2', 'Sand': '#dcc9a8', 'Travertine': '#d8cdbd', 'Terracotta': '#c07a55', 'Sage': '#b7c2a6', 'Seafoam': '#b3d0c8', 'Sky': '#bfd6e0', 'Aegean': '#5b8aa3', 'Light grey': '#d3d0ca', 'Grey': '#9b9893', 'Charcoal': '#4c4a48' },
  metal: { 'Black': '#1e1e1e', 'Dark bronze': '#3a302a', 'Bronze': '#7a5a3a', 'Brass': '#b8934a', 'Copper': '#b06a45', 'Steel': '#a8a9aa', 'White': '#f0eeea' }
};
