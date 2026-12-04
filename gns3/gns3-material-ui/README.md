# GNS3 Material UI

A full redesign of the GNS3 graphical client in Material Design 3, to be built as a desktop app that talks to `gns3-server` over its REST and WebSocket API. The existing PyQt client in `../gns3-gui` is left untouched.

Status: design complete (71 artboards on 10 pages), live workspace, real Asus router screen and home lab built; the other screens are still offline samples. See [HANDOFF.md](HANDOFF.md) and [ROADMAP.md](ROADMAP.md).

- `design/` holds the design canvas source: 71 artboards (`*.dc.html`) and `canvas.json` (pages per category, sticky notes).
- `design/generator/` holds the Python scripts that produced the artboards. Run `python build.py` from that folder to regenerate them into `design/`.
- Live design canvas: https://claude.ai/artifact/TrSCAeYZyPQh1wS9qvRAhz
- Project site: https://ding-ding-projects.github.io/material-gns/ (GitHub Pages) and https://material-gns.pages.dev/ (Cloudflare Pages)
- `live.html`, `live.js`: the live Workspace screen. `router.html`, `router-page.js`: the real Asus router screen. `app.css` and `shared.js` hold the design tokens, icons and helpers both share.
- `local-workspace.mjs`: the local server. It serves the built pages and passes a fixed list of requests to the GNS3 controller. `router.mjs`: the read-only SSH link to an Asus router.
- `tests/`: `npm test` runs the router link checks against the stand-in router in `tests/fake-merlin.mjs`.
- `home-lab.mjs`: the home lab routes (hosted build only). They create the lab devices in a project and can save one SSH public key on a lab Merlin router through its console. They act on lab devices inside GNS3 only.
- `merlin/`: what turns the official Asuswrt-Merlin firmware into a lab machine: `nvram-shim.c` (settings store), `mount` (flash volumes as folders), `lab-init` (first program in the machine) and `home-lab-start.py` (controller start and the internet-side address service). The firmware itself is downloaded at build time and never stored here.
- `compose.home-lab.yaml`: used together with `compose.yaml` by `deploy-ssh.mjs --home-lab`. Adds the lab machine, the hypervisor, the two lab networks and the Material Asus Router app.
