"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "../state/theme";
import styles from "./Loading.module.css";

export default function Loading({ label = "正在翻开新的一页" }) {
  const { isDarkMode } = useTheme();
  const orbit = useRef<HTMLDivElement>(null);
  const innerRing = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const points = Array.from(orbit.current!.children) as HTMLElement[];
    const ring = innerRing.current!;
    const colors = points.map(point => getComputedStyle(point).getPropertyValue("--tone"));
    let frame: number;
    function start() {
      cancelAnimationFrame(frame);
      points.forEach(point => point.style.setProperty("--wave", "0"));
      ring.style.transform = "rotate(0rad)";
      ring.style.borderBottomColor = colors[0];
      if (motion.matches) return;
      const startTime = performance.now();
      function animate(now: number) {
        const phase = (now - startTime) / 2000 * Math.PI * 2;
        // Continuous clockwise motion: slowest at the top, fastest at the bottom.
        const angle = phase - 0.4 * Math.sin(phase);
        points.forEach((point, index) => {
          const offset = angle - index * Math.PI / 3;
          const distance = Math.abs(Math.atan2(Math.sin(offset), Math.cos(offset)));
          // A broad falloff lets both neighboring pairs rise with the nearest point.
          const wave = (1 + Math.cos(distance)) / 2;
          point.style.setProperty("--wave", wave.toFixed(4));
        });
        // Keep the same speed curve, with 277° counterclockwise per wave cycle.
        ring.style.transform = `rotate(${-angle * 277 / 360}rad)`;
        // One wave revolution per color step; six revolutions complete the palette.
        const colorPosition = (now - startTime) / 2000;
        const colorIndex = Math.floor(colorPosition) % colors.length;
        const nextColor = (colorIndex + 1) % colors.length;
        const blend = (colorPosition % 1) * 100;
        ring.style.borderBottomColor = `color-mix(in srgb, ${colors[colorIndex]}, ${colors[nextColor]} ${blend}%)`;
        frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }
    start();
    motion.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", start);
    };
  }, []);
  return (
    <div
      className={`${styles.loading} ${styles.page} ${isDarkMode ? styles.dark : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.content}>
        <div className={styles.emblem} aria-hidden="true">
          <div ref={orbit} className={styles.orbit}>
            {Array.from({ length: 6 }, (_, index) => <i key={index} className={styles.star} />)}
          </div>
          <div ref={innerRing} className={styles.innerRing} />
        </div>
        <p className={styles.title}>{label}</p>
        <p className={styles.hint}>故事正在抵达，请稍候</p>
      </div>
      <p className={styles.signature} aria-hidden="true">空岛 · VOID ISLAND</p>
    </div>
  );
}
