# GNS3 Material UI

A full redesign of the GNS3 graphical client in Material Design 3, to be built as a desktop app that talks to `gns3-server` over its REST and WebSocket API. The existing PyQt client in `../gns3-gui` is left untouched.

Status: design complete (67 artboards on 10 pages), interactive sample workspace and SSH hosting available through the root launchers. See [HANDOFF.md](HANDOFF.md) and [ROADMAP.md](ROADMAP.md).

- `design/` holds the design canvas source: 67 artboards (`*.dc.html`) and `canvas.json` (pages per category, sticky notes).
- `design/generator/` holds the Python scripts that produced the artboards. Run `python3 build.py` from that folder to regenerate them into `design/`.
- Live design canvas: https://claude.ai/artifact/TrSCAeYZyPQh1wS9qvRAhz
- Project site: https://ding-ding-projects.github.io/material-gns/ (GitHub Pages) and https://material-gns.pages.dev/ (Cloudflare Pages)
