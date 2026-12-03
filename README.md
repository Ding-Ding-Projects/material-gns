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

Double-click `start.bat` in the repository root to build and open the desktop workspace. The live workspace connects to a local GNS3 2.2 controller on port 3080. Create a project, add devices, connect two available ports and save a snapshot. The other screens open the labelled offline sample. Console output and installation results in the sample are simulated.

![Live GNS3 controller workspace showing two virtual PCs connected by one link](evidence/workspace/controller-workspace.png)

Double-click `deploy-ssh.bat` to host the same interface on a Linux Docker engine. Enter a configured SSH alias or `user@hostname`. The workstation needs Node.js, the Docker CLI and OpenSSH. The SSH identity must already be trusted by both ends and able to run Docker on the target without an interactive password prompt. The local Docker daemon is unnecessary.

The deployer builds a controller and workspace in a separate Compose project with a persistent controller volume. Remote provisioning has not been verified. The web port binds to loopback on the host. The launcher prints a local browser URL after checking the page through an SSH tunnel. Keep the launcher open during use. Closing it disconnects the tunnel while the container continues running. Use the printed reconnect command to return to that same instance.
