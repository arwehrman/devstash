"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";

interface FadeInProps {
  children: React.ReactNode;
  className?: string;
}

// Fades its children in once, when they first scroll into view. They stay visible without
// JavaScript and with reduced motion.
export function FadeIn({ children, className }: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsVisible(true);
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        "transition-[opacity,translate] duration-600 ease-out motion-reduce:transition-none",
        !isVisible &&
          "translate-y-5 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 noscript:translate-y-0 noscript:opacity-100",
        className,
      )}
    >
      {children}
    </div>
  );
}
