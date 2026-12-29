"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import s from "./Tablextract.module.css";

const base = "/img/blog/tablextract/";

function Film() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.4) video.pause();
        else if (!video.currentTime) void video.play().catch(() => {});
      },
      { threshold: 0.4 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);
  return (
    <figure className={s.film}>
      <video
        ref={ref}
        playsInline
        muted
        poster={base + "demo.webp"}
        src={base + "demo.mp4?v=2"}
        preload="auto"
        aria-label="tablextract converts café sales and a pdf tariff table into json"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <figcaption>
        <button
          onClick={() => {
            const v = ref.current!;
            if (v.paused)
              void v.play().catch(() => {
                v.controls = true;
              });
            else v.pause();
          }}
        >
          {playing ? "Ⅱ  pause" : "▷  play"} · 10s
        </button>
        <a href="https://context.dev/tablextract">try your own table ↗</a>
      </figcaption>
    </figure>
  );
}

type Extract = (
  source: string,
) => { records?: { cells: Record<string, string> }[] }[];
// Browser build of tablextract 0.1.0. Only this article loads the runtime and weights.
async function loadExtractor(): Promise<Extract> {
  const [runtime, response] = await Promise.all([
    import(
      /* webpackIgnore: true */ "/img/blog/tablextract/tablextract.mjs" as string
    ),
    fetch(base + "model.bin"),
  ]);
  if (!response.ok) throw Error("model unavailable");
  runtime.setModel(await response.arrayBuffer());
  return runtime.extract;
}

function Cafe() {
  const cafe = useRef<HTMLElement>(null);
  const [extract, setExtract] = useState<Extract>();
  const [failed, setFailed] = useState(false);
  const [stripped, setStripped] = useState(false);
  const [qty, setQty] = useState("143");
  useEffect(() => {
    // Keep the model off the critical path while the opening film loads.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        loadExtractor()
          .then((fn) => setExtract(() => fn))
          .catch(() => setFailed(true));
      },
      { rootMargin: "400px" },
    );
    observer.observe(cafe.current!);
    return () => observer.disconnect();
  }, []);
  const n = Number(qty);
  const headers =
    '<tr><th rowspan="2">Item</th><th colspan="2">Week</th><th rowspan="2">Total</th></tr><tr><th>Week 1</th><th>Week 2</th></tr>';
  const rows = [
    ["Espresso", 128, n, 128 + n],
    ["Croissant", 84, 91, 175],
    ["Total", 212, n + 91, 303 + n],
  ];
  const input =
    "<table>" +
    (stripped
      ? headers.replaceAll("th>", "td>").replaceAll("<th ", "<td ")
      : "<thead>" + headers + "</thead>") +
    "<tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table>";
  let output;
  if (extract && qty) {
    try {
      output = extract(input)[0]?.records?.[0]?.cells;
    } catch {
      output = undefined;
    }
  }
  return (
    <figure ref={cafe} className={s.cafe}>
      <div className={s.top}>
        <span>café sales</span>
        <button
          role="switch"
          aria-checked={stripped}
          onClick={() => setStripped(!stripped)}
        >
          strip header tags <i />
        </button>
      </div>
      <table data-plain={stripped}>
        <thead>
          <tr>
            <th rowSpan={2}>Item</th>
            <th colSpan={2}>Week</th>
            <th rowSpan={2}>Total</th>
          </tr>
          <tr>
            <th>Week 1</th>
            <th>Week 2</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>
                  {!i && j === 2 ? (
                    <input
                      aria-label="Espresso sales in week 2"
                      inputMode="numeric"
                      maxLength={4}
                      value={qty}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        if (/^\d{0,4}$/.test(e.target.value))
                          setQty(e.target.value);
                      }}
                      onBlur={() => setQty(String(n))}
                    />
                  ) : !qty && ((i === 0 && j === 3) || (i === 2 && j > 1)) ? (
                    "…"
                  ) : (
                    v
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={s.out}>
        <div className={s.top}>
          <span>first record · json</span>
          <button
            onClick={() => {
              setQty("143");
              setStripped(false);
            }}
          >
            reset ↺
          </button>
        </div>
        <div aria-live="polite" key={String(stripped)} className={s.json}>
          {output ? (
            <>
              {"{"}
              {Object.entries(output).map(([field, v], i, entries) => (
                <div key={field}>
                  &quot;{field}&quot;: <b key={v}>&quot;{v}&quot;</b>
                  {i < entries.length - 1 ? "," : ""}
                </div>
              ))}
              {"}"}
            </>
          ) : failed ? (
            "couldn’t load the model. refresh to retry."
          ) : !qty ? (
            "enter a number above"
          ) : !extract ? (
            "loading the model…"
          ) : (
            "no record found"
          )}
        </div>
      </div>
    </figure>
  );
}

