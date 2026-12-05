# Reorder workspaces

Adds a **Reorder** button to the sidebar footer, directly above the 远程控制 (remote control) entry. Workspaces are also **automatically reordered once on startup** — no configuration needed.

## Why

DSH renders workspace groups in a fixed registry order (`workspaceIds`), frozen at import time. Sessions inside a group can sort by recency, but the groups themselves cannot — DSH has no automatic reordering.

This plugin gives that missing action a home.

## Usage

- **Reorder now** — click the row. Workspaces are reordered by the most recent activity across their sessions. A status line reports how many moved, or that the order was already current.
- **Auto-reorder on startup** — the plugin reorders once automatically each time the page loads, as soon as the workspace list is ready. There is no switch to configure; it always runs.

## How it works

- Activity for a workspace = the newest `updatedAt` among its sessions.
- The plugin reads the live workspace and session snapshots, computes the target order, then applies it through the public `workspaces.insertBefore` Remote.
- Order is persisted by DSH itself, so it survives reloads.
- Startup mode subscribes to the workspace snapshot and fires exactly once per page load, guarded by a re-entrancy flag. Failures are logged to the console and never shown as UI errors.

## Limitations

- The button is manual: the order is a snapshot, not a live sort. Use the startup switch, or click again, to refresh it.
- Startup reordering runs after the workspace list arrives, so the sidebar may briefly show the previous order before it settles.
- Workspaces with no sessions rank last (activity 0) but keep their relative order.
- Editing `workspace.json` by hand while DSH runs is overwritten by the running instance; only the in-app action persists.
