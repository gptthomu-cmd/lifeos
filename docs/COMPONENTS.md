# THOMU Life OS — Reusable Component Catalog

## UI Primitives (`apps/web/src/components/ui/`)

- `button.tsx` — `Button` with `primary`, `secondary`, `outline`, `ghost`, `gold`, and `danger` variants.
- `card.tsx` — `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`.
- `badge.tsx` — `Badge` with semantic tones (`default`, `cyan`, `teal`, `gold`, `success`, `warning`, `danger`, `muted`).
- `dialog.tsx` — Accessible `Dialog` supporting `Escape` key dismissal, backdrop click, and ARIA dialog attributes.
- `input.tsx` — `Input`, `Textarea`, `Select`, `FieldLabel`, `FieldError`.
- `progress.tsx` — `ProgressBar` with `progressbar` ARIA attributes.
- `table.tsx` — `ResponsiveTable`, `TableHead`, `TableRow`, `TableCell`, `TableHeaderCell`.
- `empty-state.tsx` — `EmptyState`, `LoadingState`, `ErrorState`, `ComingSoon`.

## Application Shell (`apps/web/src/components/layout/`)

- `AppShell` — Root layout wrapper coordinating sidebar, header, search modal, and quick-create modal.
- `AppSidebar` & `MobileSidebar` — Desktop collapsible rail and mobile slide-over drawer generated from `src/config/navigation.ts`.
- `AppHeader` — Sticky top bar with `Breadcrumbs`, search trigger, `QuickActionMenu`, `NotificationMenu`, `WorkspaceSwitcher`, and `UserMenu`.
- `GlobalSearch` — `Ctrl+K` / `Cmd+K` modal searching routes, quick actions, and current session items.
- `PageHeader` — Consistent page title, maturity badge, description, and action slot.

## Dashboard & Modules (`apps/web/src/components/dashboard/`, `charts/`, `modules/`)

- `DashboardGreeting`, `StatCard`, `SectionHeader`
- `MyDayPanel` (`TaskCard`), `GoalsPanel` (`GoalCard`), `ProjectsPanel` (`ProjectCard`), `CalendarPreview`, `HabitsPanel` (`HabitCard`), `FinanceOverview` (`FinanceBarChart`), `KnowledgePanel`, `AIChatPanel`
- `QuickActionMenu` & `QuickCreateModal`
- `BackendStatusCard` (`src/components/backend-status-card.tsx`) — Live FastAPI `/api/v1/health` monitor.
- `PlannedModuleView` (`src/components/modules/planned-module-view.tsx`) — Tailored planned-stage view for future modules.
