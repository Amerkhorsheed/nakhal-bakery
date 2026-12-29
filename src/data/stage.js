// مسرح كل منتج: الكلمة الكبيرة خلفه، ألوان المكان [وسط، أطراف، حواف، الكلمة]، وما يحدث حوله.
// fx: pour شوكولا من الركوة، sesame / pista / herb / sprinkle حبات متطايرة، sugar سكر ناعم، steam بخار.
// roll: يتدحرج المنتج عند التقليب. الكاتو والأطباق تنزلق فقط.
export const stage = {
  'sandwich-soft': { word: 'طري', fx: 'steam', roll: true, bg: ['#d7a662', '#955f2b', '#44270f', '#f6dcae'] },
  'sandwich-hard-sesame': {
    word: 'قاسي',
    fx: 'sesame',
    roll: true,
    bg: ['#c48a4a', '#7d4a1c', '#371f0b', '#eec58c'],
  },
  'sandwich-hard-plain': {
    word: 'قاسي',
    fx: 'steam',
    roll: true,
    bg: ['#b1855a', '#6d4728', '#2f1d0d', '#e4c49a'],
  },
  'sandwich-brioche': {
    word: 'بريوش',
    fx: 'steam',
    roll: true,
    bg: ['#c8672a', '#863811', '#391505', '#f3ab70'],
  },
  'croissant-chocolate': {
    word: 'شوكولا',
    fx: 'pour',
    roll: true,
    zone: [0.5, 0.47, 0.5, 0.13, -0.56],
    bg: ['#8a4a28', '#4a2212', '#1f0d06', '#c98455'],
  },
  'croissant-cheese': {
    word: 'جبنة',
    fx: 'steam',
    roll: true,
    bg: ['#dca23a', '#a56713', '#4f2c06', '#ffe09a'],
  },
  'croissant-zaatar': {
    word: 'زعتر',
    fx: 'herb',
    roll: true,
    bg: ['#a9ab5c', '#626b2d', '#282f10', '#d8d99a'],
  },
  'croissant-olive': {
    word: 'زيتون',
    fx: 'steam',
    roll: true,
    bg: ['#8c8f4e', '#4c5226', '#1e210e', '#c4c78a'],
  },
  'cake-milk-fruit': { word: 'فواكه', fx: 'sugar', bg: ['#c4566a', '#822740', '#380d1a', '#f3a9b4'] },
  'cake-milk-plain': { word: 'حليب', fx: 'sugar', bg: ['#b98a6c', '#7d523c', '#372017', '#f0d3c0'] },
  'cake-chocolate-fruit': { word: 'شوكولا', fx: 'sugar', bg: ['#93333d', '#4c151e', '#1d070b', '#d98588'] },
  'cake-chocolate-plain': {
    word: 'شوكولا',
    fx: 'pour',
    zone: [0.5, 0.235, 0.44, 0.075, 0],
    bg: ['#a8734d', '#5c3520', '#24120b', '#dcae88'],
  },
  'kaak-sesame': { word: 'سمسم', fx: 'sesame', roll: true, bg: ['#cf9240', '#855012', '#3a2106', '#f6d08c'] },
  'kaak-plain': { word: 'سادة', fx: 'steam', roll: true, bg: ['#b5622c', '#70320f', '#301405', '#eda672'] },
  'kaak-milk': { word: 'حليب', fx: 'steam', roll: true, bg: ['#c19567', '#825a36', '#3a2514', '#f3dcbc'] },
  'sweet-soiree': { word: 'سواريه', fx: 'pista', bg: ['#a8506a', '#672340', '#2b0c19', '#eeaabb'] },
  'sweet-layali-concept': { word: 'ليالي', fx: 'pista', bg: ['#8da653', '#526926', '#222d0e', '#d5e3a2'] },
  'sweet-miladi-concept': {
    word: 'ميلادي',
    fx: 'sprinkle',
    bg: ['#4f8f95', '#235860', '#0d262b', '#a9dade'],
  },
  'sweet-crepe': {
    word: 'كريب',
    fx: 'pour',
    zone: [0.52, 0.45, 0.42, 0.11, -0.3],
    bg: ['#a8632f', '#62320e', '#291304', '#e8b07a'],
  },
  'sweet-cinnamon-roll': { word: 'سينابون', fx: 'sugar', bg: ['#a9552f', '#622811', '#2a0f05', '#e9a47f'] },
};
