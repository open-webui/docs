### Self-Signed Certificate with Nginx on Windows

For internal or development use on Windows, Nginx with a self-signed certificate serves Open WebUI over HTTPS on your LAN, which browsers require for the microphone. This assumes you installed Open WebUI with `pip` and run `open-webui serve`, without Docker.

#### Step 1: Install OpenSSL

Install the precompiled binaries from [Shining Light Productions](https://slproweb.com/), or with [Chocolatey](https://chocolatey.org/):

```bash
choco install openssl -y
```

`openssl version` should then print a version such as `OpenSSL 3.x.x`.

#### Step 2: Install Nginx

Download Nginx for Windows from [nginx.org](https://nginx.org) and extract it to a folder such as `C:\nginx`.

#### Step 3: Generate a Certificate

```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout nginx.key -out nginx.crt
```

Move `nginx.key` and `nginx.crt` to `C:\nginx`.

#### Step 4: Configure Nginx

Find your LAN IP address with `ipconfig` (for example `192.168.1.15`), then replace `C:\nginx\conf\nginx.conf` with the following, using your address:

```conf
worker_processes  1;

events {
    worker_connections  1024;
}

http {
    include       mime.types;
    default_type  application/octet-stream;

    sendfile        on;
    keepalive_timeout  120;

    map $http_upgrade $connection_upgrade {
        default upgrade;
        ''      close;
    }

    server {
        listen 80;
        server_name 192.168.1.15;

        return 301 https://$host$request_uri;
    }

    server {
        listen 443 ssl;
        server_name 192.168.1.15;

        ssl_certificate C:\\nginx\\nginx.crt;
        ssl_certificate_key C:\\nginx\\nginx.key;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
        ssl_prefer_server_ciphers on;

        # Profile and model images - cached for performance
        location ~ ^/api/v1/(users/[^/]+/profile/image|models/model/profile/image)$ {
            proxy_pass http://localhost:8080;
            proxy_http_version 1.1;
            proxy_set_header Host $host;

            # Cache images for 1 day
            expires 1d;
            add_header Cache-Control "public, max-age=86400";
        }

        location ~* ^/(auth|api|oauth|admin|signin|signup|signout|login|logout|sso)/ {
            proxy_pass http://localhost:8080;

            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection $connection_upgrade;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;

            proxy_buffering off;
            proxy_cache off;
            client_max_body_size 100M;
            proxy_read_timeout 10m;

            add_header Cache-Control "no-store, no-cache, must-revalidate" always;
            expires -1;
        }

        location ~* \.(css|jpg|jpeg|png|gif|ico|svg|woff|woff2|ttf|eot)$ {
            proxy_pass http://localhost:8080;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            
            expires 7d;
            add_header Cache-Control "public, immutable";
        }

        location / {
            proxy_pass http://localhost:8080;

            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection $connection_upgrade;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;

            proxy_buffering off;
            proxy_cache off;
            client_max_body_size 100M;
            
            # Extended timeout for long LLM completions (30 minutes)
            proxy_read_timeout 1800;
            proxy_send_timeout 1800;
            proxy_connect_timeout 1800;

            add_header Cache-Control "public, max-age=300, must-revalidate";
        }
    }
}
```

From `C:\nginx`, check the file with `nginx -t`, then start Nginx with `nginx`, or reload a running one with `nginx -s reload`.

Open `https://192.168.1.15` from another device on your LAN, and allow Nginx through Windows Firewall if it does not load.
