// خطوط مستديرة مشتركة مع خط الموقع، وكل الأيقونات زخرفية بجوار نص أو aria-label.
const paths = {
  serve: '<path d="M3 16h18M2 19h20M4 16a8 8 0 0 1 16 0M12 8V5M10 5h4M7.5 13q.8-2 2.4-2.2"/>',
  sandwich:
    '<path d="M5 10 11 5q6-5 9-.5t-4 10L10 19q-6 4-8 .4T5 10ZM6.5 10q3 .3 4 3M10 7.5q2.9.4 4 3M14 5q2.5.5 3.2 2.7"/>',
  cake: '<path d="M3 19V9c0-2 18-2 18 0v10c0 2-18 2-18 0ZM3 12c.5 3 4 3 4.5.2.6 3.8 4 3.8 4.5 0 .4 3 4.1 3 4.5 0 .6 2.6 4 2.6 4.5 0M12 7V2.6m-5 5V4m10 3V4"/>',
  kaak: '<path d="M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5.8 10l.5-.9m8.1-3.8 1 .5m2.8 5.3.2 1m-13 2.2.4.7m9.2 2.5 1.1-.6M10 5.3l-1 .4m1.7 12.5 1 .3"/>',
  sweets:
    '<path d="M4.6 12 7 21h10l2.4-9M9 13l1 7m5-7-1 7M4.8 12C2 12 2.3 8.5 6 8.2c-.9-3 6-2 4.3-6.1 5 .4 8.7 3.3 7.3 6 4 .3 4 3.9 1.6 3.9ZM6 8.2c3 .7 6.9.4 8.5-.5"/>',
  bakery:
    '<path d="M5 10 3.1 14.4c-.5 1.4 0 3 1.4 3.7l2.2 1.1c.9.4 1.7-.5 1.5-1.3L7.3 14m11.7-4 1.9 4.4c.5 1.4 0 3-1.4 3.7l-2.2 1.1c-.9.4-1.7-.5-1.5-1.3l.9-3.9M9 6.1c-2.1-.1-4.3 1.5-5 3.1-.3.7 0 1.5.5 2l4.8 3.3c.8.5 1.6.1 1.6-.7m4.1-7.7c2.1-.1 4.3 1.5 5 3.1.3.7 0 1.5-.5 2l-4.8 3.3c-.8.5-1.6.1-1.6-.7M9 6.4c.3-2.1 5.7-2.1 6 0 .1.5-1.4 6.1-1.7 6.8-.4 1-2.2 1-2.6 0C10.4 12.5 8.9 6.9 9 6.4Z"/>',
  heart:
    '<path d="M12 20.7C10.6 19.7 2.4 14 2.4 8.6A5.2 5.2 0 0 1 12 5.8a5.2 5.2 0 0 1 9.6 2.8c0 5.4-8.2 11.1-9.6 12.1Z"/>',
  share:
    '<path d="M12 14V2.8M7.8 7l4.2-4.2L16.2 7M7 10H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2"/>',
  search: '<circle cx="10.6" cy="10.6" r="7.5"/><path d="m16.1 16.1 5.2 5.2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  link: '<path d="m10 14 4-4m-3-3 2-2a4.25 4.25 0 1 1 6 6l-2 2m-4 4-2 2a4.25 4.25 0 1 1-6-6l2-2"/>',
  arrow: '<path d="M21 12H3m7-7-7 7 7 7"/>',
  skip: '<path d="m18 6-6 6 6 6M11 6l-6 6 6 6"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  play: '<path fill="currentColor" d="M7 5q0-2 2-1l11 7q1.5 1 0 2L9 20q-2 1-2-1Z"/>',
  pause: '<path d="M8.5 5.5v13m7-13v13" stroke-width="3.6"/>',
  restart: '<path d="M3 4v6h6M3.3 10a9 9 0 1 1 2.2 8"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7.5 10.5h6m-3 3v-6"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="m4 3 4-1 3 6-3 2c1 3 3 5 6 6l2-3 6 3-1 4c-1 5-20-4-18-16Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
  oven: '<path d="M2 19h20M3 19v-5a9 9 0 0 1 18 0v5m-14 0v-5a5 5 0 0 1 10 0v5M9 5V2h6v3m-3 14v-4"/>',
  hand: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 7v3"/>',
};

export const icon = (name) =>
  `<svg class="icon icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;

// سنبلة مرسومة بخط واحد
export const wheat = `<svg class="wheat" viewBox="0 0 68 26" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.45" aria-hidden="true">
  <path d="M2 20Q27 11 51 12M50 12Q58 5 66 11Q60 17 50 12ZM45 13Q36 14 32 22Q43 21 45 13ZM46 11Q43 3 33 2Q35 10 46 11ZM32 14Q23 15 19 24Q30 22 32 14ZM33 12Q30 4 19 4Q23 12 33 12Z"/>
</svg>`;
