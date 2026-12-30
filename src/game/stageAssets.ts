import ringBgBasementGymUrl from '../assets/images/ring_bg_basement_gym_1797968186730.jpg';
import ringBgMetroArenaUrl from '../assets/images/ring_bg_metro_arena_1797968187661.jpg';
import ringBgNationalStadiumUrl from '../assets/images/ring_bg_national_stadium_1797968189623.jpg';
import ringBgWorldColosseumUrl from '../assets/images/ring_bg_world_colosseum_1797968189928.jpg';
import type {StageId} from './types';

export interface StageLightingPalette {
  keyLight: string;
  rimLeft: string;
  rimRight: string;
  ambientShadow: string;
  dustColor: string;
  floorSheen: string;
  hazeTop: string;
  hazeBottom: string;
}

const STAGE_BACKDROP_URLS: Record<StageId, string> = {
  block: ringBgBasementGymUrl,
  subsector: ringBgBasementGymUrl,
  district: ringBgMetroArenaUrl,
  state: ringBgMetroArenaUrl,
  country: ringBgNationalStadiumUrl,
  regional: ringBgNationalStadiumUrl,
  world: ringBgWorldColosseumUrl,
};

const imageCache = new Map<string, HTMLImageElement>();
const loadedSet = new Set<string>();
let canvasWeavePattern: CanvasPattern | null = null;

function ensureLoaded(url: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = imageCache.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      loadedSet.add(url);
    };
    img.src = url;
    imageCache.set(url, img);
  }
  return loadedSet.has(url) && img.naturalWidth > 0 ? img : null;
}

/** Kick off eager preloading of all 4 painted arcade arena backdrops. */
export function preloadStageBackdrops() {
  const uniqueUrls = new Set(Object.values(STAGE_BACKDROP_URLS));
  uniqueUrls.forEach((url) => {
    ensureLoaded(url);
  });
}

/** Returns the loaded painted backdrop image for a stage, or null while loading. */
export function getStageBackdropImage(stageId: StageId): HTMLImageElement | null {
  const url = STAGE_BACKDROP_URLS[stageId] ?? STAGE_BACKDROP_URLS.block;
  return ensureLoaded(url);
}

/** Cached woven linen canvas texture pattern for realistic boxing ring mat surfaces. */
export function getCanvasMatWeave(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (canvasWeavePattern) return canvasWeavePattern;
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 48;
  tile.height = 48;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.clearRect(0, 0, 48, 48);
  // Subtle woven canvas threads
  tctx.fillStyle = 'rgba(255,255,255,0.032)';
  for (let y = 0; y < 48; y += 4) {
    tctx.fillRect(0, y, 48, 1);
  }
  tctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let x = 0; x < 48; x += 6) {
    tctx.fillRect(x, 0, 1, 48);
  }
  // Micro grit specks
  tctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 22; i++) {
    const px = (i * 19 + 7) % 48;
    const py = (i * 31 + 11) % 48;
    tctx.fillRect(px, py, 2, 1);
  }

  canvasWeavePattern = ctx.createPattern(tile, 'repeat');
  return canvasWeavePattern;
}

/** Dynamic stage-matched Capcom Street Fighter rim & atmospheric lighting palette. */
export function getStageLightingPalette(stageId: StageId): StageLightingPalette {
  if (stageId === 'block' || stageId === 'subsector') {
    return {
      keyLight: 'rgba(254, 215, 170, 0.34)',
      rimLeft: 'rgba(251, 191, 36, 0.78)',
      rimRight: 'rgba(249, 115, 22, 0.42)',
      ambientShadow: 'rgba(20, 12, 8, 0.45)',
      dustColor: 'rgba(253, 230, 138, 0.65)',
      floorSheen: 'rgba(251, 191, 36, 0.24)',
      hazeTop: 'rgba(24, 15, 10, 0.28)',
      hazeBottom: 'rgba(18, 12, 9, 0.62)',
    };
  }
  if (stageId === 'district' || stageId === 'state') {
    return {
      keyLight: 'rgba(224, 242, 254, 0.3)',
      rimLeft: 'rgba(56, 189, 248, 0.76)',
      rimRight: 'rgba(251, 191, 36, 0.62)',
      ambientShadow: 'rgba(12, 18, 36, 0.42)',
      dustColor: 'rgba(224, 242, 254, 0.55)',
      floorSheen: 'rgba(125, 211, 252, 0.22)',
      hazeTop: 'rgba(10, 16, 30, 0.26)',
      hazeBottom: 'rgba(12, 16, 28, 0.58)',
    };
  }
  if (stageId === 'country' || stageId === 'regional') {
    return {
      keyLight: 'rgba(186, 230, 253, 0.34)',
      rimLeft: 'rgba(34, 211, 238, 0.85)',
      rimRight: 'rgba(250, 204, 21, 0.65)',
      ambientShadow: 'rgba(8, 15, 32, 0.44)',
      dustColor: 'rgba(186, 230, 253, 0.65)',
      floorSheen: 'rgba(56, 189, 248, 0.26)',
      hazeTop: 'rgba(8, 15, 30, 0.22)',
      hazeBottom: 'rgba(10, 15, 28, 0.56)',
    };
  }
  // World Finals colosseum
  return {
    keyLight: 'rgba(254, 249, 195, 0.38)',
    rimLeft: 'rgba(253, 224, 71, 0.88)',
    rimRight: 'rgba(56, 189, 248, 0.72)',
    ambientShadow: 'rgba(24, 16, 6, 0.4)',
    dustColor: 'rgba(254, 240, 138, 0.78)',
    floorSheen: 'rgba(250, 204, 21, 0.3)',
    hazeTop: 'rgba(20, 14, 6, 0.18)',
    hazeBottom: 'rgba(16, 12, 8, 0.52)',
  };
}
