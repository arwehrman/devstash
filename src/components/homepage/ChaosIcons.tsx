"use client";

import { useEffect, useRef } from "react";
import { AppWindow, Bookmark, FileText, Terminal } from "lucide-react";

import {
  GitHubIcon,
  NotionIcon,
  SlackIcon,
  VsCodeIcon,
} from "@/components/brand/BrandIcons";
import {
  createChaosIcon,
  getChaosTransform,
  stepChaosIcon,
  type Point,
} from "@/lib/chaos-animation";

const ICONS = [
  NotionIcon,
  GitHubIcon,
  SlackIcon,
  VsCodeIcon,
  AppWindow,
  Terminal,
  FileText,
  Bookmark,
];

const MAX_FRAME_SECONDS = 0.05; // a slow frame can't throw icons across the box

// Runs the animation on the area's children until the returned function is called. It writes
// to the elements directly, since rendering through React on every frame would be wasteful.
function startChaos(area: HTMLElement) {
  const elements = Array.from(area.children) as HTMLElement[];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const getBounds = () => ({ width: area.clientWidth, height: area.clientHeight });

  let bounds = getBounds();
  let icons = elements.map((_, index) => createChaosIcon(index, bounds));
  let pointer: Point | null = null;
  let frameId: number | null = null;
  let lastTime = 0;
  let isOnScreen = false;

  const update = (now: number, seconds: number) => {
    icons = icons.map((icon) => stepChaosIcon(icon, bounds, seconds, pointer));
    icons.forEach((icon, index) => {
      elements[index].style.transform = getChaosTransform(icon, now / 1000);
    });
  };

  const frame = (now: number) => {
    update(now, Math.min(Math.max(0, now - lastTime) / 1000, MAX_FRAME_SECONDS));
    lastTime = now;
    frameId = requestAnimationFrame(frame);
  };

  const stop = () => {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
  };

  const updateRunning = () => {
    if (!isOnScreen || reducedMotion.matches) return stop();
    if (frameId !== null) return;
    lastTime = performance.now();
    frameId = requestAnimationFrame(frame);
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const rect = area.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const handlePointerLeave = () => {
    pointer = null;
  };

  const resizeObserver = new ResizeObserver(() => {
    bounds = getBounds();
    update(performance.now(), 0);
  });
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    updateRunning();
  });

  update(performance.now(), 0);
  area.dataset.ready = "true";
  resizeObserver.observe(area);
  visibilityObserver.observe(area);
  area.addEventListener("pointermove", handlePointerMove);
  area.addEventListener("pointerleave", handlePointerLeave);
  reducedMotion.addEventListener("change", updateRunning);

  return () => {
    stop();
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    area.removeEventListener("pointermove", handlePointerMove);
    area.removeEventListener("pointerleave", handlePointerLeave);
    reducedMotion.removeEventListener("change", updateRunning);
  };
}

// The icons are hidden until they're placed; without JavaScript they sit in a grid.
export function ChaosIcons() {
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (areaRef.current) return startChaos(areaRef.current);
  }, []);

  return (
    <div
      ref={areaRef}
      role="img"
      aria-label="Icons for Notion, GitHub, Slack, VS Code, browser tabs, a terminal, a text file and bookmarks drifting around at random"
      className="group relative h-70 overflow-hidden rounded-2xl border border-dashed border-foreground/20 md:h-auto md:min-h-100 md:flex-1 noscript:grid noscript:grid-cols-3 noscript:place-items-center"
    >
      {ICONS.map((Icon, index) => (
        // size-14 is ICON_SIZE in chaos-animation.ts.
        <span
          key={index}
          className="absolute top-0 left-0 flex size-14 items-center justify-center rounded-[0.875rem] border bg-card text-muted-foreground opacity-0 will-change-transform group-data-ready:opacity-100 noscript:static noscript:opacity-100"
        >
          <Icon className="size-6.5" />
        </span>
      ))}
    </div>
  );
}
