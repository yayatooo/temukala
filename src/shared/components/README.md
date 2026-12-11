# shared/components

Composite components used by two or more features (AGENTS.md §10, docs/phase-plan.md §4).
Search here before building a new one. Primitives come from `src/shared/ui` (shadcn); never re-implement them.

| Component | Use for |
|---|---|
| `AppShell` | Admin and customer dashboard layout (shadcn `sidebar-08`, inset): nav, breadcrumbs, user menu; sheet on mobile. Nav items use `linkOptions()` |
| `BrandLogo` | The official horizontal logo (never retype the wordmark) |
| `PageHeader` | Page title (h1), description, and page actions (one primary) |
| `StatCard` | One metric with label and short context (numbers use `tabular-nums`) |
| `EmptyState` | Empty lists/tables: what belongs here + one next action |
| `DataTable` | Small, non-virtualized tables; renders `empty` when there are no rows |
| `FormField` | Label + control + description + error for one TanStack Form field |
| `ConfirmDialog` | Confirm an action; stays open and pending until the action resolves |
| `NotFoundPage`, `ErrorPage` (+ `Root…` variants) | Router defaults for an unknown path and a page that failed to load, inside a layout's shell; the root variants are whole branded pages. Indonesian; never show the raw error |
| `SearchForm` | One-field search landmark (submit on Enter); lists keep the query in the URL (`?q=`) |

A feature-only component lives in `src/features/<x>/components/` and moves here only when a second feature needs it.
