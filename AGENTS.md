<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application structure
- Keep credit calculations and import normalization in a browser-safe domain module with concrete tests, so views and reports use the same business rules.
- Keep multiple phone numbers in the existing text field separated by semicolons, with shared parsing and call-link helpers, so existing data and backups remain compatible.
- Keep private screens behind the authenticated route gate and access data through the signed-in browser client under RLS; run report, restore and wipe as atomic database functions.
- Keep all visual styling in semantic global tokens and reusable UI controls, so the single-page workspace stays consistent.
- Keep day/night switching in the shared root theme provider, with browser storage accessed only after mounting or on interaction, so all screens share a persistent choice without hydration mismatches.
- Keep instant search suggestions in a focused workspace control using the same filtered dossiers and phone links as the main views, so search scope and call behavior remain consistent.
- Store dossier notes in an owner-scoped child table with cascading deletion, a dedicated journal control and atomic backup restoration, so notes stay private and follow their dossier lifecycle.

- Render table dossiers as full-detail mobile cards below the tablet breakpoint, retaining the desktop table for print; keep touch sizing shared in global CSS to preserve actions and readability across views.
- Separate dossier consultation from editing: cards and search open read-only details with the independent notes journal; only pencil actions open the editable form, so viewing cannot accidentally change dossier fields.
- Keep locality filtering and name normalization in the credit domain module, and restore the optional locality in the atomic database restore function, so views, search and backups retain the same dossier information.

- Keep dashboard summary visibility behind one initially collapsed control on all screen sizes, preserving summary content for print, so dossier focus does not remove reporting information.
- Keep monthly objective editing in a dedicated settings dialog that captures the selected month on opening, so the summary remains read-only and saves cannot target another month.
- Keep emergency contacts on dossiers and guarantors in an owner-scoped child table; save both atomically and include nested guarantors in restores to prevent partial contact updates.
- Store bounded voice recordings on private journal rows and include their bytes and MIME types in atomic backups; use a dedicated browser-only recorder control to release microphone tracks on stop or unmount.
