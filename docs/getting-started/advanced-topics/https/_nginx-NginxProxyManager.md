### Nginx Proxy Manager

Nginx Proxy Manager (NPM) runs Nginx with a web interface and gets Let's Encrypt certificates for you. You need Docker with Open WebUI running, and a domain name (a free DuckDNS subdomain works).

1. **Start Nginx Proxy Manager.** Create a folder with this `docker-compose.yml` and run `docker compose up -d`:

    ```yaml
    services:
      app:
        image: 'jc21/nginx-proxy-manager:latest'
        restart: unless-stopped
        ports:
          - '80:80'
          - '81:81'
          - '443:443'
        volumes:
          - ./data:/data
          - ./letsencrypt:/etc/letsencrypt
    ```

2. **Point your domain at the proxy.** At your DNS provider, point the domain at the proxy's IP (for example `192.168.0.6`). With DuckDNS, also copy your API token from its dashboard.

3. **Get a certificate.** Open `http://192.168.0.6:81`, sign in and set your admin credentials when asked. Go to **SSL Certificates > Add SSL Certificate > Let's Encrypt** and enter your domain twice, with and without a wildcard (for example `hello.duckdns.org` and `*.hello.duckdns.org`). Choose **Use a DNS challenge**, select DuckDNS and paste the token as `dns_duckdns_token=YOUR_TOKEN`. Save. Raise the propagation time to 120 seconds if validation fails.

4. **Add a proxy host.** Go to **Hosts > Proxy Hosts > Add Proxy Host**:
    - **Domain Names**: for example `openwebui.hello.duckdns.org`.
    - **Scheme** `http`, **Forward Hostname / IP** the machine running Open WebUI, **Forward Port** the port it is published on (for example `3000` for `-p 3000:8080`).
    - Turn on **Websockets Support**.
    - On the **SSL** tab, choose the certificate, and turn on **Force SSL** and **HTTP/2 Support**.
    - On the **Advanced** tab, paste this into **Custom Nginx Configuration** so streamed responses are not buffered, long generations do not time out and large uploads are accepted:

    ```nginx
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 1800;
    proxy_send_timeout 1800;
    proxy_connect_timeout 1800;
    client_max_body_size 100M;
    ```

5. **Set the public URL.** In Open WebUI, open **Settings > General** and set **WebUI URL** to `https://openwebui.hello.duckdns.org`. It is used for the redirect after SSO sign-in and for links in notifications.

Open `https://openwebui.hello.duckdns.org`. If the proxy cannot reach Open WebUI, check that local firewall software (such as Portmaster) is not blocking traffic between the containers or ports.
