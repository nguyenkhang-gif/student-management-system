# Design system: Sổ màu

An academic register with coloured divider tabs. Surfaces stay quiet and flat; colour says which role or course something belongs to.

Tokens live in `src/app/globals.css` (`@theme`), which is the source of truth for values. Use the Tailwind classes they create (`bg-canvas`, `text-ink-muted`, `rounded-control`). Do not write hex values or Tailwind palette colours (`slate-400`) in components.

## Colour

| Token | Use |
|---|---|
| `canvas`, `surface`, `hover` | Page, panels and table, hovered row or button |
| `ink`, `ink-muted` | Main text, secondary text |
| `line` | Dividers between rows and areas |
| `rule` | The dark line above and below a table header |
| `control` | Borders of inputs and secondary buttons |
| `accent`, `accent-hover`, `accent-soft` | Primary action, its hover, current navigation item |
| `danger`, `danger-hover` | Errors and destructive confirmation only |
| `success-*`, `warning-*`, `neutral-*` | Status badges: `soft` background with `ink` text |
| `role-*` | Role tabs and initials. Always with `ink` text |

- One primary button per view.
- Colour never carries meaning alone: there is always text.
- Text contrast is at least 4.5:1, control borders at least 3:1.
- Light theme only.

## Type

- Headings: Source Serif 4, weight 600 (`h1`, `h2` get it automatically). Text: Source Sans 3. Both include Vietnamese.
- `text-title` (30px) for the page title, `text-section` (18px) for sections and dialogs, 16px for text, `text-sm` (14px) for hints and badges.
- Weights: 400 text, 500 badges, 600 labels, buttons and names.
- Use `tabular-nums` for codes and numbers in columns.

## Layout

- Tailwind's 4px spacing scale. Page padding 16px on phones, 32px from `md`.
- Sidebar 224px. Below `md` it becomes a bar on top.
- Forms are at most 384px wide, dialogs 448px. Tables use the full width.
- Wide tables scroll inside their own frame. The page never scrolls sideways at 375px.

## Shape and motion

- `rounded-control` (6px) for buttons and inputs, `rounded-panel` (8px) for panels and dialogs, full rounding only for badges and initials.
- `shadow-floating` only for things above the page: menus, dialogs, notifications.
- Colour transitions on hover only. Nothing moves when the user prefers reduced motion.

## Components

| Component | File |
|---|---|
| `Button`: `primary`, `secondary`, `danger`, 40px high | `src/components/ui/button.tsx` |
| `TextField`, `SelectField`: label, hint and error linked for screen readers | `src/components/ui/field.tsx` |
| `Badge`: `success`, `warning`, `neutral` | `src/components/ui/badge.tsx` |
| `Dialog`: native modal | `src/components/dialog.tsx` |

Patterns:
- **Table:** 52px rows, dark rule around the header, `line` between rows, no vertical lines.
- **Role tabs:** attached to the top of the table; the table's top edge takes the colour of the selected tab.
- **Notification:** appears after an action and leaves by itself. Never use it for errors that need an answer, or for temporary passwords.
