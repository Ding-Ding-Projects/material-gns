# GNS3 Material UI

A full redesign of the GNS3 graphical client in Material Design 3, to be built as a desktop app that talks to `gns3-server` over its REST and WebSocket API. The existing PyQt client in `../gns3-gui` is left untouched.

Status: design complete for 20 screens, implementation not started. See [HANDOFF.md](HANDOFF.md) and [ROADMAP.md](ROADMAP.md).

- `design/` holds the design canvas source: 20 artboards (`*.dc.html`) and `canvas.json`.
- `design/generator/` holds the Python scripts that produced the artboards (`python3 build.py` regenerates them).
- Live design canvas: https://claude.ai/artifact/TrSCAeYZyPQh1wS9qvRAhz
