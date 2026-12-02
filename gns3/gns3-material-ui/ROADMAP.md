# Roadmap

Ticks are honest: only finished work is checked.

## Design
- [x] Workspace screen (topology canvas, devices dock, properties dock, console dock)
- [x] Projects screen
- [x] Library screen (templates and appliance wizard)
- [x] Settings screen
- [x] Accent colour and dark theme tweaks
- [ ] Remaining screens: node properties dialogs, packet capture, snapshots, preferences sub-pages, first-run setup, install success and failure screens, mobile layouts
- [ ] Animation pass (editor and transitions beyond the entry animations drawn so far)

## Implementation
- [ ] Project scaffold (Electron, build.bat, build-installer.bat, Squirrel.Windows installer)
- [ ] API client for gns3-server (projects, nodes, links, templates, snapshots, notifications WebSocket)
- [ ] Workspace: topology canvas, drag and drop from devices, link drawing
- [ ] Docked panels with dockview
- [ ] Console panel (WebSocket consoles, telnet and VNC fallbacks)
- [ ] Projects, Library, Settings screens
- [ ] Packet capture and snapshots
- [ ] Docs site, release workflow, auto-update
