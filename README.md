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

## Home lab: the Merlin firmware as a lab router

The hosted build can run the official Asuswrt-Merlin firmware for the RT-BE88U as a device inside a GNS3 project, with the Material Asus Router app managing it and a "Brother's computer" behind it. This part never touches a real router.

![The home lab running in the workspace, with the Merlin router selected](evidence/home-lab/merlin-router-in-workspace.jpg)

Host it with `deploy-ssh.bat user@host --home-lab`. The host must be 64-bit ARM Linux with Docker and `/dev/kvm` (it was built and checked on a Raspberry Pi 5), and one host holds one home lab. The deployer prints three addresses, all reached through its SSH tunnel: the workspace, the router manager and the firmware's own web page. The router manager is the Material Asus Router app running as its own container on the lab's home network.

1. Open or create a project and choose **Home lab** in Devices. It adds Internet, Merlin-router, Home-switch, Brothers-computer and Router-manager, and links them.
2. Press **Start all**. The router needs about four minutes the first time (the firmware's own first start, then one restart with the lab settings) and about two minutes after that. Brother's computer keeps asking for an address until the router answers.
3. Open the router manager, create its owner account, choose "This app's SSH key" and create a key.
4. In the workspace select Merlin-router, paste that public key under "Allow an SSH key to sign in" and press **Allow this key**. Back in the manager press Connect, compare the host key and approve it.

| Brother's computer reaches the internet through the router | The manager connected to the lab router |
| --- | --- |
| ![Console of Brother's computer with ping replies](evidence/home-lab/brothers-computer-reaches-internet.jpg) | ![Material Asus Router showing RT-BE88U, Merlin](evidence/home-lab/router-manager-connected.jpg) |

### Brother madness meter

Brother's computer carries a live score from 0 to 100 on the canvas, and its properties show the meter with the reasons. The score is measured, not made up: every two seconds the workspace, which sits on the lab's home network, checks whether his computer is on, whether his cable and the router's internet cable are in, whether the router answers, and whether a name lookup gets through the router to the internet (a router without internet answers every name with itself, and the meter says so). Delay and packet loss set on his link count too. Trouble makes the score climb for as long as it lasts; it comes down slowly once things work again.

The node shows it: a slow green glow when calm, a wobble when annoyed, shaking when mad, and at the top shock rings, alarm colours and a flashing canvas. With reduced motion switched on in the system, only the colours, the number and the words change.

| Nuclear: the router's internet cable was pulled | The firmware's own sign-in page |
| --- | --- |
| ![Brother's computer at 100 with the meter card](evidence/home-lab/brother-madness-nuclear.jpg) | ![ASUS sign-in page for the RT-BE88U](evidence/home-lab/firmware-web-sign-in.jpg) |

### The firmware's own web page

The firmware's web management is left as it is. It only answers a browser that addresses it by the router's own address, so "Open the firmware's own web page" on the Merlin router goes through a pass-through in the workspace that presents that address and changes nothing else. The genuine sign-in page appears. The lab does not set a router password, so signing in needs one that you set yourself on the router's console; that step and the pages behind the sign-in have not been checked.

What runs is the firmware's own software, unchanged: its init, web server, DHCP and DNS server, firewall and NAT rules, SSH server and settings tool. The firmware is downloaded from the Asuswrt-Merlin project's release files when the lab image is built and checked against its SHA-256. It is not stored in this repository.

What differs from the hardware, plainly:

- **Kernel and hardware.** The router's own kernel and its Broadcom drivers only run on the router. The lab machine uses a stock Debian kernel in a QEMU machine with the host's hypervisor. There are no Wi-Fi radios, no switch chip, no lights, no USB and no hardware acceleration, and the firmware's log says so about the ports it cannot find.
- **Settings and flash.** The router keeps settings in a Broadcom kernel driver and in flash volumes. Here `merlin/nvram-shim.c` answers the same calls from files, and the flash volumes are ordinary folders. Settings and JFFS survive restarts of the device.
- **Lab choices.** After the firmware's first start the lab sets the router address to 198.18.50.1, the address pool to .100 through .199, SSH to home network only with keys only, marks the setup wizard as done, and turns off automatic WAN port detection (this model otherwise makes the LAN port its WAN port when the WAN cable is pulled, which rearranges the lab). The firmware's own web page gets no password from this.
- **Ports.** Adapter 0 is WAN and adapters 1 to 3 are LAN 1 to 3, which is this model's fixed layout once automatic WAN port detection is off.

Checked on the hosted build: the firmware starts and stays up; its WAN port gets an address from the lab's internet side; Brother's computer gets its address from the firmware's DHCP server, pings the router and reaches the internet through the firmware's NAT; the router manager signs in with its own key after the host key was compared with the router's own, and shows the model, the firmware version, the internet link, memory and the devices, including Brother's computer.

Also checked: pulling the router's internet cable takes the meter to 100 within about twenty seconds and plugging it back brings it down again; the firmware's sign-in page opens in a browser.

Not checked: a settings change made through the manager's own unlock steps (the manager starts read-only by design), signing in to the firmware's own web page, and anything to do with Wi-Fi. Hosts that are not 64-bit ARM are not supported.

## Host it over SSH

Double-click `deploy-ssh.bat` to host the same interface on a Linux Docker engine. Enter a configured SSH alias or `user@hostname`. The workstation needs Node.js, the Docker CLI and OpenSSH. The SSH identity must already be trusted by both ends and able to run Docker on the target without an interactive password prompt. The local Docker daemon is unnecessary.

The deployer builds a controller and workspace in a separate Compose project with persistent volumes for the controller and for the router connection. The controller image builds uBridge, VPCS and Dynamips from the source snapshots in `gns3/`. This was checked on a 64-bit ARM Linux host: devices start, the console works, and two virtual PCs ping each other across a lab switch. In this hosted form the lab reaches the home network through the container host, not as a device directly on it. The web port binds to loopback on the host. The launcher prints a local browser URL after checking the page through an SSH tunnel. Keep the launcher open during use. Closing it disconnects the tunnel while the container continues running. Use the printed reconnect command to return to that same instance.

## Dim Sum condition

The dim sum code (the dim sum surprise, its switch and the dim sum release code
names) can never be turned off and may not be modified, removed or bypassed
without written permission. See `LICENSE`.

## Feature conditions

Each feature the software ships is protected by its own condition in `LICENSE`. No one may modify,
remove, disable or bypass a protected feature without written permission.
