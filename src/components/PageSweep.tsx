"use client";

import { GlimmProvider, useGlimm } from "glimm/next";
import { createShader } from "glimm";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

const curve = 0.105;

// A small, reusable height map. Red and green encode horizontal and vertical
// refraction. Only the position changes during the reveal.
function lens(down: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const u = (2 * x) / canvas.width - 1;
      const d =
        ((y / canvas.height - 0.5) * 0.6 + (down ? 1 : -1) * curve * u * u) /
        0.08;
      const bend = d * Math.exp(-d * d) * 280;
      const i = 4 * (y * canvas.width + x);
      pixels.data[i] = 128 + (down ? 1 : -1) * 0.17 * u * bend;
      pixels.data[i + 1] = 128 + bend;
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

function glass(options: Parameters<typeof createShader>[0]) {
  const band = createShader({ ...options, curve, feather: 0 });
  if (!band) return null;
  const map = document.getElementById("page-lens-map");
  const maps = [lens(false), lens(true)];
  let direction: boolean | undefined;
  return {
    ...band,
    setProgress(p: number) {
      band.setProgress(p);
      const travel = band.getTravel?.();
      if (!travel || !map) return;
      const down = travel.direction === "ttb";
      if (down !== direction) {
        direction = down;
        map.setAttribute("href", maps[Number(down)]);
      }
      const position = travel.start + p * (travel.end - travel.start);
      map.setAttribute("y", String((down ? position : 1 - position) - 0.3));
    },
  };
}

function Entrance() {
  const { sweep } = useGlimm();
  const pathname = usePathname();
  const previous = useRef(pathname);
  const cover = useRef<HTMLDivElement>(null);

  useEffect(() => {
    previous.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const reveal = () => {
      if (cover.current) cover.current.hidden = true;
    };
    const frame = requestAnimationFrame(() => {
      if (
        document.hidden ||
        window.scrollY ||
        performance.now() > 1500 ||
        location.hash
      ) {
        reveal();
        return;
      }
      sweep(reveal, { sweepMs: 980 }).done.finally(reveal);
    });
    const onHistory = () => {
      const next = window.location.pathname;
      if (next === previous.current) return;
      const deeper =
        next.split("/").filter(Boolean).length >
        previous.current.split("/").filter(Boolean).length;
      sweep(reveal, { direction: deeper ? "btt" : "ttb" });
    };
    window.addEventListener("popstate", onHistory);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", onHistory);
    };
  }, [sweep]);

  return (
    <>
      <div ref={cover} className="intro-paper" aria-hidden />
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter
          x="0"
          y="0"
          width="1"
          height="1"
          id="page-lens"
          primitiveUnits="objectBoundingBox"
          colorInterpolationFilters="sRGB"
        >
          <feFlood result="neutral" floodColor="#808080" />
          <feImage
            result="lens"
            id="page-lens-map"
            x="0"
            width="1"
            height="0.6"
            preserveAspectRatio="none"
          />
          <feMerge result="field">
            <feMergeNode in="neutral" />
            <feMergeNode in="lens" />
          </feMerge>
          <feDisplacementMap
            in="SourceGraphic"
            in2="field"
            scale="0.022"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
    </>
  );
}

export default function PageSweep({ children }: { children: ReactNode }) {
  return (
    <GlimmProvider
      direction="btt"
      palette={{
        a: [1, 0.67, 0.36],
        b: [0.04, 0.24, 0.21],
        c: [1, 1, 1],
        d: [0.6, 0.59, 0.38],
      }}
      sweepMs={850}
      easing={(t) => 0.35 * t + (0.65 * (1 - Math.cos(Math.PI * t))) / 2}
      outroMs={60}
      brightness={0.97}
      peakAlpha={0.78}
      bandTight={58}
      rippleAmount={0.55}
      waveSpeed={0.6}
      shaderFactory={glass}
    >
      <Entrance />
      {children}
    </GlimmProvider>
  );
}
