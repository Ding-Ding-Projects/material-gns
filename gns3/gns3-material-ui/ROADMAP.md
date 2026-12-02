# Roadmap

Ticks are honest: only finished work is checked.

## Design (20 artboards on the canvas)
- [x] Workspace: topology canvas, floating toolbar, docked devices, properties and console panels, dock drop target
- [x] Projects, Library with appliance wizard
- [x] Node properties dialog with rich text notes
- [x] Console and packet capture (docked consoles, regex filter, Wireshark hand-off)
- [x] Snapshots and compute servers
- [x] Regex builder (create, test, debug, use, library, GREP, history; flavors, explain, replace, code)
- [x] Animation editor (stage, timeline, easing, presets)
- [x] Welcome (first account becomes owner) and first-run setup (profile folder kept in Git, vocabulary JSON drop)
- [x] Settings (sound off switch, theme, update, profile folder, server)
- [x] Install success and install failure full-screen takeovers
- [x] Updates and build tool screen
- [x] Deploy hub (Docker, VirtualBox, VMware, USB, Raspberry Pi, Amazon cloud with guided CLI sign-in, one-click deploy, link or SSH hand-back, verified LAN URL, Tailscale login note)
- [x] Instance manager with guided terminal setup
- [x] Minecraft server manager
- [x] Mobile frames: workspace, projects, deploy
- [x] Theme tweaks (accent, dark or light) on every screen; sticky notes on the canvas
- [ ] Remaining dialogs: preferences sub-pages, appliance wizard later steps, symbol picker, project export wizard, idle-PC dialog, filter dialog, first-run server step
- [ ] Remaining mobile frames: console, library, settings, regex, animation
- [ ] Docs site and About page design
- [ ] Dedicated hosted web login page with the Tailscale login on a different port (universal version)
- [ ] Deployment app design as its own application with all target flows in detail

## Implementation
- [ ] Project scaffold (Electron, build.bat, build-installer.bat, Squirrel.Windows installer)
- [ ] API client for gns3-server (projects, nodes, links, templates, snapshots, notifications WebSocket)
- [ ] Workspace: topology canvas, drag and drop from devices, link drawing
- [ ] Docked panels with dockview
- [ ] Console panel (WebSocket consoles, telnet and VNC fallbacks)
- [ ] Rich text with TinyMCE
- [ ] Regex builder, animation editor
- [ ] Accounts (first account is owner), vocabulary JSON import, sound effects
- [ ] Install takeovers, updates, build tool
- [ ] Deploy hub and instance manager, hosted web app and appliance image pair
- [ ] Minecraft server manager
- [ ] Mobile layouts
- [ ] Docs site, release workflow, auto-update
