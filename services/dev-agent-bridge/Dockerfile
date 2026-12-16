FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOME=/tmp/bridge-home \
    XDG_CACHE_HOME=/tmp/bridge-cache \
    PIP_NO_CACHE_DIR=1

# OpenHands SDK 1.61 requires Python 3.12+. Install Node 22 for repository validation.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl gnupg git \
    && install -d -m 0755 /etc/apt/keyrings \
    && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
       | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg \
    && chmod a+r /etc/apt/keyrings/nodesource.gpg \
    && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main" \
       > /etc/apt/sources.list.d/nodesource.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends nodejs \
    && node --version \
    && npm --version \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/bridge
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY app ./app

RUN useradd --uid 10001 --create-home --shell /usr/sbin/nologin bridge \
    && mkdir -p /state /workspaces /tmp/bridge-home /tmp/bridge-cache \
    && chown -R bridge:bridge /opt/bridge /state /workspaces /tmp/bridge-home /tmp/bridge-cache

USER 10001:10001
EXPOSE 8080
CMD ["uvicorn", "app.api:app", "--host", "0.0.0.0", "--port", "8080"]
