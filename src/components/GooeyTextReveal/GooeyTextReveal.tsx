"use client";

import * as React from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, SplitText);

interface GooeyTextRevealProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  blurAmount?: number;
  onComplete?: () => void;
  className?: string;
}

export default function GooeyTextReveal({
  children,
  delay = 0.3,
  duration = 1.5,
  blurAmount = 0.35,
  onComplete,
  className,
}: GooeyTextRevealProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const callbackRef = React.useRef(onComplete);
  callbackRef.current = onComplete;

  const reactId = React.useId();
  const filterId = `veltron-gooey-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      if (
        window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
      ) {
        callbackRef.current?.();
        return;
      }

      let disposed = false;
      let split: SplitText | undefined;
      let tween: gsap.core.Tween | undefined;

      const build = () => {
        if (disposed) return;

        split = SplitText.create(container, {
          type: "lines",
          linesClass: "gooey-text-reveal-line",
          aria: "auto",
        });

        const layers = split.lines.map((line) => {
          const element = line as HTMLElement;

          element.style.display = "block";
          element.style.filter =
            `url(#${filterId}) blur(0.4px)`;

          const inner = document.createElement("span");
          inner.style.display = "inline-block";
          inner.style.willChange = "filter";

          while (element.firstChild) {
            inner.appendChild(element.firstChild);
          }

          element.appendChild(inner);
          return inner;
        });

        if (!layers.length) {
          callbackRef.current?.();
          return;
        }

        gsap.set(layers, {
          filter: `blur(${blurAmount}em)`,
        });

        tween = gsap.to(layers, {
          filter: "blur(0em)",
          delay,
          duration,
          stagger: 0.1,
          ease: "power3.out",
          onComplete: () => {
            split?.revert();
            split = undefined;
            callbackRef.current?.();
          },
        });
      };

      if (document.fonts) {
        document.fonts.ready.then(build);
      } else {
        build();
      }

      return () => {
        disposed = true;
        tween?.kill();
        split?.revert();
      };
    },
    {
      scope: containerRef,
      dependencies: [
        delay,
        duration,
        blurAmount,
        filterId,
      ],
    }
  );

  return (
    <>
      <div
        ref={containerRef}
        className={className}
      >
        {children}
      </div>

      <svg
        aria-hidden="true"
        focusable="false"
        width="0"
        height="0"
        style={{
          position: "absolute",
          pointerEvents: "none",
        }}
      >
        <defs>
          <filter
            id={filterId}
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0
                      0 1 0 0 0
                      0 0 1 0 0
                      0 0 0 255 -140"
            />
          </filter>
        </defs>
      </svg>
    </>
  );
}
