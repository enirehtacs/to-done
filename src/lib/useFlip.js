import { useLayoutEffect, useRef } from 'react';

// When items in a list change order, slide them from their old spot to the new one
// instead of jumping. Children to track need a data-flip="<id>" attribute; the list
// itself should be position: relative so offsets are measured inside it (not the page).
export function useFlip(ref) {
  const prev = useRef(new Map());
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = new Map();
    for (const el of list.querySelectorAll(':scope > [data-flip]')) {
      const id = el.dataset.flip;
      const top = el.offsetTop;
      next.set(id, top);
      const before = prev.current.get(id);
      if (!reduce && before !== undefined && Math.abs(before - top) > 2 && el.animate) {
        el.animate(
          [{ transform: `translateY(${before - top}px)`, zIndex: 1 }, { transform: 'translateY(0)', zIndex: 1 }],
          { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
      }
    }
    prev.current = next;
  });
}
