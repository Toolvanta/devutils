import { pageMetadata, type Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "color-contrast-checker-with-fixes";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  { title: "Enter two colours", text: "Type any CSS colour (hex, rgb, hsl, oklch or a name), use the picker, or sample a pixel from your screen with the eyedropper. Swap them with one click." },
  { title: "Read the verdict", text: "See the exact WCAG 2.2 ratio with AA and AAA results for normal text, large text and UI components, plus an informational APCA Lc score." },
  { title: "Preview real text", text: "Edit the sample text and check it at 12, 16, 24 and 32 px in regular and bold, on your actual colours." },
  { title: "Fix what fails", text: "Choose AA, AAA or an APCA target and get the nearest passing colour, found by changing OKLCH lightness only so the hue stays put." },
  { title: "Go further", text: "Paste a palette to test every combination, sample the worst pixel under text on an image, or check a focus indicator." },
];

const FAQS: Faq[] = [
  {
    q: "What contrast ratio is required for WCAG AA?",
    a: "WCAG 2.2 Level AA requires at least 4.5:1 for normal text and 3:1 for large text. User interface components and meaningful graphics need 3:1 against adjacent colours (success criterion 1.4.11). Level AAA raises the text requirements to 7:1 for normal text and 4.5:1 for large text.",
  },
  {
    q: "What counts as large text in WCAG?",
    a: "Large text is at least 18 point (24 CSS px) at regular weight, or at least 14 point (about 18.66 CSS px) when bold. Anything smaller is normal text and needs the higher ratio. Browsers use CSS pixels, so a 16 px body font is always normal text.",
  },
  {
    q: "What is APCA and will it replace WCAG 2 contrast?",
    a: "APCA (Accessible Perceptual Contrast Algorithm) produces a lightness contrast value, Lc, that depends on polarity, font size and weight. It appears in drafts of WCAG 3, which is not finished, so WCAG 2.2 ratios remain the standard that audits and legal requirements refer to. This tool shows Lc as extra information only.",
  },
  {
    q: "Do buttons and icons need contrast too?",
    a: "Yes. WCAG 1.4.11 Non-text Contrast requires 3:1 for the visual information needed to identify user interface components and their states, such as a button or input border, and for graphics that are required to understand content, such as chart lines or meaningful icons. Disabled controls and purely decorative graphics are exempt.",
  },
  {
    q: "How do I fix a colour that fails contrast?",
    a: "Make the colours more different in lightness. The quickest route is to darken the text or lighten the background (or the reverse in dark themes) until the ratio reaches the target. The Suggest a fix panel does this by shifting only OKLCH lightness, so hue and chroma are preserved and the colour still looks like your brand colour.",
  },
  {
    q: "Is 4.499:1 a pass for 4.5:1?",
    a: "No. WCAG thresholds are exact and ratios must not be rounded up. This checker floors the displayed ratio to two decimals and compares the unrounded value to the threshold, so 4.499:1 fails and is shown as 4.49:1.",
  },
];

const ABOUT = (
  <>
    <h2>How colour contrast is measured</h2>
    <p>
      WCAG 2 defines contrast as a ratio between the <strong>relative luminance</strong> of two colours. Each sRGB channel is first converted to linear light, then combined as
      <code> L = 0.2126 R + 0.7152 G + 0.0722 B </code>
      so green counts most and blue least, matching how bright they look to the eye. The ratio is <code>(L1 + 0.05) / (L2 + 0.05)</code>, where L1 is the lighter colour. It ranges from 1:1 (identical colours) to 21:1 (black on white). A classic example: <code>#777777</code> on white is about 4.48:1 and misses AA for normal text, while <code>#767676</code> reaches 4.54:1, which is why it is the lightest neutral grey that passes.
    </p>
    <h3>AA versus AAA</h3>
    <p>
      Level AA is the baseline for most laws and procurement rules: 4.5:1 for normal text and 3:1 for large text. Level AAA asks for 7:1 and 4.5:1. AAA is not required for whole sites, but it helps people with low vision and anyone using a screen in sunlight, so it is a good target for long-form reading text.
    </p>
    <h3>Non-text contrast</h3>
    <p>
      Success criterion 1.4.11 extends contrast to interface parts: input borders, button outlines, toggle states, focus rings and the lines and segments of charts all need at least 3:1 against what is next to them. A pale grey border on a white input is one of the most common failures on the web. Use the UI components row in the checker for these pairs.
    </p>
    <h3>Transparency</h3>
    <p>
      A translucent colour has no contrast by itself. Browsers blend it with what lies behind it, so this tool does the same: a translucent background is composited over the underlying colour you provide, then a translucent text colour is composited over that, and only then is the ratio calculated.
    </p>
    <h3>APCA and why it differs</h3>
    <p>
      The WCAG 2 ratio treats light-on-dark and dark-on-light identically and ignores font size. APCA, being developed for WCAG 3, models perceived lightness contrast more closely: it is polarity aware (light text on dark needs less raw difference at some sizes, more at others), and its Lc score maps to how large and heavy the text must be. Because the model is still a draft, treat the Lc value and the font size table as guidance and rely on WCAG 2.2 ratios for compliance.
    </p>
    <h3>Common failing combinations</h3>
    <ul>
      <li><strong>Light grey text on white</strong> (placeholders and captions around #999 are about 2.8:1).</li>
      <li><strong>White text on bright brand colours</strong> such as yellow, orange or light green.</li>
      <li><strong>Blue links on dark backgrounds</strong> when pure #0000ff is reused in a dark theme.</li>
      <li><strong>Text over photos</strong> where the worst-case pixel, not the average, decides readability. Use the Text on image tab.</li>
      <li><strong>Disabled-looking but active controls</strong> whose borders fall below 3:1.</li>
    </ul>
    <h3>Fixing colours without losing your brand</h3>
    <p>
      The fix suggestion works in OKLCH, a colour space where lightness is separate from hue and chroma. Only lightness changes, so a blue stays blue and a red stays red; where the adjusted colour would fall outside the sRGB gamut, chroma is reduced just enough to fit. Candidates are rounded to real 8-bit hex values and re-measured, so the colour you copy really meets the target. To fix many pairs at once, paste a palette into the Palette tab and check every combination.
    </p>
    <p>
      Everything on this page runs locally in your browser. Your colours and images are never uploaded, and history is stored only on your device.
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
