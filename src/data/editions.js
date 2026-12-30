// لكل صورة افتتاحية قطعة معروفة من الكتالوج. يبقى رابطها الدائم نفسه.
export const editions = [
  {
    key: 'croissant-chocolate',
    photo: '/assets/editorial/morning.webp',
    line: 'صباحك أطيب',
    signature: 'مع نخال',
    note: 'طبقات كروسان هشّة، وقلب من الشوكولا يذوب مع أوّل لقمة.',
    alt: 'كروسان ذهبي مفتوح على حشوة الشوكولا إلى جانب فنجان قهوة',
  },
  {
    key: 'kaak-sesame',
    photo: '/assets/editorial/tea.webp',
    line: 'وقت الشاي',
    signature: 'مع الكعك',
    note: 'حلقة ذهبيّة بحبّات السمسم، جاهزة لتغمّسها بكاسة شاي.',
    alt: 'كعكة مستديرة مع السمسم وبجانبها كأس شاي',
  },
  {
    key: 'cake-milk-fruit',
    photo: '/assets/editorial/cake.webp',
    line: 'اللّمّة أحلى',
    signature: 'بقطعة كاتو',
    note: 'وردات بيضاء وفواكه ملوّنة، وقطعة لكلّ مين بتحبّه.',
    alt: 'كاتو بالحليب مزين بالفواكه ووردات من الكريمة',
  },
];
export const shopName = 'مخبز نخال';
export const shotOf = (item) => item.v?.image ?? item.p.image;
export const editorial = (item) => editions.find((e) => e.key === item.key);
export const shopPhoto = (item) => editorial(item)?.photo ?? shotOf(item);
export const catalogueTitle = 'المخبوزات';
export const shopTitle = 'خبز وكروسان وكاتو وحلويات';
export const shopDescription =
  'تصفّح خبز نخال والكروسان والكاتو والكعك والحلويات. احفظ قطعك المفضّلة وشاركها، أو رافق الخبّاز من العجّانة إلى الفرن.';
