"use client";

import { Tabs } from "#shared/ui";
import { Checker } from "../_components/contrast-check/Checker.tsx";
import { FocusCheck } from "../_components/contrast-check/FocusCheck.tsx";
import { ImageCheck } from "../_components/contrast-check/ImageCheck.tsx";
import { Matrix } from "../_components/contrast-check/Matrix.tsx";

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
