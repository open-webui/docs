---
sidebar_position: 18
title: "Yacy"
description: "Connect a self-hosted YaCy peer-to-peer search instance to Open WebUI."
---

:::note
This is a contributed guide. See [Web Search environment variables](/reference/env-configuration#web-search) for shared settings and [Web Search troubleshooting](/troubleshooting/web-search) for common issues.
:::

## Yacy API

### Setup

1. Navigate to: `Settings` -> `Web Search` (admin section)
2. Turn on the `Web Search` toggle
3. Set `Web Search Engine` from dropdown menu to `yacy`
4. Set `Yacy Instance URL` to one of the following examples:

    - `http://yacy:8090` (using the container name and exposed port, suitable for Docker-based setups)
    - `http://host.docker.internal:8090` (using the `host.docker.internal` DNS name and the host port, suitable for Docker-based setups)
    - `https://<yacy.local>:8443` (using a local domain name, suitable for local network access)
    - `https://yacy.example.com` (using a custom domain name for a self-hosted Yacy instance, suitable for public or private access)
    - `https://yacy.example.com:8443` (using https over the default Yacy https port)

5. Enter a Yacy username, which the form requires before it saves. Add the password if your Yacy instance requires authentication. Open WebUI only sends the credentials when Yacy asks for them, so an instance without authentication works with any username and an empty password
6. Press save

![Open WebUI Web Search settings showing Yacy config](/images/tutorial_yacy.png)
