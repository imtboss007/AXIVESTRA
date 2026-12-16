FROM node:22-bookworm-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 HOME=/tmp/bridge-home XDG_CACHE_HOME=/tmp/bridge-cache
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv git ca-certificates && rm -rf /var/lib/apt/lists/* && python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
WORKDIR /opt/bridge
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
RUN useradd --uid 10001 --create-home --shell /usr/sbin/nologin bridge && mkdir -p /state /workspaces /tmp/bridge-home /tmp/bridge-cache && chown -R bridge:bridge /opt/bridge /state /workspaces /tmp/bridge-home /tmp/bridge-cache
USER 10001:10001
EXPOSE 8080
CMD ["uvicorn", "app.api:app", "--host", "0.0.0.0", "--port", "8080"]
