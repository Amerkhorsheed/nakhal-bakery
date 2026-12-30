import { categories, findCategory, findProduct } from './data/catalog.js';
import { chapters } from './data/site.js';
import { prefersCalm } from './lib/dom.js';
import { storyPlace } from './lib/story-place.js';
import { headerFor, markChapter, restoreCatalog } from './navigation.js';
import { catalogue } from './pages/counter.js';
import { storefront } from './pages/storefront.js';
import { openOven } from './pages/opening.js';
import { bake } from './pages/bake.js';
import { shopName, shopTitle, catalogueTitle } from './data/editions.js';
import { setTitle } from './ui.js';
import { icon } from './icons.js';
import { calmHome } from './pages/home-calm.js';

const app = document.getElementById('main');
const scrolls = new Map();
let page = null;
let route = null;
let visits = 0;
let transitioning;

const LOST = `
  <section class="lost">
    <img src="/assets/actor/point.webp" width="988" height="1200" alt="">
    <div>
      <strong dir="ltr">404</strong>
      <h1>هذا الرفّ فارغ</h1>
      <p>ما وجدنا الصفحة. شو عبالك من المخبز؟</p>
      <div>
        <button class="btn" data-menu="search" aria-haspopup="dialog">${icon('search')} ابحث عن قطعة</button>
        <a href="/" data-link>العودة للبداية</a>
      </div>
    </div>
  </section>`;

function parse(path) {
  const [a, b, extra] = path.split('/').filter(Boolean);
  if (!a) return { name: 'store' };
  if (!b && a === 'story') return { name: 'home', story: true };
  if (!b && a === 'menu') return { name: 'catalogue' };
  const c = findCategory(a);
  const p = b && findProduct(c, b);
  if (!c || (b && !p) || extra) return { name: '404' };
  const story = history.state?.theater === true;
  return { name: p ? (story ? 'product' : 'bake') : story ? 'category' : 'catalogue', c, p, story };
}

async function prepare(next, saved) {
  const { name, c, p } = next;
  if (name === 'store') return () => storefront(app, saved?.slide);
  if (name === 'catalogue') return () => catalogue(app, c);
  if (name === 'bake') return () => bake(app, c, p);
  if (name === 'home') {
    if (prefersCalm()) return () => calmHome(app, saved);
    const { home } = await import('./pages/home.js').catch(() => ({ home: calmHome }));
    return () => home(app, saved);
  }
  if (name === 'category') {
    const shelf = await import('./pages/category.js').catch(() => null);
    if (!shelf) {
      next.name = 'catalogue';
      next.story = false;
      return () => catalogue(app, c);
    }
    const { category, shelfReady } = shelf;
    await shelfReady(c);
    return () => category(app, c);
  }
  if (name === 'product') {
    const stage = await import('./pages/product.js').catch(() => null);
    if (!stage) {
      next.name = 'bake';
      next.story = false;
      return () => bake(app, c, p);
    }
    return () => stage.product(app, c, p);
  }
  return () => {
    app.innerHTML = LOST;
    return { destroy() {} };
  };
}

