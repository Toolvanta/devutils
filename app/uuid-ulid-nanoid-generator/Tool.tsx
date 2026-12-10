"use client";

import { useState } from "react";
import { downloadText } from "#shared/core";
import { Field, useNumber } from "#shared/ui";
import { generate, NANO_ALPHABET, type IdKind } from "../../lib/encodehash/ids";
import { Area, CopyButton } from "../_components/bits";

const KINDS: { id: IdKind; label: string }[] = [
  { id: "uuid4", label: "UUID v4 (random)" },
  { id: "uuid7", label: "UUID v7 (time-ordered)" },
  { id: "ulid", label: "ULID" },
  { id: "nanoid", label: "NanoID" },
];

export function Tool() {
  const [kind, setKind] = useState<IdKind>("uuid4");
  const count = useNumber(10);
  const size = useNumber(21);
  const [alphabet, setAlphabet] = useState(NANO_ALPHABET);
  const [upper, setUpper] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [error, setError] = useState("");

  const run = () => {
    try {
      const list = generate(kind, count.value || 1, { size: size.value, alphabet });
      setIds(upper && kind.startsWith("uuid") ? list.map((x) => x.toUpperCase()) : list);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const text = ids.join("\n");
  return (
    <div>
      <div className="tk-fields">
        <Field label="Type">
          <select value={kind} onChange={(e) => setKind(e.target.value as IdKind)}>
            {KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="How many" hint="1 to 10,000">
          <input {...count.props} min={1} max={10000} step={1} />
        </Field>
        {kind === "nanoid" && (
          <>
            <Field label="Length">
              <input {...size.props} min={1} max={1024} step={1} />
            </Field>
            <Field label="Alphabet">
              <input value={alphabet} onChange={(e) => setAlphabet(e.target.value)} />
            </Field>
          </>
        )}
        {kind.startsWith("uuid") && (
          <Field label="Case">
            <select value={upper ? "upper" : "lower"} onChange={(e) => setUpper(e.target.value === "upper")}>
              <option value="lower">lowercase</option>
              <option value="upper">UPPERCASE</option>
            </select>
          </Field>
        )}
      </div>
      <div className="tk-actions">
        <button type="button" className="tk-btn tk-btn-dark" onClick={run}>
          Generate
        </button>
        <CopyButton text={text} label="Copy all" />
        <button
          type="button"
          className="tk-btn tk-btn-ghost tk-btn-sm"
          disabled={!ids.length}
          onClick={() => downloadText(text + "\n", `${kind}-ids.txt`)}
        >
          Download .txt
        </button>
      </div>
      {error && <p className="tk-error">{error}</p>}
      {ids.length > 0 && <Area label={`${ids.length} IDs`} value={text} readOnly style={{ minHeight: 260 }} />}
      <p className="tk-muted">
        All IDs use the browser&apos;s cryptographic random generator. ULIDs from one batch sort in creation order.
      </p>
    </div>
  );
}
