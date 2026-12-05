# Recent conversations

Adds a **Recent** entry to the DSH left sidebar. Selecting it opens a panel that lists every session across all workspaces, sorted by most recent activity (newest first), with a relative time label on each row.

## Usage

1. Install and enable the bundle. The **Recent** panel appears in the sidebar navigation (it can be moved into the More menu with the standard unpin action).
2. Click **Recent** to open the panel.
3. Click any session row to open that conversation, even if it lives in another workspace.

## Notes

- Sessions are ordered by their host-reported `updatedAt` timestamp. Blank/provisional sessions and subagent children are excluded from the list.
- Running sessions carry a small status dot.
- The panel reads the live session list, so it updates as you use DSH.
- This panel is a convenience view; it does not change the built-in workspace browser or its own sort settings.
