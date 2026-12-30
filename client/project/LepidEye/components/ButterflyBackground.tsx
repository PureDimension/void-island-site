"use client";

import { useEffect, useRef } from "react";
import styles from "./ButterflyBackground.module.css";
const count = 8;
const random = (min: number, max: number) => min + Math.random() * (max - min);

// Coordinates are viewport fractions, so resizing preserves each flight's progress.
function flightPath(index: number) {
  const lane = index / (count - 1);
  const fromLeft = index % 2 === 0;
  const toRight = index % 3 !== 1;
  const start = fromLeft ? [-0.15, 0.24 + lane * 0.42] : [random(0.08, 0.58), 1.15];
  const end = toRight ? [1.15, 0.14 + lane * 0.56] : [random(0.42, 0.92), -0.15];
  return [start, [start[0] + random(0.08, 0.2), start[1] - random(0.15, 0.3)], [end[0] - random(0.1, 0.25), end[1] + random(0.08, 0.25)], end];
}
export default function ButterflyBackground() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const flights = (Array.from(layer.current!.children) as HTMLElement[]).map((element, index) => ({
      element,
      index,
      path: flightPath(index)
    }));
    function position(flight: (typeof flights)[number]) {
      const points = flight.path.map(([x, y]) => `${x * window.innerWidth} ${y * window.innerHeight}`);
      flight.element.style.offsetPath = `path("M ${points[0]} C ${points.slice(1).join(", ")}")`;
    }
    function resize() {
      flights.forEach(position);
    }
    function nextFlight(event: AnimationEvent) {
      const flight = flights.find(item => item.element === event.target);
      if (flight) {
        flight.path = flightPath(flight.index);
        position(flight);
      }
    }
    flights.forEach(({
      element,
      index
    }) => {
      const duration = random(5, 7);
      element.style.width = `${random(48, 86)}px`;
      element.style.setProperty("--duration", `${duration}s`);
      element.style.setProperty("--delay", `${-duration * index / count}s`);
    });
    resize();
    const container = layer.current!;
    container.addEventListener("animationiteration", nextFlight);
    window.addEventListener("resize", resize);
    return () => {
      container.removeEventListener("animationiteration", nextFlight);
      window.removeEventListener("resize", resize);
    };
  }, []);
  return <div ref={layer} className={styles.layer} aria-hidden="true">
    {Array.from({
      length: count
    }, (_, index) => <div key={index} className={styles.flight}>
      {/* A single SVG keeps its own glow and original aspect ratio. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/butterfly-glow.svg" alt="" className={styles.sprite} draggable={false} />
    </div>)}
  </div>;
}
