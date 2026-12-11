import type { ProjectImage } from '@/lib/api/types';
import { coverSizes } from '@/lib/images';

/**
 * The portfolio's editorial bento, ONE source for the layout (CSS reads `data-slot` / `data-md`) and the
 * image `sizes` (so the browser downloads the width the card really shows).
 *
 *   lg (12 cols), cycle of 5:  [wide 7 | narrow 5]  [third 4 | third 4 | third 4]
 *   md (2 cols),  cycle of 3:  [full]  [half | half]
 *   phones: one column, 4:3
 *
 * Media boxes: wide 16:10, narrow = the same height as wide (8:7), thirds 4:3; md full 16:9, half 4:5.
 */
export type LgSlot = 'wide' | 'narrow' | 'third';
export type MdSlot = 'full' | 'half';

export function bentoSlot(index: number): { lg: LgSlot; md: MdSlot } {
  const i5 = index % 5;
  return {
    lg: i5 === 0 ? 'wide' : i5 === 1 ? 'narrow' : 'third',
    md: index % 3 === 0 ? 'full' : 'half',
  };
}

/** Container width at ≥ 1280px (container-page content width). */
const CONTAINER = 1232;
const GAP = 24;

const LG: Record<LgSlot, { width: number; ratio: number }> = {
  wide: { width: (CONTAINER - GAP) * (7 / 12), ratio: 16 / 10 },
  narrow: { width: (CONTAINER - GAP) * (5 / 12), ratio: 8 / 7 },
  third: { width: (CONTAINER - 2 * GAP) / 3, ratio: 4 / 3 },
};
const MD: Record<MdSlot, { vw: number; ratio: number }> = {
  full: { vw: 92, ratio: 16 / 9 },
  half: { vw: 45, ratio: 4 / 5 },
};

/** `sizes` for a card in a bento slot (accounts for object-cover crops via coverSizes). */
export function bentoSizes(cover: Pick<ProjectImage, 'width' | 'height'> | null, index: number): string {
  const slot = bentoSlot(index);
  const lg = LG[slot.lg];
  const md = MD[slot.md];
  return coverSizes(cover, [
    { media: '(min-width: 1280px)', width: Math.round(lg.width), unit: 'px', boxRatio: lg.ratio },
    { media: '(min-width: 1024px)', width: Math.round((lg.width / CONTAINER) * 94), unit: 'vw', boxRatio: lg.ratio },
    { media: '(min-width: 768px)', width: md.vw, unit: 'vw', boxRatio: md.ratio },
    { media: null, width: 92, unit: 'vw', boxRatio: 4 / 3 },
  ]);
}

/** `sizes` for a card in a plain row of thirds (related projects, category row): 3 / 2 / 1 per row. */
export function rowSizes(cover: Pick<ProjectImage, 'width' | 'height'> | null): string {
  return coverSizes(cover, [
    { media: '(min-width: 1280px)', width: Math.round(LG.third.width), unit: 'px', boxRatio: 4 / 3 },
    { media: '(min-width: 1024px)', width: 31, unit: 'vw', boxRatio: 4 / 3 },
    { media: '(min-width: 640px)', width: 46, unit: 'vw', boxRatio: 4 / 3 },
    { media: null, width: 82, unit: 'vw', boxRatio: 4 / 3 },
  ]);
}
