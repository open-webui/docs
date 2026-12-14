---
sidebar_position: 8
title: "HTTPS using HAProxy"
---

# How do I serve Open WebUI over HTTPS with HAProxy?

HAProxy suits deployments that already use it or that balance several Open WebUI instances. This setup terminates TLS with a Let's Encrypt certificate and routes a subdomain to Open WebUI. Install HAProxy and certbot:

```shell
sudo apt install haproxy certbot openssl -y   # Debian, Ubuntu
sudo dnf install haproxy certbot openssl -y   # RHEL, Fedora
```

## What goes in haproxy.cfg?

Replace `/etc/haproxy/haproxy.cfg` with the following. Change `chat.example.com` to your hostname and `127.0.0.1:8080` to the address Open WebUI listens on.

```shell
global
    log         127.0.0.1 local2
    chroot      /var/lib/haproxy
    pidfile     /var/run/haproxy.pid
    maxconn     4000
    user        haproxy
    group       haproxy
    daemon
    tune.ssl.default-dh-param 2048

defaults
    mode                    http
    log                     global
    option                  httplog
    option                  dontlognull
    option                  http-server-close
    option                  redispatch
    option                  h2-workaround-bogus-websocket-clients
    retries                 3
    timeout http-request    300s
    timeout queue           2m
    timeout connect         120s
    timeout client          10m
    timeout server          10m
    timeout http-keep-alive 120s
    timeout check           10s
    maxconn                 3000

frontend web
    bind 0.0.0.0:80
    bind 0.0.0.0:443 ssl crt /etc/haproxy/certs/

    # Let's Encrypt validation
    acl letsencrypt-acl path_beg /.well-known/acme-challenge/
    use_backend letsencrypt-backend if letsencrypt-acl

    # Redirect plain HTTP to HTTPS
    http-request redirect scheme https code 301 if !{ ssl_fc } !letsencrypt-acl

    acl chat-acl hdr(host) -i chat.example.com
    use_backend owui_chat if chat-acl

backend letsencrypt-backend
    server letsencrypt 127.0.0.1:8688

backend owui_chat
    option forwardfor
    option httpchk GET /health
    http-request set-header X-Forwarded-Proto https if { ssl_fc }
    server chat 127.0.0.1:8080 check
```

How this meets the [Reverse Proxy Requirements](/getting-started/advanced-topics/https/requirements):

- HAProxy forwards the WebSocket upgrade in `mode http` and does not buffer streamed responses.
- `option h2-workaround-bogus-websocket-clients` stops HAProxy advertising WebSocket over HTTP/2 to browsers, which avoids connections that freeze, so the browser uses the HTTP/1.1 upgrade.
- `option forwardfor` and the `X-Forwarded-Proto` line give Open WebUI the client IP and scheme. HAProxy passes `Host` unchanged.
- The 10-minute client and server timeouts cover long requests. HAProxy sets no body size limit.

Serve Open WebUI from the root of its own hostname, as above. It cannot run under a path such as `/chat`.

To balance several instances, add more `server` lines to `owui_chat` and set `WEBSOCKET_MANAGER=redis` with `REDIS_URL`, a shared database and the same `WEBUI_SECRET_KEY` on every instance ([Scaling](/getting-started/advanced-topics/scaling)).

## How do I get the certificate?

Ports 80 and 443 must reach HAProxy, and your DNS record must point at it. At home, forward both ports on your router.

1. HAProxy will not start without a certificate in `/etc/haproxy/certs/`, so create a placeholder:

    ```shell
    sudo mkdir -p /etc/haproxy/certs
    openssl req -x509 -newkey rsa:2048 -keyout /tmp/haproxy.key -out /tmp/haproxy.crt -days 3650 -nodes -subj "/CN=localhost"
    cat /tmp/haproxy.crt /tmp/haproxy.key | sudo tee /etc/haproxy/certs/haproxy.pem > /dev/null
    ```

2. Check the config and start HAProxy:

    ```shell
    sudo haproxy -c -f /etc/haproxy/haproxy.cfg
    sudo systemctl enable --now haproxy
    ```

3. Register with Let's Encrypt once, then request the certificate. certbot answers the challenge on port 8688, behind HAProxy:

    ```shell
    sudo certbot register --agree-tos --email you@example.com --non-interactive
    sudo certbot certonly -n --standalone --preferred-challenges http --http-01-port 8688 -d chat.example.com
    ```

4. HAProxy needs the certificate and key in one file:

    ```shell
    DOMAIN=chat.example.com
    sudo sh -c "cat /etc/letsencrypt/live/$DOMAIN/fullchain.pem /etc/letsencrypt/live/$DOMAIN/privkey.pem > /etc/haproxy/certs/$DOMAIN.pem"
    sudo chmod 600 /etc/haproxy/certs/$DOMAIN.pem
    sudo systemctl reload haproxy
    ```

certbot's renewal timer renews the certificate, but HAProxy keeps serving the old combined file until you rebuild it. Put the commands from step 4 in a script under `/etc/letsencrypt/renewal-hooks/deploy/` so they run after every renewal.

[HAProxy Manager](https://github.com/shadowdao/haproxy-manager) is a community container that generates this configuration and manages the certificates for you. Do not expose its port 8000 publicly.
