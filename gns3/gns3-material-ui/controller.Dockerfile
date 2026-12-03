FROM python:3.12-slim-bookworm AS bridge
RUN apt-get update && apt-get install -y --no-install-recommends build-essential libpcap-dev && rm -rf /var/lib/apt/lists/*
COPY ubridge /tmp/ubridge
RUN make -C /tmp/ubridge

FROM python:3.12-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libpcap0.8 vpcs && rm -rf /var/lib/apt/lists/*
COPY --from=bridge /tmp/ubridge/ubridge /usr/local/bin/ubridge
WORKDIR /opt/controller
COPY gns3-server/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY gns3-server/gns3server ./gns3server
RUN useradd --create-home --uid 10001 gns3
USER gns3
CMD ["python","-m","gns3server","--host","0.0.0.0","--port","3080"]
