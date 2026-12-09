import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Instant hover/focus tooltip for icon buttons (replaces the slow native `title`).
// Rendered in a portal with fixed positioning so it is never clipped by scroll containers
// (e.g. the water-tests table) or offset by ancestors that create a containing block
// (the header's backdrop blur). Clamped to the viewport; flips below when there is no room above.
// Hidden on pointer down, so touch taps don't leave a tooltip behind.
//
// Usage: <Tooltip label={t.deleteItem}><button aria-label={t.deleteItem}>…</button></Tooltip>
// Keep an aria-label on the button itself: the tooltip is visual only.
export default function Tooltip({ label, children, className = '' }) {
  const anchorRef = useRef(null);
  const tipRef = useRef(null);
  const [anchor, setAnchor] = useState(null); // anchor rect while visible

  const show = () => {
    if (!label || !anchorRef.current) return;
    const r = anchorRef.current.getBoundingClientRect();
    setAnchor({ centerX: r.left + r.width / 2, top: r.top, bottom: r.bottom });
  };
  const hide = () => setAnchor(null);

  // Position after the tooltip has rendered and can be measured.
  useLayoutEffect(() => {
    const tip = tipRef.current;
    if (!anchor || !tip) return;
    const margin = 6;
    const left = Math.min(Math.max(anchor.centerX - tip.offsetWidth / 2, 4), window.innerWidth - tip.offsetWidth - 4);
    let top = anchor.top - tip.offsetHeight - margin;
    if (top < 4) top = anchor.bottom + margin;
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    tip.style.opacity = '1';
  }, [anchor]);

  return (
    <span
      ref={anchorRef}
      className={`inline-flex ${className}`}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onPointerDown={hide}
    >
      {children}
      {anchor &&
        createPortal(
          <span
            ref={tipRef}
            role="tooltip"
            style={{ position: 'fixed', left: 0, top: 0, opacity: 0 }}
            className="z-[100] pointer-events-none w-max max-w-[240px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium leading-snug px-2.5 py-1.5 shadow-lg transition-opacity duration-100 text-start"
          >
            {label}
          </span>,
          document.body
        )}
    </span>
  );
}
