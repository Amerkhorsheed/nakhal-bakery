import { products } from '../data/catalog.js';

// الأسماء الدارجة للبحث فقط. لا نستنتج مكوّنات من شكل المنتج أو من كلمة «سادة».
const kinds = {
  sandwich: 'خبز سمون صمون ساندويش سندويتش صامولي bread sandwich',
  croissant: 'كرواسون كروسان كرواسان كروسون كروزان croissant',
  cake: 'كيك كاتو كيكة cake gateau',
  kaak: 'كعك كعكة kaak',
  sweets: 'حلو حلويات حلا dessert sweets',
};

const names = {
  'sandwich-soft': 'soft',
  'sandwich-hard-sesame': 'hard',
  'sandwich-hard-plain': 'hard plain سادة',
  'sandwich-brioche': 'brioche',
  'croissant-cheese': 'جبن cheese',
  'croissant-olive': 'olive olives',
  'croissant-zaatar': 'zaatar',
  'kaak-milk': 'milk',
  'kaak-plain': 'plain',
  'sweet-cinnamon-roll': 'لفائف القرفة سينامون رول cinnamon roll cinnabon',
  'sweet-crepe': 'crepe',
  'sweet-soiree': 'soiree سواريه',
  'sweet-layali-concept': 'layali',
  'sweet-miladi-concept': 'ميلاد miladi',
};

export function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\p{M}ـ]/gu, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/[ىيی]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim();
}

function terms(text) {
  return normalize(text)
    .replace(/(?:^| )(?:بال|ال)(?=\S{2})/g, ' ')
    .replace(/(?:^| )ب(?=جبن|شوك|زعتر|زيتون|حليب|سمسم|فواكه)/g, ' ')
    .trim()
    .replace(/من غير|بدون|دون|\b(?:without|no)\b/g, 'بلا')
    .replace(/\bsesame\b/g, 'سمسم')
    .replace(/فاكهه|\bfruits?\b/g, 'فواكه');
}

const index = products.map((item) => {
  const title = terms(item.title);
  const [positive, omitted] = title.split(' بلا ');
  const tags = [positive, item.c.name, kinds[item.c.slug], names[item.key]];
  if (positive.includes('سمسم')) tags.push('sesame');
  if (positive.includes('فواكه')) tags.push('fruits');
  if (item.key.includes('chocolate')) tags.push('شوكولاتة شوكولاته شوكولاطة شوكولاه شوكلا شوكليت chocolate');
  if (item.c.slug === 'cake') {
    if (item.key.includes('milk')) tags.push('milk');
    if (omitted) tags.push('plain سادة');
  }
  return { item, title, omitted, words: normalize(tags.join(' ')) };
});

export function searchProducts(input) {
  const query = terms(input);
  if (!query) return input.trim() ? [] : products;
  const tokens = query.split(' ').filter((x) => !query.includes(' ') || !['مع', 'with'].includes(x));
  if (!tokens.length) return [];
  const negative = tokens.indexOf('بلا');
  return index
    .filter(({ words, omitted }) =>
      tokens.every((token, i) => {
        if (negative >= 0) {
          if (i === negative) return !!omitted;
          if (i === negative + 1) return omitted?.startsWith(token);
        }
        return words.includes(token);
      }),
    )
    .sort((a, b) => Number(b.title.includes(query)) - Number(a.title.includes(query)))
    .map((x) => x.item);
}
