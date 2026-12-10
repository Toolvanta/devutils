import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "duplicate-line-remover";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Paste your list", text: "Put one item per line in the text box, or open a .txt or .csv file. A final line break does not create an empty item." },
  { title: "Pick an operation", text: "Choose Sort, Sort by column, Remove duplicates, Shuffle, Number lines, Filter, Prefix and trim, Quote and join, Split or Compare two lists." },
  { title: "Set the options", text: "Switch case sensitivity, natural sorting, keep first or last copy, the language for sorting and similar options. The result updates live with before and after line counts." },
  { title: "Copy or download", text: "Copy the new list, download it as a .txt file, or press Use output as input to run another operation on it." },
];

const FAQS: Faq[] = [
  {
    q: "How do I remove duplicate lines from a list?",
    a: "Paste the list, open Remove duplicates and read the result. By default the first copy of each line is kept and later copies are removed, in the original order. You can keep the last copy instead, ignore case, ignore spaces around lines and drop empty lines. Turn on Show only duplicates to see which lines repeat and how many times.",
  },
  {
    q: "What is natural sort order?",
    a: "Natural sort compares runs of digits as numbers instead of character by character. A plain alphabetical sort puts file10.txt before file2.txt because 1 comes before 2; natural sort gives file1.txt, file2.txt, file10.txt, which is what people expect for file names, versions and numbered items. Leading zeros and decimals are handled too.",
  },
  {
    q: "How do I sort lines in Urdu alphabetical order?",
    a: "Open Sort, choose Urdu (ur) under Language and pick A to Z. The sort uses your browser's Intl.Collator with Urdu rules, so letters follow the Urdu alphabet rather than raw Unicode code point order. Modern Chrome, Edge, Firefox and Safari include Urdu collation data.",
  },
  {
    q: "How do I randomly shuffle a list?",
    a: "Open Shuffle & sample and the list is shuffled with the Fisher-Yates algorithm, using your browser's cryptographically secure random numbers. Press Shuffle again for a new order, or tick Pick a random sample to draw a fixed number of random lines, for example for a giveaway.",
  },
  {
    q: "How do I find lines that are in both lists?",
    a: "Put list A in the main text box, open Compare two lists, paste list B and choose In both lists. You can also show lines only in A, only in B, all lines combined without duplicates, or lines that appear in only one of the lists. Comparison ignores spaces around lines and can ignore case.",
  },
  {
    q: "Can it handle a million lines?",
    a: "Yes. Large texts are processed in a background worker so the page does not freeze, and you can cancel the job. Everything stays in your browser, so there is no upload and no size limit beyond your device's memory.",
  },
];

const ABOUT = (
  <>
    <h2>Natural versus lexicographic sorting</h2>
    <p>
      Computers compare text one character at a time. That is called lexicographic order, and it surprises people with numbers inside the text. Sorting <code>item1, item2, item10, item20</code> alphabetically
      gives <code>item1, item10, item2, item20</code>, because the character 1 comes before 2. Natural sort recognises the digits as a number and gives <code>item1, item2, item10, item20</code>. Use A to Z for names and words,
      natural sort for file names, version numbers and anything with counters, and length sort to find the shortest or longest entries. Case-insensitive sorting keeps Apple and apple together; turn on case-sensitive to
      separate them. For tables, Sort by column splits each line at a delimiter such as a comma or tab and sorts by the Nth field, numerically if you wish.
    </p>

    <h2>Removing duplicates the way you need</h2>
    <p>
      Deduplicating sounds simple, but lists differ. Email lists need case-insensitive comparison, because Sam@Example.com and sam@example.com are the same inbox. Exported data often has trailing spaces that make identical
      lines look different, so there is an option to ignore them without changing the output. Choose whether the first or the last occurrence survives, which matters for logs and records where newer lines are lower down.
      To audit a list rather than clean it, show only the duplicates with their counts.
    </p>

    <h2>Useful list operations</h2>
    <ul>
      <li>
        <strong>Quote and join</strong> turns a column pasted from a spreadsheet into <code>&apos;a&apos;, &apos;b&apos;, &apos;c&apos;</code>, ready for an SQL <code>IN (...)</code> list. Quotes inside values are escaped.
      </li>
      <li>
        <strong>Number lines</strong> adds 1., 2., 3. with optional zero padding; <strong>Prefix and suffix</strong> adds a bullet, a URL stem or a comma to every line.
      </li>
      <li>
        <strong>Filter</strong> keeps or removes lines that contain some text, a quick alternative to a regular expression. For patterns use the <a href="/find-and-replace-in-bulk-text/">find and replace tool with regex</a>.
      </li>
      <li>
        <strong>Compare two lists</strong> gives intersection, difference and union. Which customers are in both exports? Which tags are new? Each answer is one click.
      </li>
    </ul>
    <p>
      If a list comes from a PDF or email, clean its line breaks first. Lines that look identical but are not removed as duplicates may differ by an invisible character such as a trailing space or zero-width space.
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
