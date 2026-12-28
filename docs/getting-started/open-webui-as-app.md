---
sidebar_position: 3
title: "Open WebUI as an App"
---

# Open WebUI as an App

Every Open WebUI instance is a **Progressive Web App (PWA)**. You can install it as a standalone app on your phone, tablet or desktop, directly from the browser. No separate download required.

## What You Get

- **App icon** on your home screen, taskbar or dock
- **Full-screen experience** with no browser toolbar or address bar
- **Standalone window** on desktop, full-screen on mobile
- **Separate from the browser** with its own window and task entry
- **Browser notifications** for finished responses, channel messages and calendar reminders, once you turn on **Browser Notifications** in Settings > Notifications. They fire only while the app is open. Chrome on Android does not allow them, so there you see only the in-app notification. If your admin enables user webhooks, you can also send these alerts to a webhook. See [Notifications](/features/chat/#notifications).

---

## Install on Your Device

### Chrome / Edge (Desktop)

1. Open your Open WebUI instance in Chrome or Edge.
2. Click the **install icon** (⊕) in the address bar, or go to **Menu → Install Open WebUI**.
3. Click **Install**.

Open WebUI now appears in your app launcher and runs in its own window.

### Chrome (Android)

1. Open your Open WebUI instance in Chrome.
2. Tap **Menu (⋮) → Add to Home Screen** or **Install app**.
3. Tap **Install**.

### Safari (iPhone / iPad)

1. Open your Open WebUI instance in Safari.
2. Tap the **Share button** (↑).
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**.

:::info
Safari is the only browser that supports PWA installation on iOS. Chrome and Firefox on iOS cannot install PWAs.
:::

### Firefox (Android)

1. Open your Open WebUI instance in Firefox.
2. Tap **Menu (⋮) → Install**.

---

## Customizing the PWA (Admins)

Where the [license](/license/) permits, admins can white-label the PWA by pointing to a custom manifest with the [`EXTERNAL_PWA_MANIFEST_URL`](/reference/env-configuration#external_pwa_manifest_url) environment variable. This lets you set a custom app name, icon and theme color. The server fetches that URL itself on every `/manifest.json` request, so the URL must be reachable from the server. Without it, the manifest uses `WEBUI_NAME` as the app name (with ` (Open WebUI)` appended when it is not the default) and the Open WebUI logo as its icon.
