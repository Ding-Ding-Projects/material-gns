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

FROM python:3.12-slim-bookworm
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
