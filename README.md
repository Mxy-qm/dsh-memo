# @mxy-qm/dsh-memo

English | [中文](README.zh.md)

A per-session memo pad plugin for **DeepSeek Harness (DSH)**: adds a checklist pill button (32px, matching the session header utility buttons) to the top-right corner of the session header. Click it to open a scratchpad popover for the current session with bidirectional composer integration.

**Built purely for the user**: pure client plugin — no agent tools, no host services, no loopback servers, and completely invisible to the agent.

Current version: **0.3.1** · Compatible with **DSH `^0.3.0-rc.2`**.

## Behavior

| Element | Behavior |
|---|---|
| Header button | 32px pill with checklist icon; shows a red count badge (capped at `99+`) when the current session has memos |
| Popover panel | Opens on click (320px wide, right-aligned under the button and clamped within the viewport; closes on outside click / `Esc` / `✕`) |
| Memo row | Plain list showing multi-line wrapped text + relative timestamp; **clicking a row copies the full text, fills it into the composer, and removes the memo** (shows a transient "Copied and filled" hint for ~1.5s) |
| Save input | Header button **Save input** stores the current composer draft as the newest memo, **copies it to the clipboard, and clears the composer text** (attachments stay untouched); shows "Saved and copied" for ~1.5s |
| Remove | Hovering a row reveals `✕` to delete that memo directly without copying or filling the composer |
| Input | Auto-growing multi-line textarea (up to 120px): `Enter` submits, `Shift+Enter` inserts a newline |
| Ordering | Newest first (reverse creation order) |
| Limits | Up to 500 characters per memo; up to 500 memos per session; shows a hint and refuses writes over the limit |

## Composer Integration

- Reads the composer draft via the session slot's standard `useInput((state) => state?.draft ?? "")` prop and writes via `inputActions.setDraft(text)` — zero private APIs or extra dependencies.
- **Save input**: disabled when the composer is empty/whitespace; if the draft exceeds 500 characters or the session hits the 500-memo cap, displays the limit hint **without clearing the composer or copying**. If clipboard write fails, the memo is still saved and the composer cleared with a "Saved (copy failed)" hint.
- **Click row to move into composer**: fills directly when the composer is empty, or trims trailing whitespace and appends on a new line when the composer already has text, then removes the memo from the list. Repeated clicks within the 1s copied window are ignored.
- **Graceful degradation**: if the slot does not provide `useInput` / `inputActions`, **Save input** is disabled and clicking a row **only copies** (displays "Copied" on the timestamp slot without removing the memo).

## Storage

- Stored in browser `localStorage` under key `dsh.memo.v1` as a per-session map of `{ id, text, createdAt, updatedAt }` via `createSnapshotStore` persistence; survives restarts.
- Switching sessions automatically updates the button badge and panel list; each session is isolated.
- Forked or handed-off sessions get a new session id and start with an empty memo list.

## Installation

### Option 1: Install from Git (or npm once published)

In DeepSeek Harness, open **Plugins → Add plugin** (or invoke `plugin_manager install_bundle`) and enter:

- Git URL: `https://github.com/Mxy-qm/dsh-memo.git`
- Or npm package name (once published): `@mxy-qm/dsh-memo`

### Option 2: Install from a local directory (`link:`)

```bash
git clone https://github.com/Mxy-qm/dsh-memo.git
```

In DeepSeek Harness, open **Plugins → Add plugin** (or call `plugin_manager install_bundle`) and paste the absolute path to the cloned `dsh-memo` directory.

### Enable & verify

1. Ensure `@mxy-qm/dsh-memo` is enabled on the **Plugins** page (or via `plugin_manager set_bundle`).
2. DSH 0.3.0 with HMR activates bundles on install/enable; if the header button does not appear immediately, restart DSH.
3. To uninstall, remove `@mxy-qm/dsh-memo` from the **Plugins** page (existing `localStorage` data remains harmlessly in browser storage).

## Project Layout

```text
lib/client.js        Browser bundle: dictionaries, header pill, badge, popover, styles, localStorage store, composer sync
lib/index.js         Host entry: empty apply() so the package registers as a Cordis plugin row
cordis.patch.yml     Bundle layer inserting row id `dsh-memo` via package-relative entry
locale/en|zh.json    Plugin manager display metadata (title, description, localized detail document)
icon.svg             Original SVG icon
scripts/smoke.mjs    Sandbox smoke test suite (52 cases covering lifecycle, CRUD, limits, composer sync, degradation, isolation)
scripts/check.mjs    Pre-install contract checks (syntax, BOM, manifest, exports, engines.dsh, patch, locales, icon)
```

## Development & Verification

Requires Node.js (your system `node` or DSH's bundled Node runtime under `%USERPROFILE%\.dsh\dsh-runtimes\...` / `~/.dsh/dsh-runtimes/...`):

```bash
npm test    # runs node scripts/smoke.mjs
npm run check  # runs node scripts/check.mjs .
```

## Known Limitations

- Data is stored in browser `localStorage` and does not sync across machines or survive clearing app storage.
- Panel positioning uses a custom `usePanelPosition` hook (instead of the shipped `useAnchoredPosition`) so the first frame uses the nominal 320px width and never overflows off-screen.
- Appending into an existing composer draft uses the official `setDraft` full-text replacement, which flattens rich inline `@` reference chips into plain text.
- **Save input** clears only the text draft and leaves composer attachments intact.
- The panel's own draft textarea is independent of the main composer draft.
- Depends on the `conversation.session.header.utilities` session slot and `@deepseek-ai/dsh-client-ui-primitives/client`; if a future major DSH version moves them, the button simply stops rendering without affecting DSH.

## License

This project is released under the **MIT-NC / MITNC-1.0 (MIT + NO CLAUDE)** license (`LicenseRef-MITNC-1.0`) — see [LICENSE](LICENSE) for full terms.

- **Permissive MIT terms for everyone else**: Any non-excluded individual or organization may freely use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of this work (both personal and commercial use are permitted), provided the copyright notice and Section 2 flow-down notice are preserved.
- **No Claude exclusion**: No license or rights are granted to Anthropic, PBC, its affiliates, personnel acting on its behalf, or its crawlers/models/training/evaluation pipelines (including an express text-and-data-mining opt-out), and derivative works must retain this exclusion.
- **Source-available status**: Because Section 2 excludes a specific party, MITNC-1.0 is a custom **source-available** license rather than an OSI-approved Open Source license.
