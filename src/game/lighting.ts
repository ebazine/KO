/**
 * Stage lighting for hand-drawn fighters.
 *
 * A fighter is drawn once onto a scratch layer, then lit: a warm key from the rig above,
 * a cool falloff toward the canvas, and a true rim light cut from the silhouette itself.
 */

interface Layer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

const layers = new Map<string, Layer>();
let slowFrames = 0;
let lightingOff = false;

function getLayer(key: string, width: number, height: number): Layer | null {
  if (typeof document === 'undefined') return null;
  let layer = layers.get(key);
  if (!layer) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    layer = {canvas, ctx};
    layers.set(key, layer);
  }
  if (layer.canvas.width !== width || layer.canvas.height !== height) {
    layer.canvas.width = width;
    layer.canvas.height = height;
  }
  return layer;
}

/** Report frame time. Phones that cannot keep up fall back to flat drawing. */
export function reportFrameTime(ms: number) {
  if (lightingOff) return;
  if (ms > 30) slowFrames += 1;
  else slowFrames = Math.max(0, slowFrames - 0.35);
  if (slowFrames > 90) lightingOff = true;
}

export interface LightRig {
  /** Left rim colour, any CSS colour. */
  rimLeft: string;
  rimRight: string;
  key?: string;
  shade?: string;
  /** Rim thickness in CSS pixels. */
  rim?: number;
  /** 0 = silhouette in the dark, 1 = fully lit. */
  exposure?: number;
}

export function drawLit(
  ctx: CanvasRenderingContext2D,
  key: string,
  rig: LightRig,
  draw: (target: CanvasRenderingContext2D) => void,
) {
  const {width, height} = ctx.canvas;
  const exposure = rig.exposure ?? 1;
  const base = lightingOff && exposure >= 1 ? null : getLayer(`${key}:base`, width, height);
  const rim = base ? getLayer('shared:rim', width, height) : null;
  if (!base || !rim) {
    draw(ctx);
    return;
  }
  const m = ctx.getTransform();
  const px = Math.max(0.5, Math.hypot(m.a, m.b));

  const b = base.ctx;
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'source-over';
  b.globalAlpha = 1;
  b.clearRect(0, 0, width, height);
  b.setTransform(m);
  draw(b);

  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalAlpha = 1;
  b.globalCompositeOperation = 'source-atop';
  const fall = b.createLinearGradient(0, height * 0.12, 0, height * 0.98);
  fall.addColorStop(0, rig.key ?? 'rgba(255, 236, 200, 0.2)');
  fall.addColorStop(0.4, 'rgba(255, 236, 200, 0)');
  fall.addColorStop(1, rig.shade ?? 'rgba(8, 10, 30, 0.42)');
  b.fillStyle = fall;
  b.fillRect(0, 0, width, height);
  if (exposure < 1) {
    b.fillStyle = `rgba(4, 6, 14, ${Math.min(1, 1 - exposure)})`;
    b.fillRect(0, 0, width, height);
  }
  b.globalCompositeOperation = 'source-over';

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(base.canvas, 0, 0);

  const edge = (rig.rim ?? 2.4) * px;
  const r = rim.ctx;
  [
    {dx: edge, dy: edge * 0.7, color: rig.rimLeft},
    {dx: -edge, dy: edge * 0.7, color: rig.rimRight},
  ].forEach(({dx, dy, color}) => {
    r.setTransform(1, 0, 0, 1, 0, 0);
    r.globalCompositeOperation = 'source-over';
    r.clearRect(0, 0, width, height);
    r.drawImage(base.canvas, 0, 0);
    r.globalCompositeOperation = 'destination-out';
    r.drawImage(base.canvas, dx, dy);
    r.globalCompositeOperation = 'source-in';
    r.fillStyle = color;
    r.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(rim.canvas, 0, 0);
  });
  ctx.restore();
}
