---
name: liquid-glass-ui
description: "Create layered translucent surfaces with CSS, with solid fallbacks and readable contrast. Use when building translucent surfaces."
---

# liquid-glass-ui

Create layered translucent surfaces with CSS, with solid fallbacks and readable contrast.

## How
- Use glass for controls and navigation that float above content, not for the answer sheet image itself.
- Use `backdrop-filter` with a nearly opaque fallback for browsers without it.
- Provide a solid style for reduced transparency and for increased contrast.
- Check text contrast over both bright and dark photos. This is a web interpretation, not Apple's native material.

## Done when
Text stays readable over the worst-case background and the fallback was viewed.