async function render({ pop = false, from = null, stop, refresh = false } = {}) {
  const id = ++visits;
  if (transitioning) {
    // الرجوع السريع قد يلغي الانتقال قبل التقاط الصفحة الجديدة.
    transitioning.ready.catch((error) => {
      if (error.name !== 'AbortError') throw error;
    });
    transitioning.skipTransition();
    transitioning = null;
  }
  const next = parse(location.pathname);
  const saved = refresh ? (page?.position ?? { slide: page?.slide }) : pop ? storyPlace.load() : null;
  const fromIndex = route?.c ? categories.indexOf(route.c) : undefined;
  const build = await prepare(next, saved);
  if (id !== visits) return;
  const back = route?.name === 'product' && next.name === 'category' && next.c === route.c ? page?.key : null;
  const start = back ? app.querySelector('.shot') : from?.querySelector('.front, img');
  const restore = refresh
    ? scrollY
    : pop || back
      ? (saved?.scroll ?? scrolls.get(location.pathname) ?? 0)
      : 0;
  let destination;
  function swap() {
    if (id !== visits) return;
    document.querySelector('body > .notice')?.remove();
    page?.destroy();
    route = next;
    document.body.dataset.page = next.name;
    headerFor(!next.story, next.name);
    document.documentElement.classList.toggle('on-dark', !!next.story && !!next.c);
    if (next.story) markChapter(next.c ? 'kinds' : 'top');
    page = build();
    for (const kind of ['store', 'catalogue', 'bake']) app.removeAttribute('data-static-' + kind);
    if (next.name === 'home') {
      if (stop && !saved) page.go(stop, true, fromIndex);
    } else scrollTo(0, restore);
    if (next.name === 'store') document.title = shopName + ' | ' + shopTitle;
    else if (next.name === 'catalogue') setTitle(next.c?.name ?? catalogueTitle);
    else if (!next.p) setTitle(next.name === '404' ? 'هذا الرفّ فارغ' : next.c?.world);
    if (back) {
      page.settle?.();
      const productLink = app.querySelector(`.item[data-key="${back}"]`);
      const box = productLink?.getBoundingClientRect();
      if (box && (box.top < 80 || box.bottom > innerHeight)) productLink.scrollIntoView({ block: 'center' });
      productLink?.focus({ preventScroll: true });
    } else if (!refresh) {
      const previous =
        pop &&
        saved?.href &&
        [...app.querySelectorAll('a[data-link]')].find((a) => a.getAttribute('href') === saved.href);
      (previous || app).focus({ preventScroll: true });
    }
  }
  if (!document.startViewTransition || !page || prefersCalm() || refresh) {
    swap();
    page.enter?.();
    return;
  }
  if (start) start.style.viewTransitionName = 'lead';
  transitioning = document.startViewTransition(async () => {
    if (start) start.style.viewTransitionName = '';
    if (id !== visits) return;
    swap();
    destination = back
      ? app.querySelector(`.item[data-key="${back}"] .front`)
      : start && app.querySelector('.shot, .wall, .detail-shot');
    if (destination) {
      destination.style.viewTransitionName = 'lead';
      await destination.decode?.().catch(() => {});
    }
  });
  await transitioning.finished;
  if (destination) destination.style.viewTransitionName = '';
  if (id !== visits) return;
  transitioning = null;
  page.enter?.();
}

function visit(url, options = {}) {
  if (url === location.pathname + location.search + location.hash) {
    if (!route?.story) scrollTo({ top: 0, behavior: prefersCalm() ? 'instant' : 'smooth' });
    return;
  }
  const position = page?.position;
  if (position) storyPlace.save(position);
  else {
    scrolls.set(location.pathname, scrollY);
    storyPlace.save({ scroll: scrollY, slide: page?.slide, href: options.from?.getAttribute('href') });
  }
  history.pushState(options.story ? { theater: true } : null, '', url);
  render(options);
}

function goToStop(stop) {
  const path = stop === 'top' ? '/story/' : '/story/#' + stop;
  if (page?.go && location.pathname === '/story/') {
    history.replaceState(null, '', path);
    page.go(stop);
  } else visit(path, { stop });
}

export function refreshMotion() {
  render({ refresh: true });
}

function hashChapter() {
  return chapters.find(([key]) => location.hash === '#' + key)?.[0];
}

export function startRouter() {
  history.scrollRestoration = 'manual';
  // نحافظ على روابط مشاهد الحكاية التي شاركها الزوّار قبل تخصيص مسار مستقل لها.
  if (location.pathname === '/' && hashChapter())
    history.replaceState(history.state, '', '/story/' + location.search + location.hash);
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if (e.target.closest('[data-start]')) {
      e.preventDefault();
      app.focus({ preventScroll: true });
      scrollTo({ top: 0, behavior: prefersCalm() ? 'instant' : 'smooth' });
      return;
    }
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      e.preventDefault();
      goToStop(nav.dataset.nav);
      return;
    }
    const link = e.target.closest('a[data-link]');
    if (!link) return;
    e.preventDefault();
    const story = route?.story && !link.hasAttribute('data-shop');
    const from = link.matches('.card,.item,.pastry-tile > a') ? link : null;
    visit(link.getAttribute('href'), { from, story });
  });
  addEventListener('popstate', () => {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    render({ pop: true, stop: hashChapter() }).then(restoreCatalog);
  });
  render({ stop: hashChapter() })
    .then(async () => {
      // الانتظار للصورة الأولى فقط، من دون تأخير مقصود.
      const still = app.querySelector('.hero-first');
      if (still)
        await Promise.race([
          still.decode().catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 1300)),
        ]);
    })
    .then(restoreCatalog)
    .then(() => {
      const welcome = () => {
        if (visits === 1 && route?.name === 'store') openOven();
      };
      if (document.hidden) document.addEventListener('visibilitychange', welcome, { once: true });
      else welcome();
    })
    .finally(() => document.querySelector('.baking')?.remove());
}
