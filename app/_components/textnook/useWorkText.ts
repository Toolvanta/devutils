"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { safeStorage } from "#shared/core";

const KEY = "tidytext.text";
const MAX_PERSIST = 200_000;
const MAX_HISTORY = 20;

export type WorkText = {
  text: string;
  /** Typing and pasting (no undo entry). */
  setText: (next: string) => void;
  /** Replaces the text and remembers the old one (Use output as input, Clear, open file). */
  commit: (next: string) => void;
  undo: () => void;
  canUndo: boolean;
};

/** The text shared by all five tools (kept in this browser only), with a 20-step undo stack in memory. */
export function useWorkText(): WorkText {
  const [text, setTextState] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [depth, setDepth] = useState(0);
  const history = useRef<string[]>([]);
  const textRef = useRef(text);

  useEffect(() => {
    // Read after hydration so the server-rendered HTML matches; storage is not available during prerender.
    const saved = safeStorage.get(KEY);
    if (saved) {
      textRef.current = saved;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTextState(saved);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => safeStorage.set(KEY, text.length <= MAX_PERSIST ? text : ""), 400);
    return () => clearTimeout(timer);
  }, [text, loaded]);

  const setText = useCallback((next: string) => {
    textRef.current = next;
    setTextState(next);
  }, []);

  const commit = useCallback(
    (next: string) => {
      if (next === textRef.current) return;
      history.current = [...history.current, textRef.current].slice(-MAX_HISTORY);
      setDepth(history.current.length);
      setText(next);
    },
    [setText],
  );

  const undo = useCallback(() => {
    const prev = history.current.pop();
    setDepth(history.current.length);
    if (prev !== undefined) setText(prev);
  }, [setText]);

  return { text, setText, commit, undo, canUndo: depth > 0 };
}
