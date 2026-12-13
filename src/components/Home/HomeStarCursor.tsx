"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./HomeStarCursor.module.css";

const particleCount = 96;

export function HomeStarCursor() {
  const [enabled, setEnabled] = useState(false);
  const trail = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)");
    const sync = () => setEnabled(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const layer = trail.current;
    const head = dot.current;
    if (!layer || !head) return;

    const root = document.documentElement;
    let next = 0;
    let previous: { x: number; y: number; time: number } | undefined;

    function move(event: PointerEvent) {
      if (!layer || !head) return;
      if (event.pointerType !== "mouse") { reset(); return; }
      const { clientX: x, clientY: y, timeStamp: time } = event;
      head.style.transform = `translate(${x}px, ${y}px)`;
      head.toggleAttribute("data-interactive", event.target instanceof Element &&
        Boolean(event.target.closest("a[href], button:not(:disabled), summary")));
      head.hidden = false;
      root.classList.add(styles.active);
      if (previous && time - previous.time < 180) {
        const distance = Math.hypot(x - previous.x, y - previous.y);
        if (distance < 13) return;
        const steps = Math.min(8, Math.floor(distance / 13));
        for (let i = 0; i < steps; i++) {
          const px = previous.x + (x - previous.x) * i / steps;
          const py = previous.y + (y - previous.y) * i / steps;
          const drift = (Math.random() - 0.5) * 12;
          const dx = -(y - previous.y) / distance * drift;
          const dy = (x - previous.x) / distance * drift + 4;
          const particle = layer.children[next];
          next = (next + 1) % particleCount;
          particle.getAnimations().forEach(animation => animation.cancel());
          particle.animate([
            { transform: `translate(${px}px, ${py}px) scale(1)`, opacity: 0.65 },
            { offset: 0.28, opacity: 0.34 },
            { offset: 0.46, opacity: 0.43 },
            { transform: `translate(${px + dx}px, ${py + dy}px) scale(.08)`, opacity: 0 },
          ], { duration: 1000 + Math.random() * 300, easing: "ease-out" });
        }
      }
      previous = { x, y, time };
    }

    function reset() {
      previous = undefined;
      root.classList.remove(styles.active);
      if (head) head.hidden = true;
      layer?.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    }

    function leave(event: PointerEvent) {
      if (!event.relatedTarget) reset();
    }

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", reset);
    window.addEventListener("pointerout", leave);
    return () => {
      root.classList.remove(styles.active);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", reset);
      window.removeEventListener("pointerout", leave);
      reset();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <div ref={trail}>
        {Array.from({ length: particleCount }, (_, index) => (
          <i key={index} className={styles.grain} />
        ))}
      </div>
      <span ref={dot} hidden className={styles.dot} />
    </div>
  );
}
