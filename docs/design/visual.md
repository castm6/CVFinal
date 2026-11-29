# Visual system (as built)
Apple-inspired, not an official Apple material. Tokens are at the top of `public/styles/app.css`, with light and dark values.
- System font, rounded cards, 44 px controls, visible focus rings.
- Translucent blur only on the navigation bar, with a solid fallback and a reduced-transparency rule. The answer sheet is never frosted.
- Marks on the sheet differ by shape (ring, cross, dashed box), and every answer is also listed in text.
- Reduced motion is respected. On phones the navigation scrolls sideways.

Checked by screenshots in headless Chromium (light, and dark at 375 px). Contrast ratios were **not** measured.
