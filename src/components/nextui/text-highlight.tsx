"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type TextHighlightProps = {
  children: ReactNode;
  /** Wait before the sweep starts, in ms */
  delay?: number;
  /** Time the sweep takes, in ms */
  duration?: number;
  className?: string;
  markerColor?: string;
  fromColor?: string;
  toColor?: string;
};

/**
 * Inline marker that sweeps left to right behind its text once it scrolls into
 * view. The text starts in `fromColor` and turns `toColor` as the marker passes.
 * Shows fully painted for reduced motion.
 */
export function TextHighlight({
  children,
  delay = 300,
  duration = 1400,
  className,
  markerColor = "#e4a71f",
  fromColor = "#1c1917",
  toColor = "#ffffff",
}: TextHighlightProps) {
  const [el, setEl] = useState<HTMLSpanElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        io.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [el]);

  const ease = `${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`;

  return (
    <span
      ref={setEl}
      className={cn(
        "inline-grid rounded-md bg-no-repeat py-0.5 [box-decoration-break:clone]",
        "motion-reduce:!bg-[length:100%_100%] motion-reduce:transition-none",
        className,
      )}
      style={{
        // A gradient layer (not background-color) so the sweep can animate its size.
        backgroundImage: `linear-gradient(${markerColor}, ${markerColor})`,
        backgroundSize: shown ? "100% 100%" : "0% 100%",
        backgroundPosition: "0 0",
        transition: `background-size ${ease}`,
      }}
    >
      {/* Two copies of the text stacked in one grid cell so wrapped lines stay aligned.
          Clip edges move with the sweep: fromColor where the marker has not reached, toColor where it has. */}
      <span
        className="col-start-1 row-start-1 px-1.5 motion-reduce:!transition-none motion-reduce:![clip-path:inset(0_0_0_100%)]"
        style={{
          color: fromColor,
          clipPath: shown ? "inset(0 0 0 100%)" : "inset(0 0 0 0)",
          transition: `clip-path ${ease}`,
        }}
      >
        {children}
      </span>
      <span
        aria-hidden
        className="pointer-events-none col-start-1 row-start-1 px-1.5 motion-reduce:!transition-none motion-reduce:![clip-path:inset(0)]"
        style={{
          color: toColor,
          clipPath: shown ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
          transition: `clip-path ${ease}`,
        }}
      >
        {children}
      </span>
    </span>
  );
}
