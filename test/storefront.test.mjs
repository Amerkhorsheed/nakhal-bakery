import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { categories, products, shelfItems } from '../src/data/catalog.js';
import { editions, shopPhoto, shotOf } from '../src/data/editions.js';
import { catalogueHtml } from '../src/pages/counter.js';
import { bakeHtml } from '../src/pages/bake-view.js';
import { storefrontHtml } from '../src/pages/storefront-view.js';

test('both oven scenes have posters and can start silently before the download finishes', () => {
  for (const view of ['portrait', 'landscape']) {
    const asset = (suffix) =>
      readFileSync(new URL(`../public/assets/welcome/${view}${suffix}`, import.meta.url));
    assert.equal(asset('.webp').toString('ascii', 8, 12), 'WEBP');
    const full = asset('.mp4');
    const light = asset('-lite.mp4');
    assert.ok(light.length < full.length);
    for (const video of [full, light]) {
      const metadata = video.indexOf('moov');
      const frames = video.indexOf('mdat');
      assert.ok(metadata > 0 && metadata < frames, `${view} must use MP4 fast start`);
      const tracks = video.subarray(metadata, frames);
      assert.ok(tracks.includes('avc1'));
      assert.ok(!tracks.includes('soun'));
    }
  }
});

test('each cover links to a real piece and keeps the original photo available', () => {
  assert.ok(editions.length > 1);
  assert.equal(new Set(editions.map((e) => e.key)).size, editions.length);
  for (const [index, edition] of editions.entries()) {
    const item = products.find((x) => x.key === edition.key);
    assert.ok(item);
    const html = storefrontHtml(index);
    assert.ok(edition.alt.trim());
    assert.ok(existsSync(new URL('../public' + edition.photo, import.meta.url)));
    assert.ok(html.includes('class="cover-link" data-link href="' + item.url + '"'));
    assert.ok(html.includes('data-piece="' + edition.key + '"'));
    assert.ok(html.includes(`aria-label="الصورة ${index + 1} من ${editions.length}"`));
    assert.equal(shopPhoto(item), edition.photo);
    assert.notEqual(shotOf(item), edition.photo);
    assert.ok(html.includes('src="' + edition.photo + '"'));
    assert.ok(html.includes(edition.line));
    assert.ok(html.includes(edition.signature));
  }
});

test('the initial documents include usable links to all sections and products', () => {
  const landing = storefrontHtml();
  const thumbnails = [...landing.matchAll(/src="(\/assets\/families\/[^"]+)"/g)];
  assert.equal(thumbnails.length, categories.length);
  for (const [, path] of thumbnails) assert.ok(existsSync(new URL('../public' + path, import.meta.url)));
  for (const href of ['/menu/', '/story/', ...categories.map((c) => '/' + c.slug + '/')]) {
    assert.ok(landing.includes('href="' + href + '"'));
  }
  for (const cat of [undefined, ...categories]) {
    const html = catalogueHtml(cat);
    const expected = cat ? shelfItems(cat) : products;
    assert.equal((html.match(/class="pastry-tile"/g) ?? []).length, expected.length);
    assert.equal((html.match(/<h2 class="tile-name"/g) ?? []).length, expected.length);
    for (const item of expected) {
      assert.ok(html.includes('href="' + item.url + '"'));
      assert.ok(html.includes('src="' + shotOf(item) + '"'));
    }
  }
});

test('every product document starts with its selected image, links and related pieces', () => {
  for (const cat of categories) {
    const items = shelfItems(cat);
    for (const item of items) {
      const html = bakeHtml(item, items);
      assert.ok(html.includes('data-piece="' + item.key + '"'));
      assert.ok(html.includes('href="' + shopPhoto(item) + '" data-inspect'));
      assert.ok(html.includes('src="' + shotOf(item) + '"'));
      assert.equal((html.match(/class="pastry-tile"/g) ?? []).length, items.length - 1);
      if (item.v) {
        assert.ok(html.includes('href="' + item.url + '" aria-current="true" data-variant'));
      }
    }
  }
});
