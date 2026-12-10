import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "find-and-replace-in-bulk-text";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Paste your text", text: "Paste or type your text, or open a file. Try Sample to see how the rules work." },
  { title: "Enter what to find", text: "Type the text to find, or switch the rule to Regular expression for patterns. Matches are highlighted in your text as you type, with a count." },
  { title: "Enter the replacement", text: "Type what to put instead. In regex mode use $1 or $<name> for capture groups and \\n for a line break. Leave it empty to delete the matches." },
  { title: "Add more rules or save a recipe", text: "Add rules to run several replacements in order, start from a preset such as Remove URLs, and save the set as a named recipe." },
  { title: "Copy or download the result", text: "Copy the replaced text, download it, or export the list of matches as CSV." },
];

const FAQS: Faq[] = [
  {
    q: "How do I use capture groups in the replacement?",
    a: "Wrap part of the pattern in parentheses to capture it, then refer to it in the replacement as $1, $2 and so on, or as $<name> for a named group (?<name>...). For example, finding (\\w+) (\\w+) and replacing with $2 $1 swaps two words. $& inserts the whole match and $$ inserts a literal dollar sign.",
  },
  {
    q: "How do I remove all URLs from text?",
    a: "Open Start from a preset and choose Remove URLs. It finds web addresses beginning with http, https or www, stops before trailing punctuation such as a full stop, and replaces them with nothing. To collect the links instead, choose Extract URLs, which lists every address on its own line.",
  },
  {
    q: "How do I replace a line break with regex?",
    a: "Switch the rule to Regular expression and use \\r?\\n as the pattern, which matches both Windows and Unix line breaks. Replace it with a space to join lines, or with \\n to normalise them. In the replacement box, \\n inserts a line break and \\t inserts a tab.",
  },
  {
    q: "Why does my regex match nothing?",
    a: "The usual causes are a missing escape (a dot matches any character, so use \\. for a full stop), a case difference (turn on the i flag), anchors that only match at the very start and end of the whole text (turn on the m flag for each line), or a dot that does not cross line breaks (turn on the s flag). An invalid pattern shows the browser's error message right below the rule.",
  },
  {
    q: "Can I run several replacements at once?",
    a: "Yes. Press Add a rule and the rules run from top to bottom, each one working on the output of the previous one. You can reorder rules, switch them off without deleting them, and save the whole list as a named recipe. Recipes are stored in your browser and can be exported to and imported from a JSON file.",
  },
  {
    q: "What happens if my pattern is too slow?",
    a: "Some patterns with nested repeats, such as (a+)+b, can take exponentially long on certain text (catastrophic backtracking). Regex rules run in a background worker with a two-second limit. If the limit is hit the worker is stopped, you see a Pattern took too long message, and the page stays responsive.",
  },
];

const ABOUT = (
  <>
    <h2>Plain text or regular expressions?</h2>
    <p>
      Plain-text mode finds exactly what you type, so characters such as <code>.</code>, <code>(</code> and <code>?</code> have no special meaning. Use it with Match case and Whole word only for everyday edits such as renaming a product
      across a document. Replacing <em>cat</em> with <em>dog</em> and ticking Keep the case of each match turns Cat into Dog and CAT into DOG. Regular expressions describe patterns instead of fixed text, which is what you need for
      phone numbers, dates, e-mail addresses or anything that varies.
    </p>

    <h2>Ten regex patterns writers use most</h2>
    <ul>
      <li>
        A space followed by <code>{"{2,}"}</code> finds two or more spaces in a row. Replace them with one space.
      </li>
      <li>
        <code>^\s+|\s+$</code> with the m flag trims spaces at the start and end of every line.
      </li>
      <li>
        <code>\r?\n</code> finds a line break; <code>\n{"{2,}"}</code> finds runs of blank lines.
      </li>
      <li>
        <code>\[\d+\]</code> removes citation markers such as [12].
      </li>
      <li>
        <code>&lt;[^&gt;]+&gt;</code> removes simple HTML tags.
      </li>
      <li>
        <code>\b(\w+) \1\b</code> with the i flag finds repeated words such as &quot;the the&quot;.
      </li>
      <li>
        <code>(\w+), (\w+)</code> replaced by <code>$2 $1</code> turns &quot;Khan, Sara&quot; into &quot;Sara Khan&quot;.
      </li>
      <li>
        <code>\d{"{4}"}-\d{"{2}"}-\d{"{2}"}</code> finds dates written 2026-12-03.
      </li>
      <li>
        <code>\b0?3\d{"{2}"}-?\d{"{7}"}\b</code> finds Pakistani mobile numbers such as 0300-1234567.
      </li>
      <li>
        <code>[\p{"{Lu}"}]</code> with the u flag finds any uppercase letter in any language.
      </li>
    </ul>

    <h2>Recipes and presets</h2>
    <p>
      The presets cover the jobs people search for most: remove or extract URLs and e-mails, strip HTML tags, delete citation markers and time stamps, turn straight quotes into curly quotes and collect phone numbers. Each preset
      is just a set of editable rules, so you can learn from it and adapt it. When you build a sequence you will reuse, give it a name and save it as a recipe, then export it to share with a colleague.
    </p>
    <p>
      Developers who need a full regex debugger with an explanation of each token can use{" "}
      <a href="https://regex-desk.netlify.app/">Regex Desk</a>. For lists, the <a href="/duplicate-line-remover/">duplicate line remover</a> sorts, de-duplicates and compares lines.
    </p>
  </>
);

export default function Page() {
  return (
    <ToolPage site={site} slug={SLUG} steps={STEPS} faqs={FAQS} about={ABOUT}>
      <Tool />
    </ToolPage>
  );
}
