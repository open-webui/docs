---
sidebar_position: 200
title: "Two-Factor Sign-In (MFA)"
---

# Two-Factor Sign-In (MFA)

**Ask every user for a code from an authenticator app each time they sign in.**

With multi-factor authentication (MFA) turned on, signing in takes two steps. The first is the usual password (or LDAP, SSO or trusted-header sign-in). The second is a six-digit code from an authenticator app on the user's phone or computer. Any app that supports time-based one-time codes works, for example Proton Authenticator, Aegis, Bitwarden, Bitwarden Authenticator, Microsoft Authenticator, 1Password or Google Authenticator. A stolen password alone is then no longer enough to get into an account.

The setting covers every user on the instance. Users who have not set up an authenticator yet are walked through it at their next sign-in.

---

## Requirements

- **Authentication turned on.** [`WEBUI_AUTH`](/reference/env-configuration#webui_auth) must stay at its default `True`.
- **Persistent configuration turned on.** [`ENABLE_PERSISTENT_CONFIG`](/reference/env-configuration#enable_persistent_config) must stay at its default `True`.
- **A stable encryption key.** The secret behind each user's authenticator is stored encrypted in the database. The key is derived from [`WEBUI_SECRET_KEY`](/reference/env-configuration#webui_secret_key), or taken from [`MFA_ENCRYPTION_KEY`](/reference/env-configuration#mfa_encryption_key) when that is set. If the key changes after users have enrolled, their authenticators can no longer be read.

While MFA is on, Open WebUI checks all of this at startup and refuses to start when authentication or persistent configuration is off, when `MFA_ENCRYPTION_KEY` is not a valid key or when a stored authenticator secret cannot be decrypted with the current key. In that last case, the log shows `ValueError: Stored MFA secrets cannot be decrypted. Restore the WEBUI_SECRET_KEY or MFA_ENCRYPTION_KEY they were encrypted with.` Restore the previous key to get the instance running again.

---

## Turning It On

1. Open **Settings > Authentication** (admin section).
2. In the **Multi-factor authentication** section, turn on **Require an authenticator for all users**.
3. Optionally turn on one or both exemptions that appear below it:
   - **Allow OAuth sign-in without an authenticator**: users who sign in through your OAuth, OIDC or SAML 2.0 provider skip the code. Use this when the provider already enforces its own second factor.
   - **Allow trusted-header sign-in without an authenticator**: users who arrive through [trusted-header authentication](/features/authentication-access/auth/sso#trusted-header) skip the code. Use this when your authenticating proxy already enforces a second factor.
4. Click **Save**.

![The Multi-factor authentication section in Settings > Authentication (admin section), with Require an authenticator for all users switched on and the OAuth and trusted-header exemptions below it](/images/features/auth/mfa-admin-setting.webp)

:::warning Saving a change signs everyone out
Any change to these three switches signs every user out of every device, you included, and you land on the sign-in page. Users with an authenticator enter their code. Users without one set it up on the spot.
:::

Only an administrator's sign-in session can change these switches. Requests made with an API key are refused.

The same switches exist as environment variables: [`ENABLE_MFA`](/reference/env-configuration#enable_mfa), [`MFA_ALLOW_OAUTH_BYPASS`](/reference/env-configuration#mfa_allow_oauth_bypass) and [`MFA_ALLOW_TRUSTED_HEADER_BYPASS`](/reference/env-configuration#mfa_allow_trusted_header_bypass). They set the starting value on the first start. After that, the value saved in Settings wins.

---

## Signing In

While MFA is on, an account that is still awaiting administrator approval gets no session: every sign-in to it ends on the sign-in page with the fixed message **Your account is awaiting administrator approval.** The custom pending overlay set with [`PENDING_USER_OVERLAY_TITLE`](/reference/env-configuration#pending_user_overlay_title) and [`PENDING_USER_OVERLAY_CONTENT`](/reference/env-configuration#pending_user_overlay_content) needs a session, so it shows only while MFA is off.

### Setting up an authenticator

The first time a user signs in after MFA is turned on:

1. They sign in with their password as usual.
2. Open WebUI shows **Set up your authenticator** with a QR code. They scan it with their authenticator app, or open **Enter the key manually** and type the key into the app. The entry appears in the app as **Open WebUI** with their email address.
3. They enter the six-digit code the app shows.
4. Open WebUI shows ten **recovery codes**, once. They can download them, must confirm they have saved them and are then signed in.

![The Set up your authenticator screen with a QR code, Enter the key manually and the Authenticator code field](/images/features/auth/mfa-setup-qr.webp)

![The Save your recovery codes screen listing ten recovery codes, with Download recovery codes and the confirmation checkbox](/images/features/auth/mfa-recovery-codes.webp)

Each recovery code works once and stands in for an authenticator code. They are the way back in when the phone is lost, so users should store them somewhere safe and separate from the phone.

### Every later sign-in

After the password, Open WebUI asks for the current six-digit code. **Use a recovery code** switches the field to take one of the saved recovery codes.

Codes change every 30 seconds. Open WebUI also accepts the code just before and just after the current one to absorb small clock differences, and each code is accepted only once. The second step has to be finished within five minutes of entering the password. After that, the user starts again from the password.

---

## Managing Your Authenticator

Users find their authenticator under **Settings > Profile > Multi-factor authentication**. It shows whether an authenticator is set up and how many recovery codes are left. The section only shows when MFA is on and their sign-in method is not exempt. There, **Manage** offers two actions:

- **Replace authenticator**: moves the account to a new app or phone. After the new one is confirmed, a fresh set of ten recovery codes is shown.
- **Generate recovery codes**: issues ten new recovery codes. The old ones stop working.

Both actions need a current authenticator code (or a recovery code) and, when **Require reauthentication** is on, a verified sign-in within the [reauthentication window](/features/authentication-access#reauthentication). If the sign-in is older, Open WebUI asks the user to **Sign in again** first. Both actions sign the account out of every device, including the one making the change.

---

## Recovering a Lost Authenticator

When a user has lost both their authenticator and their recovery codes, someone with shell access to the server resets their MFA. Verify the person's identity first, then run:

```bash
open-webui mfa reset user@example.com --reason "Lost phone, identity confirmed by video call"
```

In the Docker image, run the same command through Python inside the container:

```bash
docker exec -it open-webui python -c "from open_webui import app; app()" mfa reset user@example.com --reason "Lost phone, identity confirmed by video call"
```

The command:

1. Removes the user's authenticator and recovery codes and signs them out of every device.
2. Prints a **recovery token** that works once and expires after 30 minutes.

Send the token to the user over a channel you trust. At their next sign-in they enter their password, then the token in the **Operator recovery token** field, then set up a new authenticator and receive new recovery codes exactly as on first setup. If the token expires unused, run the command again for a new one.

A reason is required. The command must run against the same database as the server and needs the same `WEBUI_SECRET_KEY`. It reads the key from the environment or from the `.webui_secret_key` file in the current directory.

---

## Attempt Limits

While MFA is on, Open WebUI limits how fast sign-ins can be tried:

| Limit | Applies to |
|---|---|
| 10 per account per 15 minutes | Password and LDAP sign-ins. Successful ones count too. For password sign-ins, each valid device cookie for the account has a separate limit of the same size (see [Sign-in lockout](/security/accepted-risks/signin-lockout)). |
| 10 per account per 15 minutes | Authenticator and recovery codes entered for the account. |
| 5 per sign-in | Codes entered in one sign-in. After that, the user starts again from the password. |
| 100 per IP address per 15 minutes | `POST` requests under `/api/v1/auths`, including sign-ins, sign-ups, MFA steps, password changes, session refreshes and activity updates. `DELETE` requests are excluded. |

The per-address limit is shared across workers and replicas through Redis when it is configured, and counted per process otherwise. It relies on the real client address, so set [`FORWARDED_ALLOW_IPS`](/reference/env-configuration#forwarded_allow_ips) to your reverse proxy's address.

---

## API Access and Automation

- **API keys are unaffected.** They keep working without a code, so scripts and integrations should use an [API key](/features/authentication-access/api-keys).
- **Signing in through the API** returns an MFA step in place of a session token whenever the sign-in needs a code. The same applies to the [OAuth token exchange](/reference/env-configuration#enable_oauth_token_exchange) endpoint unless OAuth sign-ins are exempted.
- **Adding a user as an administrator** through the API returns the new account without a session token while MFA is on.

---

## Events and Logs

Open WebUI emits the events below. An [Event function](/reference/plugins/functions#event) runs your own Python when one of them fires, for example to alert your security team when wrong codes keep coming in for an account, to notify admins when someone changes the MFA switches or to record enrollments and recovery code use in an external system:

| Event | When |
|---|---|
| `auth.mfa.enrolled` | A user set up their authenticator. |
| `auth.mfa.replaced` | A user replaced their authenticator. |
| `auth.mfa.failed` | A wrong or already used code was entered. |
| `auth.mfa.recovery_used` | A recovery code was used. |
| `auth.mfa.recovery_codes_regenerated` | A user generated new recovery codes. |
| `auth.mfa.policy_changed` | An administrator changed the MFA switches. |
| `auth.mfa.throttled` | A sign-in was refused for hitting the per-account limit. |
| `auth.mfa.reset_requested` | An operator started an MFA reset from the command line. |
| `auth.mfa.reset_completed` | An operator's reset finished and issued a recovery token. |

Event functions receive only the first six. Every event, including the last three, is written to the server log as an `MFA security event` line and to the [audit log](/getting-started/advanced-topics/hardening#audit-logging) when audit logging is enabled.
