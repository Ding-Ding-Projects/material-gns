# Roadmap

Ticks are honest: only finished work is checked. The design has not been reviewed visually by a person yet; expect polish fixes.

## Design (71 artboards on 10 canvas pages)
- [x] Core app: workspace, projects, library, node properties, console and capture, snapshots and servers, real Asus router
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
  - [x] Live Workspace screen built to the Main board: projects, devices, drag, links, rename, node actions, delete, snapshots, ports, summary, search, phone layout. Checked in a browser against GNS3 2.2.61.
  - [ ] Drag a device from the list onto the canvas (today a click adds it), layers, notes, canvas text and images
  - [x] Start devices and use the console: two virtual PCs pinged each other across a lab switch on the hosted Linux build
- [ ] Docked panels with dockview
- [ ] Console panel (WebSocket consoles, telnet and VNC fallbacks). WebSocket console works against running virtual PCs; telnet and VNC fallbacks are not built.
- [ ] Rich text with TinyMCE
- [ ] Regex builder, animation editor
- [ ] Accounts (first account is owner), vocabulary JSON import, sound effects
- [ ] Dialogs and wizards
- [ ] Install takeovers, updates, build tool
- [ ] Deploy hub, deployment app flows, instance manager, hosted web app and appliance image pair
- [ ] Minecraft server manager
- [ ] Mobile layouts
- [ ] Docs site (GitHub Pages) and phone-size PDF, release workflow, auto-update
- [x] Compile the source boards and serve the sample workspace through an authenticated SSH tunnel.

- [x] Open all built screens and verify two VPCS nodes, a link and a snapshot against GNS3 2.2.61.
- [ ] Connect the remaining sample workflows to live services and verify design parity before SSH provisioning.

## Real Asus router (Asuswrt-Merlin and stock firmware)
- [x] Design boards: Asus Merlin router, desktop and phone
- [x] Read-only SSH link: key sign-in with a key made by the app, pinned host key, home network addresses only, fixed command list
- [x] Router screen: identity, load, memory, temperature, uptime, addresses, devices, read-only console, guided connection steps
- [x] Checks against a stand-in RT-BE88U on Asuswrt-Merlin 3006, including the checks failing when the read-only rule or the host key rule is broken on purpose
- [ ] Read a real router (the hosted build reaches it and is refused until the owner pastes the public key into the router)
- [x] Add the router to a project as a cloud node: on the hosted Linux build a virtual PC pinged the real router through it
- [ ] Put lab devices directly on the home network (host networking for the hosted controller)
- [x] Build and run both container images through `deploy-ssh` (controller with uBridge, VPCS and Dynamips built from source)
- [ ] Republish the hosted design canvas with the four new boards

## Home lab (Asuswrt-Merlin firmware as a lab router)
- [x] Design boards: Home lab, desktop and phone
- [x] Lab machine built from the official RT-BE88U firmware, downloaded and hash-checked at build time, never stored in the repository
- [x] The firmware's own init, web server, DHCP and DNS server, firewall, NAT and SSH server run in a QEMU machine with the host's hypervisor
- [x] One-step lab in a project: Internet, Merlin-router, Home-switch, Brothers-computer, Router-manager and their links
- [x] Brother's computer gets its address from the firmware and reaches the internet through it (checked on the hosted build)
- [x] Material Asus Router on the lab's home network signs in with its own key and reads the lab router (checked on the hosted build)
- [x] Save one SSH public key on the lab router from the workspace; anything that is not a public key is refused
- [x] Checks for the lab builder and the key route against a stand-in server, including the key check failing when the rule is broken on purpose
- [ ] A settings change made through the manager's own unlock steps
- [x] Brother madness meter: live score from real probes, shown on his computer with animation by level and as a meter with reasons; honours reduced motion
- [x] The firmware's own web page opens in a browser, untouched, through a pass-through that presents the router's address
- [x] The router manager runs as its own container on the lab's home network
- [ ] Sign in to the firmware's own web page and use it (the lab sets no router password)
- [ ] Wi-Fi, switch chip, lights and USB: the lab machine has none of them
- [ ] Hosts that are not 64-bit ARM, and more than one home lab on a host
- [ ] Open the lab router from the Windows desktop app (the home lab is part of the hosted build only)
