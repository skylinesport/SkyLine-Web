import { useLayoutEffect, useRef, useState } from 'react';

// The clan emblem badge, ported from the app's ClanBadge so the public page
// prints the tag on the shield's nameplate exactly as the app does.
//
// Each emblem fits its *shield* (the `crop` region, not the whole PNG) into a
// box of ratio BOX_RATIO, then the tag is laid over the `plate` rectangle —
// both measured in the source file's pixels, so the maths scales with any
// export size. The art sits on black and blends with `lighten` so the card
// shows through instead of leaving a dark square. Metadata mirrors the app's
// src/components/clan/emblems.ts; keep the two in sync when art changes.

type Rect = { x: number; y: number; w: number; h: number };
type EmblemArt = { w: number; h: number; crop: Rect; plate: Rect };

const EMBLEMS: Record<string, EmblemArt> = {
  phoenix: { w: 800, h: 800, crop: { x: 100, y: 55, w: 600, h: 680 }, plate: { x: 215, y: 568, w: 370, h: 72 } },
  wolf: { w: 160, h: 199, crop: { x: 14, y: 4, w: 132, h: 186 }, plate: { x: 34, y: 145, w: 92, h: 16 } },
  lion: { w: 200, h: 200, crop: { x: 28, y: 8, w: 146, h: 176 }, plate: { x: 46, y: 137, w: 108, h: 20 } },
  dragon: { w: 200, h: 200, crop: { x: 28, y: 2, w: 144, h: 190 }, plate: { x: 44, y: 135, w: 112, h: 18 } },
  cobra: { w: 200, h: 200, crop: { x: 26, y: 3, w: 148, h: 190 }, plate: { x: 44, y: 131, w: 112, h: 20 } },
  eagle: { w: 200, h: 200, crop: { x: 26, y: 8, w: 148, h: 180 }, plate: { x: 42, y: 131, w: 116, h: 20 } },
};

export const hasEmblemArt = (emblem: string) => emblem in EMBLEMS;

const BOX_RATIO = 1.13;
// Keep a little breathing room between the tag and the plate's rivets.
const PLATE_INSET = 0.9;

type ClanBadgeProps = {
  /** The clan tag printed on the nameplate (2–8 characters). */
  tag: string;
  emblem: string;
  /** Width of the badge's box; height is BOX_RATIO × size. */
  size?: number;
};

/** A clan's emblem artwork with its tag printed, always centred, on the nameplate. */
export function ClanBadge({ tag, emblem, size = 80 }: ClanBadgeProps) {
  const art = EMBLEMS[emblem];
  const plateRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);
  const label = tag.toUpperCase();

  // Shrink the tag to fit the plate width so it stays centred whatever its
  // length (mirrors the app's adjustsFontSizeToFit). Re-measured when the tag,
  // emblem or size changes, and once the web font has loaded.
  useLayoutEffect(() => {
    let cancelled = false;
    const fit = () => {
      const plate = plateRef.current;
      const text = textRef.current;
      if (cancelled || !plate || !text) return;
      const avail = plate.clientWidth * PLATE_INSET;
      // natural (unscaled) text width
      const natural = text.scrollWidth / (scale || 1);
      const next = natural > avail ? avail / natural : 1;
      if (Math.abs(next - scale) > 0.01) setScale(next);
    };
    fit();
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    fonts?.ready.then(fit).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, emblem, size]);

  if (!art) return null;

  const boxW = size;
  const boxH = size * BOX_RATIO;
  const k = Math.min(boxW / art.crop.w, boxH / art.crop.h); // px per source pixel
  const shieldW = art.crop.w * k;
  const shieldH = art.crop.h * k;
  const ox = (boxW - shieldW) / 2 - art.crop.x * k;
  const oy = (boxH - shieldH) / 2 - art.crop.y * k;
  const plateH = art.plate.h * k;

  return (
    <div className="relative shrink-0" style={{ width: boxW, height: boxH }} aria-hidden>
      {/* Art on black; 'lighten' lets the card show through the black margin. */}
      <img
        src={`/clan-emblems/${emblem}.png`}
        alt=""
        loading="lazy"
        className="pointer-events-none absolute"
        style={{ width: art.w * k, height: art.h * k, left: ox, top: oy, mixBlendMode: 'lighten' }}
      />
      {/* The tag, printed onto the nameplate — centred on both axes, any length. */}
      <div
        ref={plateRef}
        className="absolute flex items-center justify-center overflow-hidden"
        style={{ left: ox + art.plate.x * k, top: oy + art.plate.y * k, width: art.plate.w * k, height: plateH }}
      >
        <span
          ref={textRef}
          className="font-display font-extrabold uppercase text-white"
          style={{
            fontSize: plateH * 0.6,
            lineHeight: 1,
            letterSpacing: plateH * 0.05,
            whiteSpace: 'nowrap',
            // Nudge down ~0.14em: uppercase caps sit high in the line box (empty
            // descender space), so flex-centring alone reads high on the plate.
            // Placed before scale() so it tracks a shrunk (long) tag too.
            transform: `scale(${scale}) translateY(0.14em)`,
            transformOrigin: 'center',
            textShadow: '0 1px 2px rgba(0,0,0,0.6)',
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
