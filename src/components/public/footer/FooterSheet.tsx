// src/components/public/footer/FooterSheet.tsx
import { useLayoutEffect, useRef } from 'react';
import { GlassLens } from '@/components/public/GlassLens';

/** SVG path of a rounded rectangle; `bottom` is the radius of the two lower corners. */
function roundedRect(x: number, y: number, w: number, h: number, top: number, bottom = top): string {
  return (
    `M${x + top} ${y}H${x + w - top}a${top} ${top} 0 0 1 ${top} ${top}` +
    `V${y + h - bottom}a${bottom} ${bottom} 0 0 1 ${-bottom} ${bottom}` +
    `H${x + bottom}a${bottom} ${bottom} 0 0 1 ${-bottom} ${-bottom}` +
    `V${y + top}a${top} ${top} 0 0 1 ${top} ${-top}Z`
  );
}

/**
 * Full-width glass behind the footer cards, same blur as the header. It has a hole exactly
 * under every card: a card would otherwise look through this glass too, and take on its
 * blur and tint. Must sit next to the cards, not around them.
 */
export function FooterSheet() {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const sheet = ref.current;
    const cards = sheet?.parentElement?.querySelectorAll<HTMLElement>('.footer-intellect__panel');
    if (!sheet || !cards) return;
    const cut = () => {
      const box = sheet.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(sheet).borderTopLeftRadius) || 0;
      const holes = Array.from(cards, (card) => {
        const r = card.getBoundingClientRect();
        const cardRadius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
        return roundedRect(r.left - box.left, r.top - box.top, r.width, r.height, cardRadius);
      });
      const outline = roundedRect(0, 0, box.width, box.height, radius, 0);
      const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}" height="${box.height}">` +
        `<path fill-rule="evenodd" d="${outline}${holes.join('')}"/></svg>`;
      sheet.style.setProperty('--sheet-shape', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    };
    cut();
    const observer = new ResizeObserver(cut);
    observer.observe(sheet);
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="footer-intellect__sheet" aria-hidden="true">
      <GlassLens bezel={22} strength={36} />
    </div>
  );
}
