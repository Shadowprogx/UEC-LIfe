import uecDomeClean from '../assets/images/uec_dome_clean_1794724375967.jpg';
import { CAFETERIA_MENU } from '../data/campusData';

const PRIORITY_IMAGES = [
  '/assets/aistudio/uec_logo_official_d32b3238.png',
  uecDomeClean,
  '/assets/aistudio/hero-2_2b4723cb.webp',
  '/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png',
  '/assets/images/campus_concert.jpg',
];

const COURSE_AND_GALLERY_IMAGES = [
  '/assets/aistudio/1796052416120_f832bb34.jpg',
  '/assets/aistudio/1796060283708_c8c55c50.jpg',
  '/assets/aistudio/1796060336715_3c5fb35b.jpg',
  '/assets/aistudio/1796060547340_0e557417.jpg',
  '/assets/aistudio/1796060597527_b61410fe.jpg',
  '/assets/aistudio/IMG_20261117_114423_3fa6e5da.jpg',
  '/assets/aistudio/IMG-20261117-WA0055_df7f5822.jpg',
];

const CAFETERIA_IMAGES = CAFETERIA_MENU.map((item) => item.image);

const ALL_APP_IMAGES = Array.from(
  new Set([...PRIORITY_IMAGES, ...COURSE_AND_GALLERY_IMAGES, ...CAFETERIA_IMAGES])
);

// Keep decoded HTMLImageElement instances alive in memory so every screen paints instantly
const retainedImages = new Map<string, HTMLImageElement>();
let preloadPromise: Promise<void> | null = null;

function warmImage(src: string, highPriority: boolean): Promise<void> {
  if (retainedImages.has(src)) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const img = new Image();
    img.decoding = 'async';
    if (highPriority) {
      img.setAttribute('fetchpriority', 'high');
    }

    const finalize = () => {
      if (settled) return;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(done);
      } else {
        done();
      }
    };

    img.onload = finalize;
    img.onerror = done;
    img.src = src;
    retainedImages.set(src, img);

    if (img.complete && img.naturalWidth > 0) {
      finalize();
    }
  });
}

export function preloadAllAppImages(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (preloadPromise) return preloadPromise;

  const prioritySet = new Set(PRIORITY_IMAGES);
  preloadPromise = Promise.all(
    ALL_APP_IMAGES.map((src) => warmImage(src, prioritySet.has(src)))
  ).then(() => undefined);

  return preloadPromise;
}
