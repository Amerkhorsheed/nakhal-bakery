// قالب مسرح المنتج.
import { categoryUrl, infoLabels } from '../data/catalog.js';
import { arrowIcon, cut, draftNote, foot, others } from '../ui.js';

const pieceHtml = (item, i) => `
  <div class="piece" data-i="${i}">
    <span class="seat">
      <span class="ground"></span>
      <span class="body">${cut(item.key, item.title)}<canvas class="ink" aria-hidden="true"></canvas></span>
    </span>
  </div>`;

const thumbHtml = (item, i) =>
  `<a href="${item.url}" data-i="${i}" aria-label="${item.title}">${cut(item.key, '')}</a>`;

export const stageHtml = (c, items) => `
  <section class="parade" style="--n:${items.length}">
    <div class="scene">
      <div class="word" aria-hidden="true"></div>
      <div class="pieces">${items.map(pieceHtml).join('')}</div>
      <canvas class="fx" aria-hidden="true"></canvas>
      <nav class="crumbs" aria-label="مسار التنقل">
        <a href="${categoryUrl(c)}" data-link data-back>رفّ ${c.name}</a>
      </nav>
      <div class="facts"></div>
      <nav class="thumbs" aria-label="منتجات ${c.name}">
        <button type="button" class="flip" data-step="-1" aria-label="المنتج السابق">${arrowIcon(
          'right'
        )}</button>
        ${items.map(thumbHtml).join('')}
        <button type="button" class="flip" data-step="1" aria-label="المنتج التالي">${arrowIcon(
          'left'
        )}</button>
      </nav>
    </div>
  </section>
  ${others(c)}${foot()}`;

// أزرار أنواع المنتج نفسه، مثل "مع سمسم" و"بلا سمسم"
function typesHtml(item, items) {
  const types = items.filter((x) => x.p === item.p);
  if (types.length < 2) return '';
  const buttons = types.map(
    (x) =>
      `<button type="button" data-i="${items.indexOf(x)}" aria-pressed="${x === item}">${x.v.name}</button>`
  );
  return `<div class="types" role="group" aria-label="اختر النوع">${buttons.join('')}</div>`;
}

function knownHtml(info) {
  const rows = Object.entries(info)
    .filter(([, value]) => value)
    .map(([key, value]) => `<div><dt>${infoLabels[key]}</dt><dd>${value}</dd></div>`);
  return rows.length ? `<dl>${rows.join('')}</dl>` : '';
}

function missingHtml({ info, unconfirmed }) {
  const missing = Object.keys(info)
    .filter((key) => !info[key])
    .map((key) => infoLabels[key]);
  const notes = [
    missing.length ? `بانتظار اعتمادكم: ${missing.join('، ')}.` : '',
    'الصورة توضيحية.',
    unconfirmed ? 'الاسم والشكل بانتظار تأكيدكم.' : '',
  ];
  return draftNote(notes.filter(Boolean).join(' '));
}

export const factsHtml = (item, items) => `
  <h1>${item.title}</h1>
  <p class="count">${items.indexOf(item) + 1} من ${items.length}</p>
  ${typesHtml(item, items)}${knownHtml(item.p.info)}${missingHtml(item.p)}`;
