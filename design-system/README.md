# VIREON Editorial Library System

VIREON is a library workspace, not a generic SaaS dashboard. Its design system makes the existing identity repeatable across public catalog, borrowing, operational, and administrative surfaces.

## Visual contract

- **Voice**: editorial, precise, quietly institutional.
- **Palette**: forest green for action and product emphasis; warm ivory for reading surfaces; pale mist for operational grouping; muted ink for supporting copy.
- **Type**: serif for limited editorial anchors, sans for product UI, mono for metadata and system labels.
- **Density**: content-rich and decoration-light. Real records, statuses, structured rows, and product context carry the visual weight.
- **Shape**: mostly square or lightly rounded surfaces; rules and alignment do more work than floating cards.
- **Motion**: restrained reveal and hover behavior. Required content is visible before observers or animation timelines complete.

## Token source

Use `tokens.css` for shared color, spacing, shape, depth, and motion values. The usage contract is in `docs/AGENTS.md`.

## Surface roles

| Role | Token | Use |
| --- | --- | --- |
| Reading surface | `--vireon-paper` | Public page background |
| Raised surface | `--vireon-paper-raised` | Panels and footer |
| Operational grouping | `--vireon-mist` | Workflow and status areas |
| Product emphasis | `--vireon-deep` | Product UI and CTA |
| Primary action | `--vireon-green` | Buttons and active states |
| Supporting copy | `--vireon-muted` | Descriptions and metadata |

## Implementation note

Existing VIREON UI remains the source of truth for behavior, routes, Supabase data, authentication, and product workflows. This system only makes visual decisions coherent; it does not replace product components or backend logic.