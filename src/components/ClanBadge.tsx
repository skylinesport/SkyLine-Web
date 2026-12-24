// The clan emblem badge: the shield artwork the app ships
// (public/clan-emblems/<id>.png), rendered with its nameplate left blank — the
// clan tag is shown as text beside the name instead of printed on the plate.
//
// Each emblem fits its *shield* (the `crop` region, not the whole PNG) into a
// box of ratio BOX_RATIO, measured in the source file's pixels so the maths
// scales with any export size. The art sits on black and blends with `lighten`
// so the card shows through instead of leaving a dark square. Metadata mirrors
// the app's src/components/clan/emblems.ts.

type Rect = { x: number; y: number; w: number; h: number };
type EmblemArt = { w: number; h: number; crop: Rect };

const EMBLEMS: Record<string, EmblemArt> = {
  phoenix: { w: 800, h: 800, crop: { x: 100, y: 55, w: 600, h: 680 } },
  wolf: { w: 160, h: 199, crop: { x: 14, y: 4, w: 132, h: 186 } },
  lion: { w: 200, h: 200, crop: { x: 28, y: 8, w: 146, h: 176 } },
  dragon: { w: 200, h: 200, crop: { x: 28, y: 2, w: 144, h: 190 } },
  cobra: { w: 200, h: 200, crop: { x: 26, y: 3, w: 148, h: 190 } },
  eagle: { w: 200, h: 200, crop: { x: 26, y: 8, w: 148, h: 180 } },
};

export const hasEmblemArt = (emblem: string) => emblem in EMBLEMS;

const BOX_RATIO = 1.13;

type ClanBadgeProps = {
  emblem: string;
  /** Width of the badge's box; height is BOX_RATIO × size. */
  size?: number;
};

/** A clan's emblem shield (nameplate left blank). */
export function ClanBadge({ emblem, size = 80 }: ClanBadgeProps) {
  const art = EMBLEMS[emblem];
  if (!art) return null;

  const boxW = size;
  const boxH = size * BOX_RATIO;
  const k = Math.min(boxW / art.crop.w, boxH / art.crop.h); // px per source pixel
  const shieldW = art.crop.w * k;
  const shieldH = art.crop.h * k;
  const ox = (boxW - shieldW) / 2 - art.crop.x * k;
  const oy = (boxH - shieldH) / 2 - art.crop.y * k;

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
    </div>
  );
}
