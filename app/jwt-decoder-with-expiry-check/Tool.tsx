"use client";

import { useEffect, useState } from "react";
import { Field } from "#shared/ui";
import { buildJwt, claimWarnings, decodeJwt, HS_ALGS, timeClaims, tokenState, verifyJwt, type HsAlg } from "../../lib/encodehash/jwt";
import { Area, CopyButton, mono } from "../_components/bits";

const pretty = (v: unknown) => JSON.stringify(v, null, 2);

function Decoder() {
  const [token, setToken] = useState("");
  const [secret, setSecret] = useState("");
  const [verified, setVerified] = useState<string>("");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  let decoded: ReturnType<typeof decodeJwt> | null = null;
  let error = "";
  if (token.length > 100_000) error = "Token is too long (over 100,000 characters).";
  else if (token.trim()) {
    try {
      decoded = decodeJwt(token);
    } catch (e) {
      error = (e as Error).message;
    }
  }

  useEffect(() => {
    let live = true;
    setVerified("");
    if (!decoded || !secret) return;
    verifyJwt(token, secret).then(
      (ok) => live && setVerified(ok ? "✓ Signature verified" : "✗ Invalid signature for this secret"),
      (e: Error) => live && setVerified(e.message),
    );
    return () => {
      live = false;
    };
    // decoded is derived from token
  }, [token, secret]);

  return (
    <div>
      <Area label="JWT" value={token} onChange={(e) => setToken(e.target.value)} placeholder="eyJhbGciOi…" style={{ minHeight: 100 }} />
      {error && <p className="tk-error">{error}</p>}
      {decoded && (
        <>
          <Area label="Header" value={pretty(decoded.header)} readOnly style={{ minHeight: 90 }} />
          <Area label="Payload" value={pretty(decoded.payload)} readOnly />
          <ul className="tk-list">
            {now !== null && (
              <li>
                <strong>Status</strong> <span className="tk-name">{tokenState(decoded.payload, now)}</span>
              </li>
            )}
            {claimWarnings(decoded.payload).map((w) => (
              <li key={w}>
                <strong>Warning</strong> <span className="tk-name">{w}</span>
              </li>
            ))}
            {timeClaims(decoded.payload).map((c) => (
              <li key={c.claim}>
                <strong>{c.claim}</strong>
                <span className="tk-name" style={mono}>
                  {c.valid
                    ? `${c.seconds} → ${c.date.toISOString()} (UTC) · ${c.date.toLocaleString()} (local)`
                    : `${c.seconds} → out of range for a date${c.looksLikeMs ? " (looks like milliseconds, not seconds)" : ""}`}
                  {c.valid && c.looksLikeMs ? " · looks like milliseconds, not seconds" : ""}
                </span>
              </li>
            ))}
          </ul>
          <div className="tk-fields">
            <Field label="Secret to verify (HS256/384/512)">
              <input value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" />
            </Field>
          </div>
          {verified && <p className={verified.startsWith("✓") ? "tk-muted" : "tk-error"}>{verified}</p>}
        </>
      )}
    </div>
  );
}

function Builder() {
  const [alg, setAlg] = useState<HsAlg>("HS256");
  const [payload, setPayload] = useState('{\n  "sub": "1234567890",\n  "name": "Jane Doe",\n  "iat": 1700000000\n}');
  const [secret, setSecret] = useState("");
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    buildJwt(alg, payload, secret).then(
      (t) => {
        if (!live) return;
        setOut(t);
        setError("");
      },
      (e: Error) => {
        if (!live) return;
        setOut("");
        setError(e.message);
      },
    );
    return () => {
      live = false;
    };
  }, [alg, payload, secret]);

  return (
    <div>
      <div className="tk-fields">
        <Field label="Algorithm">
          <select value={alg} onChange={(e) => setAlg(e.target.value as HsAlg)}>
            {Object.keys(HS_ALGS).map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </Field>
        <Field label="Secret">
          <input value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" />
        </Field>
      </div>
      <Area label="Payload (JSON)" value={payload} onChange={(e) => setPayload(e.target.value)} />
      {error && <p className="tk-error">{error}</p>}
      {!secret && <p className="tk-muted">Tip: use a long random secret; an empty secret is insecure.</p>}
      <Area label="Signed token" value={out} readOnly style={{ minHeight: 90 }} />
      <CopyButton text={out} />
    </div>
  );
}

export function Tool() {
  const [tab, setTab] = useState<"decode" | "build">("decode");
  return (
    <div>
      <div className="tk-actions">
        {(["decode", "build"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            className={tab === t ? "tk-btn tk-btn-dark tk-btn-sm" : "tk-btn tk-btn-ghost tk-btn-sm"}
            onClick={() => setTab(t)}
          >
            {t === "decode" ? "Decode & verify" : "Build & sign"}
          </button>
        ))}
      </div>
      {tab === "decode" ? <Decoder /> : <Builder />}
      <p className="tk-muted">Tokens and secrets never leave this page. A JWT payload is only encoded, not encrypted.</p>
    </div>
  );
}
