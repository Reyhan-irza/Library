# VIREON Design System Usage

Use the VIREON design system as a constraint, not as a replacement for the product identity.

## Required principles

- Keep VIREON's editorial serif voice, forest-green and warm-ivory palette, library imagery, mascot, and custom navigation marks.
- Prefer real product UI, metadata, structured lists, and operational states over decorative filler.
- Use the semantic tokens in `../tokens.css` before introducing a one-off color, spacing value, radius, or shadow.
- Keep content visible by default. Motion may enhance an element, but must never be required for content to exist.
- Use large serif type only for primary editorial anchors. Supporting sections should use sans and mono hierarchy.
- Use borders and rules to structure information. Avoid generic pills, excessive rounded cards, floating badges, and decorative gradients.
- Preserve visible focus states, readable contrast, and reduced-motion behavior.

## Component guidance

- **Action**: use a solid deep-green primary action and a restrained outline/text secondary action.
- **Surface**: use warm ivory or mist backgrounds with a 1px rule; reserve deep green for emphasis and product panels.
- **Metadata**: use mono uppercase labels with restrained tracking and concise values.
- **Operational row**: show an icon, a specific label, supporting detail, and a plain status.
- **Product preview**: show believable library records, workflow states, or inventory context; do not invent dashboard metrics.
- **Section**: vary rhythm through content density and alignment, not random decorative objects.

## Accessibility

- Keep body text at or above the project's readable small-text sizes.
- Maintain visible keyboard focus rings.
- Pair color with text or icon meaning.
- Honor `prefers-reduced-motion`.
- Never use opacity or off-screen transforms as the only way to reveal required content.