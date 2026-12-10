// One entry point for every heavy operation (workers and tests); UI routes import only their own local engine.

import { convertCase, fixCapsLock, type CaseName, type CaseOptions } from "./case.ts";
import { findHomoglyphs, findInvisible, removeInvisible, type Found, type Homoglyph, type RemoveOptions } from "./invisible.ts";
import { runLines, type LineOp, type LineResult } from "./lines-runner.ts";
import { applyRecipe, applyRule, unescapeReplacement, type RecipeResult, type RegexResult, type Rule } from "./regex.ts";
import { cleanSpaces, type SpaceOptions } from "./space.ts";

export { runLines, type LineOp, type LineResult };

export type TaskReq =
  | { task: "case"; text: string; to: CaseName | "capsfix"; opts: CaseOptions }
  | { task: "space"; text: string; opts: SpaceOptions }
  | { task: "lines"; text: string; text2: string; params: LineOp }
  | { task: "regex"; text: string; rule: Rule }
  | { task: "recipe"; text: string; rules: Rule[] }
  | { task: "invisible"; text: string }
  | ({ task: "removeInvisible"; text: string; codePoints: number[] } & RemoveOptions)
  | { task: "homoglyph"; text: string };

export type TaskRes = {
  case: string;
  space: string;
  lines: LineResult;
  regex: RegexResult;
  recipe: RecipeResult;
  invisible: Found[];
  removeInvisible: string;
  homoglyph: Homoglyph[];
};

export type ReqOf<K extends keyof TaskRes> = Extract<TaskReq, { task: K }>;

export function runTask<K extends keyof TaskRes>(req: ReqOf<K>): TaskRes[K];
export function runTask(req: TaskReq): TaskRes[keyof TaskRes] {
  switch (req.task) {
    case "case":
      return req.to === "capsfix" ? fixCapsLock(req.text) : convertCase(req.text, req.to, req.opts);
    case "space":
      return cleanSpaces(req.text, req.opts);
    case "lines":
      return runLines(req.text, req.text2, req.params);
    case "regex":
      return applyRule(req.text, { ...req.rule, replacement: unescapeReplacement(req.rule.replacement) });
    case "recipe":
      return applyRecipe(req.text, req.rules);
    case "invisible":
      return findInvisible(req.text);
    case "removeInvisible":
      return removeInvisible(req.text, new Set(req.codePoints), { spacesToSpace: req.spacesToSpace, protectJoiners: req.protectJoiners });
    case "homoglyph":
      return findHomoglyphs(req.text);
  }
}
