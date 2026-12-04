# Lab tools are built from the source snapshots beside this folder: the packaged VPCS is too old
# for GNS3 2.2, and switches and hubs need Dynamips.
FROM python:3.12-slim-bookworm AS tools
RUN apt-get update && apt-get install -y --no-install-recommends build-essential cmake libpcap-dev libelf-dev && rm -rf /var/lib/apt/lists/*
COPY ubridge /tmp/ubridge
RUN make -C /tmp/ubridge
COPY vpcs /tmp/vpcs
RUN make -C /tmp/vpcs/src -f Makefile.linux CCOPT="-O2"
COPY dynamips /tmp/dynamips
RUN cmake -S /tmp/dynamips -B /tmp/dynamips-build -DCMAKE_BUILD_TYPE=Release && cmake --build /tmp/dynamips-build -j4 && cmake --install /tmp/dynamips-build --prefix /opt/dynamips

# The plain controller: compose.yaml builds this target.
FROM python:3.12-slim-bookworm AS controller
RUN apt-get update && apt-get install -y --no-install-recommends libpcap0.8 libelf1 libcap2-bin && rm -rf /var/lib/apt/lists/*
COPY --from=tools /tmp/ubridge/ubridge /tmp/vpcs/src/vpcs /opt/dynamips/bin/dynamips /usr/local/bin/
# The bridge helper alone may open raw network sockets; the server itself stays unprivileged.
RUN setcap cap_net_admin,cap_net_raw=ep /usr/local/bin/ubridge
WORKDIR /opt/controller
COPY gns3-server/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY gns3-server/gns3server ./gns3server
RUN useradd --create-home --uid 10001 gns3
USER gns3
CMD ["python","-m","gns3server","--host","0.0.0.0","--port","3080"]

# A lab machine made from the official Asuswrt-Merlin firmware for the RT-BE88U.
# The firmware is downloaded here and checked against its published hash; it is
# never stored in this repository. Needs a 64-bit ARM build host.
FROM debian:bookworm-slim AS merlin
ARG FIRMWARE_URL=https://sourceforge.net/projects/asuswrt-merlin/files/RT-BE88U/Release/RT-BE88U_3006_102.7_2.zip/download
ARG FIRMWARE_FILE=RT-BE88U_3006_102.7_2_nand_squashfs.pkgtb
ARG FIRMWARE_SHA256=ba1bd9365e617fad5f18c4deccc288a1d0e7b655ccec0cd91ebd186e7312c552
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl unzip binwalk squashfs-tools \
    gcc-arm-linux-gnueabi libc6-dev-armel-cross linux-image-arm64 initramfs-tools e2fsprogs qemu-utils kmod patchelf \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /work
RUN curl -fsSL -o firmware.zip "$FIRMWARE_URL" && unzip -q firmware.zip \
 && echo "$FIRMWARE_SHA256  $FIRMWARE_FILE" | sha256sum -c - \
 && offset=$(binwalk "$FIRMWARE_FILE" | awk '/Squashfs filesystem/ {print $1; exit}') \
 && tail -c +$((offset + 1)) "$FIRMWARE_FILE" > root.squashfs \
 && unsquashfs -q -n -d rootfs root.squashfs && rm firmware.zip root.squashfs "$FIRMWARE_FILE"
COPY gns3-material-ui/merlin/nvram-shim.c gns3-material-ui/merlin/lab-init gns3-material-ui/merlin/mount ./
# The stand-in settings library goes in front of the two firmware libraries.
# A Windows checkout may hand over these scripts with Windows line endings.
RUN set -e; sed -i 's/\r$//' lab-init mount; for lib in libnvram libwlcsm; do \
      mv rootfs/lib/$lib.so rootfs/lib/${lib}_orig.so; patchelf --set-soname ${lib}_orig.so rootfs/lib/${lib}_orig.so; \
      arm-linux-gnueabi-gcc -shared -fPIC -O2 -nostdlib -fno-stack-protector -U_FORTIFY_SOURCE \
        -Wl,-soname,$lib.so -Wl,--no-as-needed -o rootfs/lib/$lib.so nvram-shim.c rootfs/lib/${lib}_orig.so rootfs/lib/libc.so.6 -lgcc; \
    done \
 && install -m 755 lab-init rootfs/sbin/lab-init && rm rootfs/bin/mount && install -m 755 mount rootfs/bin/mount && mkdir -p rootfs/nvdata rootfs/lab
# A stock kernel with its modules, because the router's own kernel only runs on the router.
RUN set -e; version=$(ls /lib/modules | head -n 1); mkdir /out; \
    mkdir -p rootfs/lib/modules && cp -a /lib/modules/$version rootfs/lib/modules/ && depmod -b rootfs $version; \
    printf 'virtio_blk\nvirtio_pci\next4\n' >> /etc/initramfs-tools/modules; \
    mkinitramfs -o /out/merlin-initrd.img $version && cp /boot/vmlinuz-$version /out/merlin-vmlinuz; \
    mke2fs -q -t ext4 -d rootfs -L merlin /tmp/merlin.raw 1G && qemu-img convert -c -O qcow2 /tmp/merlin.raw /out/merlin-rt-be88u.qcow2 && rm /tmp/merlin.raw

# The controller with that machine, a hypervisor to run it and an address service
# for lab devices on the internet side: compose.home-lab.yaml builds this target.
FROM controller AS home-lab
USER root
RUN apt-get update && apt-get install -y --no-install-recommends qemu-system-arm qemu-utils ipxe-qemu dnsmasq-base iproute2 && rm -rf /var/lib/apt/lists/* \
 && setcap cap_net_bind_service,cap_net_admin,cap_net_raw=ep /usr/sbin/dnsmasq
COPY --from=merlin /out/ /opt/merlin/
COPY gns3-material-ui/merlin/home-lab-start.py /opt/controller/
USER gns3
CMD ["python","/opt/controller/home-lab-start.py"]
