# Handoff: implement the GNS3 Material UI

Audience: the next agent implementing this design. The design now covers 20 screens; the app is not started.

## What exists
- Design canvas (editable): https://claude.ai/artifact/TrSCAeYZyPQh1wS9qvRAhz
- Design source in `design/`: 20 Design Component files plus `canvas.json`. Read them as the visual spec; markup, spacing, type sizes and colours are exact. `design/generator/` regenerates them from Python helpers (`lib.py` has the shared tokens, icons and components).
- Artboards: Main (Workspace), Projects, Library, NodeProps, Console, Infra (snapshots and servers), Regex, Animation, Welcome, Setup, Settings, InstallOk, InstallFail, Updates, Deploy, Instances, Minecraft, MobileWorkspace, MobileProjects, MobileDeploy.
- Upstream sources, shallow snapshots, in sibling folders of `gns3/` (see `../SOURCES.md` for commits). `gns3-server` is the backend this app talks to.

## Decisions already made
- New front end in its own folder (this one). `gns3-gui` stays as is.
- Runtime: Electron desktop app. This was chosen explicitly for this project.
- Material Design 3. Accent colour and dark theme are theme inputs (see tokens below).

## Design tokens
Defined in `design/generator/lib.py` (theme script at the bottom, `TAIL`). Two inputs: accent colour (default #6D8BFF) and dark or light (default dark). Surfaces are the background mixed with the accent at 7, 11 and 17 percent; primary container is the accent mixed toward the background; tertiary is teal (#2DD4BF dark, #0F766E light); status colours ok, warn and error each have a container tone. Type: Roboto Flex for UI, Roboto Mono for consoles. Shapes: 24 to 32 px radii on panels, pill buttons, 44 px minimum targets. Motion: rise-in on lists, flowing dashed links, pop and ring on success, shake on failure. Implement these as CSS variables so Tweaks and the Settings theme switch use the same values.

## Screens
See ROADMAP for the checklist. Key behaviours to implement beyond what is drawn: docked tab groups can be dragged (dashed drop panel marks the target), a regex builder button beside every search field opens the Regex screen, sound effects are off by default with a switch in the top bar and Settings, and the first account created becomes the owner.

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
- Remaining dialogs, mobile frames, docs site and web login page designs. See ROADMAP.
- No code, no build scripts, no CI.

## Suggested first steps
1. Scaffold Electron with a renderer using the tokens above as CSS variables; port `Main.dc.html` markup as the Workspace view.
2. Implement the server client and a minimal project open, node start and stop loop.
3. Add the build scripts early so every step ships an installer.
