"use client";

import dynamic from "next/dynamic";
import { Tabs } from "#shared/ui";
import { Checker } from "../_components/contrast-check/Checker.tsx";

// The three secondary tabs load only when opened, so the Checker is the only tab in the first-load bundle.
const loading = () => <p className="tk-muted" role="status">Loading this tab...</p>;
const Matrix = dynamic(() => import("../_components/contrast-check/Matrix.tsx").then((m) => m.Matrix), { loading });
const ImageCheck = dynamic(() => import("../_components/contrast-check/ImageCheck.tsx").then((m) => m.ImageCheck), { loading });
const FocusCheck = dynamic(() => import("../_components/contrast-check/FocusCheck.tsx").then((m) => m.FocusCheck), { loading });

export function Tool() {
  return (
    <Tabs
      label="Contrast tools"
      items={[
        { id: "check", label: "Checker", content: <Checker /> },
        { id: "matrix", label: "Palette matrix", content: <Matrix /> },
        { id: "image", label: "Text on image", content: <ImageCheck /> },
        { id: "focus", label: "Focus indicator", content: <FocusCheck /> },
      ]}
    />
  );
}
