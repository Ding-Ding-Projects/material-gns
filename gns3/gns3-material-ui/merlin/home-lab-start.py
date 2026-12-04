"""Starts the home lab's controller, or with the word "addresses" its internet-side address service.

Controller: makes the router machine's files visible to the GNS3 server and lets it start ARM
machines with the host's hypervisor, then starts the server.

Address service: hands out addresses on the internet-side network, so a lab router's WAN port
works like a modem port at home. It runs in its own container because a lab device cannot reach
the controller's own address through the controller's network card.
"""
import ipaddress
import json
import os
import subprocess
import sys
from pathlib import Path


def serve_addresses():
    addresses = json.loads(subprocess.run(["ip", "-j", "-4", "addr"], capture_output=True, text=True, check=True).stdout)
    routes = json.loads(subprocess.run(["ip", "-j", "-4", "route"], capture_output=True, text=True, check=True).stdout)
    gateway = next(route["gateway"] for route in routes if route.get("dst") == "default")
    for entry in addresses:
        for info in entry.get("addr_info", []):
            network = ipaddress.ip_interface(f'{info["local"]}/{info["prefixlen"]}').network
            if entry["ifname"] == "lo" or ipaddress.ip_address(gateway) not in network:
                continue
            # The top of the network, away from the few addresses containers take.
            last = int(network.broadcast_address)
            first, end = ipaddress.ip_address(last - 60), ipaddress.ip_address(last - 10)
            print(f'home lab: addresses {first} to {end} on {entry["ifname"]}', flush=True)
            os.execvp("dnsmasq", ["dnsmasq", "--keep-in-foreground", "--interface=" + entry["ifname"], "--bind-interfaces",
                                  f"--dhcp-range={first},{end},12h", "--dhcp-option=option:router," + gateway, "--no-hosts",
                                  "--pid-file=", "--dhcp-leasefile=/tmp/internet-side.leases", "--log-facility=-"])
    sys.exit("home lab: no internet-side network found")


if sys.argv[1:] == ["addresses"]:
    serve_addresses()

home = Path.home()
images = home / "GNS3" / "images" / "QEMU"
images.mkdir(parents=True, exist_ok=True)
for source in Path("/opt/merlin").iterdir():
    link = images / source.name
    if link.is_symlink() or link.exists():
        link.unlink()
    link.symlink_to(source)

config = home / ".config" / "GNS3" / "2.2" / "gns3_server.conf"
if not config.exists():
    config.parent.mkdir(parents=True, exist_ok=True)
    # GNS3 2.2 only knows hardware acceleration for x86. The machine template asks for it itself.
    config.write_text("[Qemu]\nenable_hardware_acceleration = false\nrequire_hardware_acceleration = false\n")

os.execv(sys.executable, [sys.executable, "-m", "gns3server", "--host", "0.0.0.0", "--port", "3080"])
