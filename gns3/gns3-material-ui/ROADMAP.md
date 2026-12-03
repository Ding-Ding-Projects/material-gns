# Roadmap

Ticks are honest: only finished work is checked. The design has not been reviewed visually by a person yet; expect polish fixes.

## Design (67 artboards on 10 canvas pages)
- [x] Core app: workspace, projects, library, node properties, console and capture, snapshots and servers
- [x] Dialogs and wizards: preferences, appliance wizard steps 3 and 4, symbol picker, project export, idle-PC finder, link filters, new template, diagnostics, start capture
- [x] Tools: regex builder (create, test, debug, use, library, GREP, history), animation editor
- [x] Account and settings: first owner account, first-run setup with vocabulary JSON drop and profile folder in Git, first-run server step, settings, hosted login, Tailscale login page
- [x] Install and updates: success and failure takeovers, updates and build tool
- [x] Hosting: deploy hub, instance manager with guided terminal setup, Docker, VirtualBox, VMware, USB, Raspberry Pi and Amazon cloud flows, appliance image builder
- [x] Play: Minecraft server manager
- [x] Docs and web: docs site, About homepage, phone-size PDF page
- [x] Mobile: a phone frame for every desktop screen
- [x] Theme tweaks (accent, dark or light), motion on every screen, sticky notes, pages per category

## Implementation
- [ ] Project scaffold (Electron, build.bat, build-installer.bat, Squirrel.Windows installer)
- [ ] API client for gns3-server (projects, nodes, links, templates, snapshots, notifications WebSocket)
- [ ] Workspace: topology canvas, drag and drop from devices, link drawing
- [ ] Docked panels with dockview
- [ ] Console panel (WebSocket consoles, telnet and VNC fallbacks)
- [ ] Rich text with TinyMCE
- [ ] Regex builder, animation editor
- [ ] Accounts (first account is owner), vocabulary JSON import, sound effects
- [ ] Dialogs and wizards
- [ ] Install takeovers, updates, build tool
- [ ] Deploy hub, deployment app flows, instance manager, hosted web app and appliance image pair
- [ ] Minecraft server manager
- [ ] Mobile layouts
- [ ] Docs site (GitHub Pages) and phone-size PDF, release workflow, auto-update
- [x] Compile the 67 source boards and serve the sample workspace through an authenticated SSH tunnel.

- [x] Open all 67 built screens and verify two VPCS nodes, a link and a snapshot against GNS3 2.2.61.
- [ ] Connect the remaining sample workflows to live services and verify design parity before SSH provisioning.
