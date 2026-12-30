import { categoryUrl, infoLabels } from '../data/catalog.js';
import { icon, wheat } from '../icons.js';
import { arrowIcon, cut, foot, others } from '../ui.js';

import { captions, pairings } from '../data/product-text.js';

const pieceHtml = (item) => `
  <div class="piece">
    <div class="seat">
      <span class="ground"></span>
      <span class="body">${cut(item.key, '')}<canvas class="ink"></canvas></span>
    </div>
  </div>`;

const thumbHtml = (item, i) => `
  <a href="${item.url}" data-i="${i}" aria-label="${item.title}" title="${item.title}">
    ${cut(item.key, '')}
    <span>${item.v?.name ?? item.name}</span>
  </a>`;

const flip = (dir) => `
  <button type="button" class="flip" data-step="${dir}" aria-label="${dir < 0 ? 'المنتج السابق' : 'المنتج التالي'}">
    ${arrowIcon(dir < 0 ? 'right' : 'left')}
  </button>`;

export const counterHtml = (i, count) => `
  <span class="product-index" role="img" aria-label="المنتج ${i + 1} من ${count}">
    <b dir="ltr">${String(i + 1).padStart(2, '0')}</b>
    <i style="--filled:${((i + 1) / count) * 100}%"></i>
    <span dir="ltr">${String(count).padStart(2, '0')}</span>
  </span>`;

export const stageHtml = (c, items) => `
  <section class="parade" style="--n:${items.length}" aria-label="منتجات ${c.name}">
    <div class="scene">
      <div class="product-art">
        <div class="word" aria-hidden="true"></div>
        <div class="pieces" aria-hidden="true">${items.map(pieceHtml).join('')}</div>
      </div>
      <canvas class="fx" aria-hidden="true"></canvas>
      <div class="product-meta">
        <a class="to-shelf" href="${categoryUrl(c)}" data-link data-back>${icon('arrow')} رفّ ${c.name}</a>
        <span class="product-progress"></span>
      </div>
      <div class="product-intro">
        <div class="facts" aria-live="polite" aria-atomic="true"></div>
        <div class="product-tools">
          <button type="button" class="btn light inspect" aria-label="نظرة عن قرب" aria-haspopup="dialog">${icon('zoom')}<span>نظرة عن قرب</span></button>
          <div class="product-extras"></div>
        </div>
      </div>
      <nav class="thumbs" aria-label="تصفّح ${c.name}">
        ${flip(-1)}
        ${items.map(thumbHtml).join('')}
        ${flip(1)}
      </nav>
    </div>
  </section>
  ${lensHtml(c)}
  ${others(c)}${foot()}`;

export const lensHtml = (c) => `
<dialog class="closeup" aria-labelledby="closeup-title">
    <div class="closeup-content">
      <button class="closeup-exit" autofocus aria-label="إغلاق الصورة">${icon('close')}</button>
      <div class="photo-frame">
        <div class="photo" tabindex="0" role="group" aria-label="صورة المنتج" aria-describedby="photo-tips">
          <img draggable="false" alt="" width="1080" height="1080">
        </div>
        <div class="zoom-buttons" role="group" aria-label="تكبير الصورة وتصغيرها">
          <button type="button" data-scale="+" aria-label="تكبير">${icon('plus')}</button>
          <button type="button" data-scale="reset" aria-label="إعادة ضبط الصورة" dir="ltr"></button>
          <button type="button" data-scale="-" aria-label="تصغير">${icon('minus')}</button>
        </div>
      </div>
      <div class="photo-caption">
        <div class="description" aria-live="polite" aria-atomic="true"></div>
        <p id="photo-tips">اضغط للتكبير، ثم اسحب لرؤية التفاصيل.</p>
        <nav class="photo-nav" aria-label="صور ${c.name}">
          ${flip(-1)}<span class="photo-progress"></span>${flip(1)}
        </nav>
      </div>
    </div>
  </dialog>`;

function typesHtml(item, items) {
  const types = items.filter((x) => x.p === item.p);
  if (types.length < 2) return '';
  const buttons = types.map(
    (x) =>
      `<button type="button" data-i="${items.indexOf(x)}" aria-pressed="${x === item}">${x.v.name}</button>`,
  );
  return `<div class="types" role="group" aria-label="اختر النوع">${buttons.join('')}</div>`;
}

export function knownHtml(info) {
  const rows = Object.entries(info)
    .filter(([, value]) => value)
    .map(([key, value]) => `<div><dt>${infoLabels[key]}</dt><dd>${value}</dd></div>`);
  return rows.length ? `<dl>${rows.join('')}</dl>` : '';
}

export const factsHtml = (item, items) => {
  const title = item.v ? item.p.name : item.title;
  const [first, ...rest] = title.split(' ');
  return `
    <h1>${first}${rest.length ? ` <em>${rest.join(' ')}</em>` : ''}</h1>
    <p class="product-caption">${captions[item.key] ?? item.c.line}</p>
    ${typesHtml(item, items)}`;
};

export const descriptionHtml = (item) => `
  <p class="photo-category">${wheat} رفّ ${item.c.name}</p>
  <h2 id="closeup-title">${item.title}</h2>
  ${pairings[item.key] ? `<p class="pairing"><strong>اقتراح للتقديم</strong> ${pairings[item.key]}</p>` : ''}
  ${knownHtml(item.p.info)}`;
