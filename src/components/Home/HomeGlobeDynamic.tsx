"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const HomeGlobe = dynamic(
  () => import("@/components/Home/HomeGlobe").then((m) => m.HomeGlobe),
  { ssr: false, loading: () => null },
);

export function HomeGlobeDynamic() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const saveData = Boolean(
      (navigator as { connection?: { saveData?: boolean } }).connection?.saveData,
    );
    if (saveData) return;

    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let scheduled = false;
    let observing = true;

    const loadWhenIdle = () => {
      if (scheduled) return;
      scheduled = true;
      window.removeEventListener("load", loadWhenIdle);
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(() => setShouldLoad(true), { timeout: 2000 });
      } else {
        timeoutId = setTimeout(() => setShouldLoad(true), 0);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || !observing) return;
        observing = false;
        observer.disconnect();
        if (document.readyState === "complete") {
          loadWhenIdle();
        } else {
          window.addEventListener("load", loadWhenIdle, { once: true });
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(container);

    return () => {
      observer.disconnect();
      window.removeEventListener("load", loadWhenIdle);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div ref={containerRef} className="h-full w-full">
      {shouldLoad && <HomeGlobe />}
    </div>
  );
}