const extra: Record<string, [string, string, number]> = {
  progress: [
    "the training log",
    "row macro f1 climbed from 0.911 to 0.963 over eight milestones",
    578,
  ],
  pipeline: [
    "from a table to json",
    "the parser builds the grid, trees classify rows and the assembler writes json",
    344,
  ],
  "size-sweep": [
    "model size vs. accuracy",
    "19.8 to 109.4 kb bought 0.014 row macro f1",
    562,
  ],
  "speed-vs-accuracy": [
    "speed vs. accuracy",
    "tablextract scored 0.779 f1 in 42 ms per pdf table",
    618,
  ],
  losses: [
    "the benchmarks we lost",
    "the structure benchmarks and categories where other tools won",
    662,
  ],
};

function Chart({
  name,
  alt,
  height,
}: {
  name: string;
  alt: string;
  height: number;
}) {
  const url = base + name + ".png";
  return (
    <a
      className={s.chart}
      href={url}
      aria-label={"open full size chart: " + alt}
    >
      <Image
        unoptimized
        loading="lazy"
        src={base + name + ".webp"}
        width={1520}
        height={height * 2}
        alt={alt}
      />
    </a>
  );
}

// Native lazy loading waits for closed details to open. Start decoding the
// figure when its summary approaches, so expanding it needs no round trip.
function ExpandableChart({ name }: { name: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [title, alt, height] = extra[name];
  useEffect(() => {
    const node = ref.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const image = node.querySelector("img");
        if (image) {
          image.loading = "eager";
          void image.decode().catch(() => {});
        }
      },
      { rootMargin: "500px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <details className={s.more} ref={ref}>
      <summary>{title}</summary>
      <Chart name={name} alt={alt} height={height} />
    </details>
  );
}

function Benchmarks() {
  const [pdf, setPdf] = useState(true);
  return (
    <figure className={s.bench}>
      <div className={s.toggle}>
        {["pdf", "html"].map((kind) => (
          <button
            key={kind}
            aria-pressed={pdf === (kind === "pdf")}
            onClick={() => setPdf(kind === "pdf")}
          >
            {kind}
          </button>
        ))}
      </div>
      <Chart
        key={String(pdf)}
        name={pdf ? "pdf-benchmark" : "html-benchmark"}
        height={pdf ? 658 : 584}
        alt={
          pdf
            ? "195 pdf tables. tablextract 0.779, haiku 0.691, gpt 6 luna 0.685"
            : "198 html tables. tablextract 0.891, gpt 6 luna 0.802, haiku 0.799"
        }
      />
    </figure>
  );
}

export default function Tablextract({ kind }: { kind: string }) {
  if (kind === "demo") return <Film />;
  if (kind === "play") return <Cafe />;
  if (kind === "benchmarks") return <Benchmarks />;
  if (kind === "nutrition")
    return (
      <Chart
        name="jimmy-johns"
        height={660}
        alt="the sideways jimmy john’s nutrition guide, with its rotated headers marked"
      />
    );
  if (kind === "markup")
    return (
      <Chart
        name="markup-stripped"
        height={580}
        alt="cell f1 before and after stripping header markup from the same 198 tables"
      />
    );
  const name =
    kind === "size"
      ? "size-sweep"
      : kind === "speed"
        ? "speed-vs-accuracy"
        : kind;
  return <ExpandableChart name={name} />;
}
