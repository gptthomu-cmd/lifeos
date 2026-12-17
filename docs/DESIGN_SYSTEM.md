# THOMU Life OS — Design System

## Color Tokens

Defined in `apps/web/src/app/globals.css` and exposed in `apps/web/tailwind.config.ts`:

| Token | Hex | Tailwind Class | Usage |
| :--- | :--- | :--- | :--- |
| Primary Background | `#0D0F12` | `bg-bg-primary` | Base viewport canvas |
| Secondary Background | `#15191E` | `bg-bg-secondary` | Sidebar, header, nested wells |
| Card Background | `#1B2027` | `bg-bg-card` | Primary card containers |
| Elevated Surface | `#202730` | `bg-bg-elevated` | Hover states, subtle badges |
| Primary Cyan | `#22D3EE` | `text-accent-cyan` / `bg-accent-cyan` | Primary actions, active nav |
| Secondary Teal | `#14B8A6` | `text-accent-teal` | Healthy status, completion |
| Accent Gold | `#D6B56D` | `text-accent-gold` | Milestones, wealth, business workspace |
| Primary Text | `#F4F7FA` | `text-text-primary` | Headings, key values |
| Secondary Text | `#9AA6B2` | `text-text-secondary` | Descriptions, labels |
| Muted Text | `#66717D` | `text-text-muted` | Group headers, timestamps |
| Border | `#29313A` | `border-border-subtle` | Card and control outlines |
| Success / Warning / Danger | `#22C55E` / `#F59E0B` / `#EF4444` | `text-status-*` | Semantic feedback |

## Typography & Number Formatting

- Font family: `Inter` via `next/font/google` (`--font-inter`).
- Numeric values use `tabular-nums` for clean vertical alignment in stat cards and financial tables.
- Monetary values use Indian Rupee (`₹`) formatting via `formatINR()` in `apps/web/src/lib/utils.ts`.

## Responsive Breakpoints

- Mobile (`320px–767px`): Single-column grids, drawer sidebar (`MobileSidebar`), icon search trigger.
- Tablet (`768px–1023px`): Multi-column stat grids, full header search bar, drawer sidebar.
- Laptop & Desktop (`1024px+` / `1440px+`): Persistent collapsible sidebar (`AppSidebar`) + 12-column Command Centre grid.
