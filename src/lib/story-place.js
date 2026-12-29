// أين وصل الزائر في قصة الصفحة الأولى، حتى يعود إلى نفس الكرت من صفحة الصنف.
const KEY = 'nakhal-home';

export const storyPlace = {
  load: () => JSON.parse(sessionStorage.getItem(KEY) || 'null'),
  save: (place) => sessionStorage.setItem(KEY, JSON.stringify(place)),
  forget: () => sessionStorage.removeItem(KEY),
};
