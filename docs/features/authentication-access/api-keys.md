---
sidebar_position: 500
title: "API Keys"
---

# API Keys

**Programmatic access to Open WebUI, for scripts, bots and integrations.**

An API key is a personal access token that lets external code call the same endpoints the web UI uses. Anything you can do in a browser, such as chat completions, model listing, file uploads and RAG queries, your scripts can do with a single `Authorization: Bearer` header, except the few account-security endpoints covered under [Endpoints that need a signed-in session](#endpoints-that-need-a-signed-in-session). The key acts as the user who created it, so there is no separate permission model to learn.

Each account has exactly **one** API key. Creating a key when you already have one replaces it, and the previous key stops working immediately.

---

## Why API Keys?

### Automation without a browser

Scripts, CI/CD pipelines, monitoring bots and third-party tools all need programmatic access. An API key gives them a stable credential that does not expire with a browser session.

### Same permissions, different interface

An API key acts as you. It inherits your role and group permissions, and those permissions are checked again on every request, so a change takes effect at once.

### Revocable and auditable

A key can be replaced or removed outright. Creating a new key overwrites the old one, and deleting a key leaves the account with none, so a leaked credential can be retired in one step either way and the change takes effect instantly. Admins can also kill every key at once by turning the global **API Keys** toggle off, or kill a non-admin user's key by removing their feature permission (an admin's key ignores that permission) or [deleting it for them](#managing-a-users-key-admin). Key creation and deletion are recorded as authentication events. Open WebUI stores a non-reversible SHA-256 hash and a masked hint (`sk-…xxxx`) for each key. Keys stay valid through a password change or a sign-out. [Archiving a user](/features/authentication-access/rbac/roles#archiving-a-user) blocks their API key from authenticating while the user is archived, though the key stays stored until deleted. With [audit logging](/getting-started/advanced-topics/hardening#audit-logging) on, requests made with a key appear in the audit log under the key's owner, whether the key arrives as a Bearer token or in the `x-api-key` header (renamed with [`CUSTOM_API_KEY_HEADER`](/reference/env-configuration#custom_api_key_header)).

---

## Getting Started

### Step 1: Enable API Keys Globally (Admin)

1. Log in as an **administrator**
2. Open **Settings > Authentication** (admin section)
3. Toggle **API Keys** on
4. Click **Save**

:::info
This is the global master switch. When it is off, nobody can create or use a key, not even admins, and keys that already exist stop authenticating. When it is on:
- **Admin** users can create a key immediately
- **Non-admin** users still need the API Keys feature permission (Step 2)
:::

*(Optional)* Enable **API Key Endpoint Restrictions** to limit which routes API keys can call, then list the allowed paths as a comma-separated list (e.g., `/api/v1/models,/api/v1/chat/completions`). The restriction applies to every API key on the instance, not per key.

### Step 2: Grant Permission to Non-admin Users (Admin)

Non-admin users need the **API Keys** feature permission. Grant it using either method:

#### Option A: Default Permissions (all users)

1. **Settings > Groups > Everyone**
2. Under **Features Permissions**, toggle **API Keys** on
3. Click **Save**

:::warning
This grants every user with the "user" role the ability to create an API key. For tighter control, use Option B.
:::

#### Option B: User Groups (specific users)

1. **Settings > Groups**
2. Select or create a group (e.g., "API Users")
3. Under **Permissions > Features Permissions**, toggle **API Keys** on
4. Click **Save**

:::tip
Create a dedicated "API Users" or "Monitoring" group and add only the accounts that need programmatic access. This follows the principle of least privilege.
:::

### Step 3: Generate a Key

1. Click your **profile icon** (bottom-left sidebar)
2. Select **Settings > Profile**
3. Scroll to the **API keys** section and click **Show** next to **Secrets**
4. Click **Create new secret key**
5. Copy the key with the copy button next to the field

Store the key when you create it. When you reopen the settings, Open WebUI shows only the masked hint (`sk-…xxxx`). If you lose the key, create a new one.

Once a key exists, the menu beside it holds **Create new key**, which replaces it, and **Delete**, which removes it after a confirmation. Deleting leaves the account with no key until you create another, and anything still presenting the old one is refused from that moment.

When **Require reauthentication** is on and your last verified sign-in is older than the [reauthentication window](/features/authentication-access#reauthentication), Open WebUI asks you to confirm your identity before creating or replacing a key.

:::warning
Treat your API key like a password. Store it in a secrets manager, never commit it to version control and never share it in public channels. If it is compromised, create a new key immediately, which overwrites the compromised one.
:::

### Managing a User's Key (Admin)

Admins can replace or remove any user's key. Open the user in **Settings > Users** and use **Rotate** or **Delete** next to **API Key** in the edit dialog.

- **Rotate** issues a new key and shows it once, so copy it before closing the dialog. It needs the global **API Keys** toggle on, an unarchived user who is allowed to have a key and recent [reauthentication](/features/authentication-access#reauthentication) when enabled.
- **Delete** removes the key and works even while API keys are turned off or the user is archived.
- Only the [primary administrator](/features/authentication-access/rbac/roles#the-primary-administrator) can change the primary administrator's key.

Scripts can delete a user's key with an administrator's API key through the users API. Rotating a key requires an administrator's signed-in session.

---

## Using Your API Key

Pass the key as a Bearer token in the `Authorization` header:

```bash
curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:8080/api/models
```

```python
import requests

response = requests.get(
    "http://localhost:8080/api/models",
    headers={"Authorization": "Bearer YOUR_API_KEY"}
)
print(response.json())
```

Keys are issued in the form `sk-` followed by 32 hex characters.

For common endpoints (chat completions, Ollama proxy, RAG and file management), see [API Quickstart](/reference/api).

### Behind a reverse proxy that consumes `Authorization`?

If Open WebUI sits behind a gateway that uses the `Authorization` header for its own auth (basic auth, SSO sidecar, corporate API gateway, mutual-TLS adapter, etc.), clients can deliver the API key via a dedicated header instead. The middleware checks, in order, any two-part `Authorization` header (including non-Bearer schemes), the `token` cookie and a configurable custom header. Strip the proxy's `Authorization` header before forwarding so the custom header is read.

The custom header defaults to `x-api-key`, and admins can rename it via the [`CUSTOM_API_KEY_HEADER`](/reference/env-configuration#custom_api_key_header) environment variable to avoid collisions with anything else in the request chain.

```bash
curl -H "X-OpenWebUI-Key: YOUR_API_KEY" \
  http://openwebui.internal/api/models
```

```
# Open WebUI container env
CUSTOM_API_KEY_HEADER=X-OpenWebUI-Key
```

---

## Best Practices

### Dedicated service accounts

Because an account only ever holds one key, give every integration its own **non-admin user** (e.g., `monitoring-bot`, `ci-pipeline`) and create the key from that account. One key per account is what lets you rotate or revoke a single integration without breaking the others, and a leaked key exposes only that user's permissions.

### Endpoint restrictions

Enable **API Key Endpoint Restrictions** and list only the routes your integrations actually need. A request is allowed when its path exactly matches an entry or sits under one as a path segment, so `/api/v1/models` also covers `/api/v1/models/anything`. A monitoring bot only needs `/api/models` and `/api/chat/completions`, so do not open up `/api/v1/files/` or admin endpoints. The allowlist is instance-wide, so it has to be the union of what every integration needs. It also limits what a machine with [Open Terminal](/features/open-terminal#open-webui-from-the-machine) reaches when a shell or coding agent on it calls Open WebUI as its user.

### Key rotation

Rotate long-lived integrations on a schedule by choosing **Create new key** from the integration's account, which replaces the old key in place. Roll one account at a time and update the consumer straight away, because the previous key is rejected the moment the new one is issued.

Retire an integration for good with **Delete**, which ends the account's access. A rotation only gives the account a fresh credential.

---

## Troubleshooting

**The API keys section in Settings > Profile looks empty?**

- **Click Show:** the section is collapsed behind the **Show** button next to **Secrets**. The key field and the **Create new secret key** button only render once it is expanded.

**No API keys section at all in Settings > Profile?**

- **Check the global toggle:** verify that an admin has enabled API keys in **Settings > Authentication** (admin section). See [`ENABLE_API_KEYS`](/reference/env-configuration#enable_api_keys).
- **Check your permissions (non-admin users):** verify that your account or group has the **API Keys** feature permission under **Features Permissions**. See [`USER_PERMISSIONS_FEATURES_API_KEYS`](/reference/env-configuration#user_permissions_features_api_keys).

**Getting `401 Unauthorized` responses?**

- Verify the key is formatted correctly: `Authorization: Bearer sk-...`
- Check that the key has not been replaced by a newer one on the same account
- Confirm the account still exists and is neither pending nor archived

**Getting `403 Forbidden` responses?**

- The global **API Keys** toggle may have been turned off, which invalidates existing keys
- The key's owner may have lost the **API Keys** feature permission
- If endpoint restrictions are enabled, confirm the route you are calling is in the allowlist
- If the response body reads `A human session is required.`, the route does not accept API keys at all. See [Endpoints that need a signed-in session](#endpoints-that-need-a-signed-in-session)

---

## Limitations

### One key per account

Use a separate account per integration, since an account holds a single unnamed key.

### No per-key permissions

A key has the full permissions of the user who created it. Endpoint restrictions apply to the whole instance.

### Endpoints that need a signed-in session

Some account-security routes accept only a signed-in user session. An API key gets `403` with `A human session is required.` (or `A human administrator session is required to change MFA settings.` when changing MFA settings), whatever the owner's role or permissions. Point an agent at the backend to read the current routes.

### No automatic expiration

A key stays valid until you rotate it or delete it. Rotating is a manual action.
