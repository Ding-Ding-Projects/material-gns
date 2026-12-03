# material-gns

GNS3 source snapshots plus a full Material Design 3 redesign of the GNS3 desktop interface.

## Project site

- GitHub Pages: https://ding-ding-projects.github.io/material-gns/
- Cloudflare Pages: https://material-gns.pages.dev/
- Design canvas: https://claude.ai/artifact/TrSCAeYZyPQh1wS9qvRAhz

## Layout

- `gns3/`: shallow snapshots of the GNS3 repositories (see `gns3/SOURCES.md`).
- `gns3/gns3-material-ui/`: the redesign, handoff and roadmap.
- `site/`: the static project site, deployed to both Pages hosts by the workflows in `.github/workflows/`.
## Run the workspace or host it over SSH

Double-click `start.bat` in the repository root to build and open the desktop workspace. It connects to a GNS3 2.2 controller on this computer, port 3080.

The Workspace screen follows the design board and every value on it is real: open or create a project, add a device from the list, drag devices, link two devices with the link tool, rename, start, stop, suspend, reload and delete them, save a snapshot, and type into a running device's console. Screens that are not built yet (layers, notes, packet capture, text and images on the canvas) say so. The other rail entries still open the labelled offline sample screens.

![Live workspace with two virtual PCs and one link](evidence/workspace/live-workspace.png)

| Phone | Router screen, phone |
| --- | --- |
| ![Live workspace on a phone](evidence/workspace/live-workspace-phone.jpg) | ![Router screen on a phone](evidence/workspace/merlin-router-phone.jpg) |

## Use a real Asus router (Asuswrt-Merlin or stock firmware)

The Router screen reads a real Asus router on your home network over SSH and shows its model, firmware, load, memory, temperature, addresses and the devices on the network. From the Workspace, the "Asus Merlin router" entry adds it to a project as a cloud node, which is how a GNS3 lab reaches a real network.

It only reads. There is no free text box: the console runs a short fixed list of read-only commands, and nothing in the app writes a router setting.

Set it up once on the Router screen:

1. Enter the router's home network address (the one you type to open the router's own web page), the SSH port and the sign-in name, then Save.
2. Copy the public key the app shows. The app makes this key on your computer; the private half stays there.
3. On the router's own web page, open Administration, System. Turn on SSH for the home network only, paste the key into Authorized Keys and Apply.
4. Press Test connection. The router's host key is remembered the first time. If it ever changes, the app refuses to connect until you choose Trust new host key.

No password is asked for or stored. Only home network addresses are accepted.

![Router screen showing a connected router](evidence/workspace/merlin-router.png)

The router captures above were taken against the stand-in test router in `gns3/gns3-material-ui/tests/fake-merlin.mjs`, which models an RT-BE88U on Asuswrt-Merlin 3006 with made-up addresses. A hosted copy reached a real router and was correctly refused until its key is pasted in (step 3 is done by the owner), so the readings themselves have only been seen against the stand-in.

Adding the router to a project needs a GNS3 server that can bridge to a real network (uBridge, and Npcap on Windows). Without them the app shows the server's refusal. On the hosted Linux build this was checked end to end: a virtual PC linked through a lab switch to the router node pinged the real router.

## Host it over SSH

Double-click `deploy-ssh.bat` to host the same interface on a Linux Docker engine. Enter a configured SSH alias or `user@hostname`. The workstation needs Node.js, the Docker CLI and OpenSSH. The SSH identity must already be trusted by both ends and able to run Docker on the target without an interactive password prompt. The local Docker daemon is unnecessary.

The deployer builds a controller and workspace in a separate Compose project with persistent volumes for the controller and for the router connection. The controller image builds uBridge, VPCS and Dynamips from the source snapshots in `gns3/`. This was checked on a 64-bit ARM Linux host: devices start, the console works, and two virtual PCs ping each other across a lab switch. In this hosted form the lab reaches the home network through the container host, not as a device directly on it. The web port binds to loopback on the host. The launcher prints a local browser URL after checking the page through an SSH tunnel. Keep the launcher open during use. Closing it disconnects the tunnel while the container continues running. Use the printed reconnect command to return to that same instance.
