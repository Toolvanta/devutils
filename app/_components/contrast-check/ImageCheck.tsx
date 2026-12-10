"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Slider, useLocalState } from "#shared/ui";
import { parseOpaque, toHex } from "../../../lib/huedesk/contrast-check/color.ts";
import { analyseRegion } from "../../../lib/huedesk/contrast-check/region.ts";
import { formatRatio, meets } from "../../../lib/huedesk/contrast-check/wcag.ts";
import { ColorField, PassBadge, Swatch, cssColor } from "./kit.tsx";

const MAX_SIDE = 900;

type Loaded = { url: string; data: Uint8ClampedArray; w: number; h: number; name: string };

export function ImageCheck() {
  const [text, setText] = useLocalState<string>("contrast-check:image-text", "#ffffff");
  const [box, setBox] = useState({ x: 10, y: 10, w: 60, h: 25 });
  const [img, setImg] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const urlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const load = (file: File | undefined) => {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("That file is not an image. Choose a PNG, JPEG, WebP, GIF or SVG file.");
      return;
    }
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(el.naturalWidth, el.naturalHeight));
      const w = Math.max(1, Math.round(el.naturalWidth * scale));
      const h = Math.max(1, Math.round(el.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) {
        URL.revokeObjectURL(url);
        setError("Your browser could not read pixels from this image.");
        return;
      }
      ctx.drawImage(el, 0, 0, w, h);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = url;
      setImg({ url, data: ctx.getImageData(0, 0, w, h).data, w, h, name: file.name });
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      setError("This image could not be decoded.");
    };
    el.src = url;
  };

  const textRgb = parseOpaque(text);
  const stats = useMemo(
    () =>
      img && textRgb
        ? analyseRegion(img.data, img.w, img.h, { x: box.x / 100, y: box.y / 100, w: box.w / 100, h: box.h / 100 }, textRgb)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [img, box, text],
  );
  const setBoxField = (k: "x" | "y" | "w" | "h", v: number) =>
    setBox((b) => {
      const next = { ...b, [k]: v };
      next.x = Math.min(next.x, 100 - Math.min(next.w, 100));
      next.y = Math.min(next.y, 100 - Math.min(next.h, 100));
      if (k === "w") next.x = Math.min(b.x, 100 - v);
      if (k === "h") next.y = Math.min(b.y, 100 - v);
      return next;
    });

  return (
    <div className="cc-stack">
      <p className="cc-hint">
        Text over a photo or gradient has no single contrast ratio. Load an image, mark where the text will sit, and see the worst-case pixel. The image never leaves your browser.
      </p>
      <label className="tk-field">
        <span className="tk-field-label">Image</span>
        <input className="cc-input" type="file" accept="image/*" onChange={(e) => load(e.target.files?.[0])} />
      </label>
      {error && (
        <p className="cc-err" role="alert">
          {error}
        </p>
      )}
      {img && (
        <>
          <ColorField label="Text colour" value={text} onChange={setText} />
          <div className="cc-grid-2">
            <Slider label="Box left" value={box.x} min={0} max={100} step={1} unit="%" onChange={(v) => setBoxField("x", v)} />
            <Slider label="Box top" value={box.y} min={0} max={100} step={1} unit="%" onChange={(v) => setBoxField("y", v)} />
            <Slider label="Box width" value={box.w} min={1} max={100} step={1} unit="%" onChange={(v) => setBoxField("w", v)} />
            <Slider label="Box height" value={box.h} min={1} max={100} step={1} unit="%" onChange={(v) => setBoxField("h", v)} />
          </div>
          <div className="cc-img-wrap">
            <img src={img.url} alt={`Uploaded image ${img.name}, with the text area marked`} />
            <div
              className="cc-box"
              style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${Math.min(box.w, 100 - box.x)}%`, height: `${Math.min(box.h, 100 - box.y)}%`, color: cssColor(text, "#fff") }}
              aria-hidden="true"
            >
              Sample text
            </div>
          </div>
          <div role="status" aria-live="polite" className="cc-panel">
            {!textRgb ? (
              <p className="cc-err">Enter a valid text colour.</p>
            ) : stats && stats.worst && stats.best ? (
              <>
                <h3>Worst case in the box</h3>
                <div className="cc-fixrow">
                  <Swatch large color={toHex(stats.worst.rgb)} label="Worst-case background pixel" />
                  <div>
                    <p className="cc-ratio" style={{ fontSize: 40 }}>
                      {formatRatio(stats.worst.ratio)}
                    </p>
                    <p className="cc-hint">lowest ratio, against pixel {toHex(stats.worst.rgb)}</p>
                  </div>
                  <PassBadge ok={meets(stats.worst.ratio, 4.5)} passText="AA normal text everywhere" failText="Fails AA normal text somewhere" />
                  <PassBadge ok={meets(stats.worst.ratio, 3)} passText="AA large text everywhere" failText="Fails large text somewhere" />
                </div>
                <p>
                  {(stats.failAA * 100).toFixed(1)}% of the {stats.pixels.toLocaleString()} sampled pixels are under 4.5:1, and {(stats.failLarge * 100).toFixed(1)}% are under 3:1. Best case {formatRatio(stats.best.ratio)}.
                </p>
                <p className="cc-hint">A single noisy pixel can dominate the worst case; use the failing percentage to judge how widespread the problem is. Adding a solid or semi-opaque panel behind the text is the usual fix.</p>
              </>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
