import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { products, cutUrl } from '../src/data/catalog.js';
import { cuts } from '../src/data/cuts.js';
import { captions, pairings } from '../src/data/product-text.js';
import { savedItems, sharedItems } from '../src/collection.js';
import { searchProducts } from '../src/lib/catalog-search.js';

const keys = (items) => items.map((item) => item.key);
const lookup = (query) => keys(searchProducts(query));

test('every shelf item has a separate route, image, cutout and caption', () => {
  assert.equal(new Set(keys(products)).size, products.length);
  assert.equal(new Set(products.map((x) => x.url)).size, products.length);
  for (const { key, c, p, v, title } of products) {
    for (const src of [cutUrl(key), v?.image ?? p.image, c.image]) {
      assert.ok(existsSync(new URL('../public' + src, import.meta.url)), src);
    }
    assert.ok(
      cuts[key]?.every((n) => n > 0),
      key,
    );
    assert.ok(captions[key]?.trim(), key);
    assert.ok(pairings[key]?.trim(), key);
    assert.equal(lookup(title)[0], key, title);
  }
});

test('common spellings, accents, inflections and compound queries', () => {
  assert.equal(lookup('كِرْوَاسُــون').length, 4);
  assert.deepEqual(lookup('الكروسان بالجبنة'), ['croissant-cheese']);
  assert.deepEqual(lookup('زعتر كرواسان'), ['croissant-zaatar']);
  assert.deepEqual(lookup('  crOIssant  CHOCOLATE '), ['croissant-chocolate']);
  assert.deepEqual(lookup('كيكة بالشوكولاتة'), ['cake-chocolate-fruit', 'cake-chocolate-plain']);
  assert.deepEqual(lookup('الكعك بالحليب'), ['kaak-milk']);
  assert.deepEqual(lookup('🍩'), []);
  assert.deepEqual(lookup('  '), keys(products));
});

test('only explicit product names support negative queries', () => {
  assert.deepEqual(lookup('سِمسِم'), ['sandwich-hard-sesame', 'kaak-sesame']);
  for (const term of ['بلا سمسم', 'خُبزْ بدُون السّمسم', 'من غير سمسم', 'بدون سمسم خبز', 'no sesame']) {
    assert.deepEqual(lookup(term), ['sandwich-hard-plain'], term);
  }
  assert.deepEqual(lookup('كعك بدون سمسم'), []);
  assert.deepEqual(lookup('كاتو بدون حليب'), []);
  assert.deepEqual(lookup('كعك سادة'), ['kaak-plain']);
  assert.deepEqual(lookup('فواكه'), ['cake-milk-fruit', 'cake-chocolate-fruit']);
  assert.deepEqual(lookup('كاتو شوكولا بلا فواكه'), ['cake-chocolate-plain']);
  assert.deepEqual(lookup('milk cake without fruit'), ['cake-milk-plain']);
  assert.deepEqual(lookup('plain bread'), ['sandwich-hard-plain']);
});

test('sharing preserves bread variants, order and local favorites', () => {
  const prior = savedItems();
  const picks = sharedItems(
    '?picks=sandwich-hard-plain.unknown.%3Cscript%3E.sandwich-hard-sesame.sandwich-hard-plain',
  );
  assert.deepEqual(keys(picks), ['sandwich-hard-plain', 'sandwich-hard-sesame']);
  assert.deepEqual(
    picks.map((x) => x.url),
    ['/sandwich/hard/?type=plain', '/sandwich/hard/?type=sesame'],
  );
  assert.deepEqual(sharedItems('?picks=unknown'), []);
  assert.deepEqual(sharedItems(''), []);
  assert.deepEqual(sharedItems('?picks=' + keys(products).join('.')), products);
  assert.deepEqual(savedItems(), prior);
});
