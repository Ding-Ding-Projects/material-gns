# Handoff: implement the GNS3 Material UI

Audience: the next agent implementing this design. The design is finished for the four core screens; the app is not started.

## What exists
- Design canvas (editable): https://claude.ai/artifact/TrSCAeYZyPQh1wS9qvRAhz
- Design source in `design/`: `Main.dc.html` (Workspace), `Projects.dc.html`, `Library.dc.html`, `Settings.dc.html`, plus `canvas.json` (layout index). These are Design Component files; read them as the visual spec. Markup, spacing, type sizes and colours in them are exact.
- Upstream sources, shallow snapshots, in sibling folders of `gns3/` (see `../SOURCES.md` for commits). `gns3-server` is the backend this app talks to.

## Decisions already made
- New front end in its own folder (this one). `gns3-gui` stays as is.
- Runtime: Electron desktop app. This was chosen explicitly for this project.
- Material Design 3. Accent colour and dark theme are theme inputs (see tokens below).

## Design tokens (from the design source)
Light: bg #F5FAFB, surface 1/2/3 #EDF3F4 / #E5ECEE / #DCE5E7, on-surface #171D1E, on-variant #3F484B, outline #BAC5C8, primary = accent (default #0B6B7A), on-primary #FFFFFF, primary container = accent mixed 82% to white, on-primary-container = accent mixed 60% to black, ok #1B7F3B, warn #8A5A00.
Dark: bg #0F1415, surfaces #161C1E / #1D2528 / #262F32, on-surface #E1E8EA, on-variant #B4C0C4, outline #3A4549, primary = accent mixed 55% to white, on-primary #0A1A1D, primary container = accent mixed 45% to bg, ok #7BD88F, warn #F2C14E.
Type: Roboto, Roboto Mono for consoles. Shape: 12 to 20 px radii on cards and fields, full pill for buttons. Targets at least 44 px.

## Screens
1. Workspace: top bar (project name, server status chip, search, Start all, Stop all, Snapshot), navigation rail, devices dock (left), topology canvas with dotted grid and node status dots, extended "Add link" button, properties dock (right), console dock with tabs (bottom).
2. Projects: filter chips, card grid, open/import/restore actions.
3. Library: category chips, template cards, appliance wizard stepper (choose server, version, images, finish).
4. Settings: category list and switch rows; projects folder and server URL fields.

## API surface to implement against (gns3-server 2.2.x, prefix /v2)
- Projects: `/projects`, `/projects/{id}`, `/open`, `/close`, `/export`, `/import`, `/duplicate`, `/stats`
- Nodes: `/projects/{id}/nodes`, `/nodes/{node_id}`, `/start`, `/stop`, `/suspend`, `/reload`, project-wide `/nodes/start|stop|suspend|reload`, `/console/ws`
- Links: `/projects/{id}/links`, `start_capture`, `stop_capture`, `pcap`, `available_filters`
- Drawings, snapshots (`/snapshots`, `/restore`), templates (`/templates`), symbols, computes, appliances
- Live updates: `/projects/{id}/notifications/ws`
Verify exact shapes against `gns3-server/gns3server/handlers/api/controller/` and the schemas in `gns3-server/gns3server/schemas/`.

## Requirements the implementation owes
- Root `build.bat` and `build-installer.bat`; dependencies installed automatically (Chocolatey); Squirrel.Windows installer; releases published as normal releases.
- Docked workspaces with dockview; rich text with TinyMCE where text is edited.
- Search fields get a full regex builder beside them.
- Sound effects with an off switch; animated transitions; install success and failure takeover screens.
- Project and save folder chosen in Settings and kept in Git.
- Mobile layout parity (the design pages use fluid layouts and stack at phone width).
- Docs site (GitHub Pages) with an About page, README, ROADMAP with honest ticks, and a phone-size PDF of the docs.
- Unfinished work stays visibly unfinished in the app and in ROADMAP.

## Not done yet
- Design for dialogs (node properties, preferences sub-pages), packet capture, snapshots, first-run setup, install screens and mobile frames. See ROADMAP.
- No code, no build scripts, no CI.

## Suggested first steps
1. Scaffold Electron with a renderer using the tokens above as CSS variables; port `Main.dc.html` markup as the Workspace view.
2. Implement the server client and a minimal project open, node start and stop loop.
3. Add the build scripts early so every step ships an installer.
