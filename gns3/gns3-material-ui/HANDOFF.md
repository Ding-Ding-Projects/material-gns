# Handoff: implement the GNS3 Material UI

Audience: the next agent implementing this design. The design now covers 71 artboards on 10 canvas pages; the desktop entry point and SSH-hosted sample workspace now exist.

## What exists
- Design canvas (editable): https://claude.ai/artifact/TrSCAeYZyPQh1wS9qvRAhz
- Design source in `design/`: 71 Design Component files plus `canvas.json` (pages: Core app, Dialogs and wizards, Tools, Account and settings, Install and updates, Hosting, Play, Docs and web, Mobile). Read them as the visual spec. `design/generator/` regenerates them from Python helpers (`lib.py` holds shared tokens, icons and components; `p1` to `p9` hold the screens).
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
- The Workspace screen is built to the Main board and is live: projects, devices from the controller's templates, drag, links, rename, start, stop, suspend, reload, delete, snapshots, port list, topology summary, search, dark and light. Checked in a browser against GNS3 2.2.61 on Windows (create, link, rename, snapshot) and against the hosted Linux build (start, stop, console, ping between two virtual PCs across a switch).
- The console panel connects to a running device through a WebSocket bridge in `local-workspace.mjs`. Checked against running virtual PCs on the hosted build.
- The real Asus router screen (board `Merlin`, pages `router.html` and `router-page.js`, server module `router.mjs`) is built and checked against the stand-in router in `tests/fake-merlin.mjs`. The hosted build reached a real router over SSH and was refused, as designed, because the owner has not pasted the app's public key into the router yet; real readings are therefore still unseen. Adding the router to a project makes a cloud node; on the hosted build a virtual PC linked through a switch to that node pinged the real router. On Windows that step needs uBridge and Npcap and was refused on the test computer.
- The workspace image installs one package (`ssh2`) and keeps the router connection in a volume. The controller image builds uBridge, VPCS and Dynamips from the snapshots in `gns3/` (the packaged VPCS is too old for GNS3 2.2) and gives the bridge helper, and only it, raw network rights. Both were built and run through `deploy-ssh` on a 64-bit ARM Linux host. In that form the lab reaches the home network through the container host's address translation; putting lab devices directly on the home network needs host networking and is not built.
- Layers, notes, packet capture, canvas text and images, sound, accounts, dockview panels, TinyMCE, installer packaging and every other screen are still not built. The other rail entries open the offline sample boards.
- The home lab (boards `HomeLab` and `MobileHomeLab`, server module `home-lab.mjs`, folder `merlin/`, `compose.home-lab.yaml`) is built and checked on a hosted 64-bit ARM build. The official Asuswrt-Merlin RT-BE88U firmware runs as a QEMU machine with the host's hypervisor: its own init, web server, DHCP and DNS server, firewall, NAT and SSH server. The Material Asus Router app, on the lab's home network, signed in to it with its own key and read it. A virtual PC named Brothers-computer got its address from the firmware and reached the internet through it.
- How the lab machine is made, for whoever changes it: the firmware's root file system is unpacked from the release file; `nvram-shim.c` is linked in front of `libnvram.so` and `libwlcsm.so` (the originals stay, renamed, for everything else); `mount` turns `ubi:` mounts into folders; `lab-init` loads the firewall modules (the firmware turns on-demand loading off), gives it GPIO files that read "not pressed", and applies the lab settings only after the firmware's first start, followed by one restart. Seeding settings before the first start makes the firmware skip its port layout: WAN and LAN end up in one bridge.
- Two facts about the lab networks: a lab device cannot reach the controller's own address through the controller's network card, so the internet-side address service runs in its own container; and the lab router's address must be reserved in the lab network, or Docker hands it to a container.
- Brother madness meter: `madness()` in `home-lab.mjs` reads the project and probes the lab router from the workspace container, which sits on the lab's home network; `moodTarget` and `moodStep` are the pure parts and are covered by a check. The canvas classes are `mood-calm` to `mood-nuclear` in `app.css`. The score is kept in memory per project and starts again when the workspace restarts.
- The firmware's web page is reached through `startRouterWeb()` (a pass-through on port 8081 that presents the router's own address, because the firmware refuses any other). It rewrites the address in three request and response headers and nothing in the pages.
- The lab turns off the firmware's automatic WAN port detection. With it on, deleting the WAN link made the firmware take the LAN port as WAN and bridge the old WAN port into the home network. With it off the layout is fixed: the first network card is WAN and the others are LAN, and the lab links follow that.
- Not checked in the home lab: a settings change through the manager's own unlock steps, signing in to the firmware's web page (the lab sets no password), Wi-Fi. Only 64-bit ARM hosts with `/dev/kvm` are supported, one home lab per host.
- The hosted design canvas has not been republished with the four new boards (`Merlin`, `MobileMerlin`, `HomeLab`, `MobileHomeLab`); the files in `design/` are current.
- The design has not been visually reviewed by a person; some spacing and overflow fixes are likely. Fix in the generator and republish, or edit the canvas directly.

## Suggested first steps
1. Scaffold Electron with a renderer using the tokens above as CSS variables; port `Main.dc.html` markup as the Workspace view.
2. Implement the server client and a minimal project open, node start and stop loop.
3. Add the build scripts early so every step ships an installer.

## Interactive prototype behavior (implement to match)
- Live workspace: select, start, stop, suspend nodes, start all and stop all, snapshots, console text.
- Regex builder: real RegExp engine with highlighting, match list, replace, token explanations, library, history and code generation.
- Animation player: play, scrub and easing controls.
- Deploy picker: six target cards with detail panels linking to each flow.
- Settings and Preferences: vertical tab panels; the dark switch drives the theme.
- Install and deploy takeovers (success and failure) are full-screen animated sequences with a Replay button.
- Public docs site lives in `site/` and is published with GitHub Pages (`.github/workflows/pages.yml`).
- Website boards (page "Website"): SiteHome, SiteTools, SiteAppearance (design system), SiteChangelog (appearance and tour) and SiteMobile (canvas) design the project site in `site/`, which implements them. `generator/snapshots.py` renders every board to `site/canvas/` for the site's Canvas page; both Pages workflows run it in the build.
