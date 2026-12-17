---
sidebar_position: 3
title: "Roles"
---


Open WebUI defines three primary **System Roles** that determine the fundamental access level of a user account. These roles are distinct from [Groups](./groups.md) and [Permissions](./permissions.md).

| Role | Keyword | Description |
| :--- | :--- | :--- |
| **Admin** | `admin` | **Superuser**. Full control over the system. |
| **User** | `user` | **Standard User**. Subject to RBAC permissions. |
| **Pending** | `pending` | **Restricted**. No access until approved. |

## Role Details

### Administrator (`admin`)
The Admin role is designed for system maintainers.
*   **Full Access**: default access to all resources and settings.
*   **Management**: Can manage users, groups, and global configurations.
*   **Bypass**: Bypasses most permission checks by default.

:::warning Admin Limitations & Best Practices
While Administrators generally have unrestricted access, certain system configurations can limit their capabilities for security and privacy:
*   **Privacy Controls**: [`ENABLE_ADMIN_CHAT_ACCESS=False`](/reference/env-configuration#enable_admin_chat_access) stops admins from opening other users' chats, in the interface and in the chat API. When it is off, the **Chats** tab is hidden and chat items are omitted from the **Activity** tab in **Edit User**. When it is on, admins can view the chats and chat activity of other admins as well. Admins with database access can still read stored chats, see [Chat Data Privacy](/security/chat-data-privacy-and-encryption#admin-users).
*   **Feature-Specific Exceptions May Apply**: Some features can enforce additional checks beyond the standard admin bypass behavior. For API keys specifically, admins can generate keys whenever `ENABLE_API_KEYS` is enabled.
*   **Access Control Exceptions**: If `BYPASS_ADMIN_ACCESS_CONTROL` is disabled, Admins are checked against access grants like everyone else. A private workspace item (model, knowledge base, prompt, tool, skill, note) is visible only to its owner and to the people it is shared with. Admin-configured connections with no grants stay admin-only. See [What Private Means for Each Resource Type](/features/authentication-access/rbac/groups#what-private-means-for-each-resource-type).

For a robust security posture, we recommend including Admins in your permission schema (via Groups). That keeps access consistent if bypass limitations are ever enabled.
:::

### Standard User (`user`)
This is the default functional role for team members.
*   **Subject to Permissions**: Does not have implicit access. All capabilities must be granted via **Global Default Permissions** or **Group Memberships**.
*   **Additive Rights**: As explained in the [Permissions](./permissions.md) section, their effective rights are the sum of all their grants.

### Pending User (`pending`)
The default state for new sign-ups when configured.
*   **Zero Access**: Cannot perform any actions or see any content.
*   **Approval Required**: Must be promoted to `user` or `admin` by an existing Administrator.

:::note
Admins bypass granular permissions, such as disabling "Web Search".
:::

## Role Assignment

### Initial Setup
*   **First User:** The very first account created on a fresh installation is automatically assigned the **Admin** role. The first sign-up ignores `ENABLE_SIGNUP`. While the login form is disabled, it is refused unless `ENABLE_INITIAL_ADMIN_SIGNUP=true`. Once that account exists, sign-up turns off.
*   **Headless Admin Creation:** For automated/containerized deployments, you can create the admin account automatically using environment variables (see below).
*   **Subsequent Users:** New sign-ups are assigned the **Default User Role**.

### Configuration
You can control the default role for new users via the `DEFAULT_USER_ROLE` environment variable:

```bash
DEFAULT_USER_ROLE=pending
# Options: 'pending' (default), 'user', 'admin'
```
*   **pending (Recommended for public/shared instances):** New users can sign in and see only the pending screen. Endpoints that need a verified account and the WebSocket handshake refuse them until an admin changes their role.
*   **user:** New users get immediate access with default permissions.
*   **admin:** (Use with caution) New users become full administrators.

## Changing Roles
Administrators can change a user's role at any time via **Settings > Users**. The primary administrator cannot be edited, archived or demoted by another admin and cannot demote itself. No admin can change their own role in the interface or archive or delete their own account. To find someone in **Settings > Users**, the filter button next to the search box narrows the list by **Show**, **Role** or, once groups exist, **Group**, and sorts it by **Name**, **Email**, **Role** or **Last Active**.
*   Promoting a user to `admin` grants them full control.
*   Demoting an admin to `user` subjects them to the permission system again.

### When a Role Change Takes Effect

A role change ends that account's live WebSocket connections straight away, whichever route the change arrived by:

*   **Settings > Users**, or the user update API behind it.
*   A SCIM directory sync that changes a `pending` account to `user` (see [SCIM 2.0](/features/authentication-access/auth/scim)).
*   An OAuth or OIDC sign-in with [OAuth Role Management](/features/authentication-access/auth/sso#oauth-role-management) enabled.
*   A sign-in carrying the [trusted role header](/features/authentication-access/auth/sso#role-management).

Deleting or [archiving](#archiving-a-user) an account ends its live connections in the same way.

In a multi-replica deployment with [`WEBSOCKET_MANAGER=redis`](/reference/env-configuration#websocket_manager), connections are found through the shared session pool and dropped on whichever replica is holding them, not only on the replica that handled the change.

The browser reconnects on its own and re-authenticates, so the features that run over that connection (channels, collaborative note editing) act on the new role instead of the one cached when the connection opened. REST API calls read the account from the database on every request, so a demoted admin loses the admin-only endpoints on their very next call regardless.

:::note A role change keeps the person signed in
They stay signed in and keep browsing under the new role. Demotion to `pending` does lock them out, because `pending` accounts are refused by endpoints that need a verified account and on the WebSocket handshake. To end their sessions as well, use [Sign out all devices](#signing-a-user-out-of-every-device).
:::

## Signing a User Out of Every Device

Open the user in **Settings > Users** and click **Sign out all devices** at the bottom of the edit dialog, then confirm. Every session of that user ends. Browser tabs and apps signed in with the account are refused on their next request and have to sign in again, and their live connections are closed. Automation and sub-agent runs in progress for that user lose access too. Use it when a device is lost, an account may be compromised or someone leaves.

![The Sign out all devices? confirmation, which says the user will need to sign in again on every device and that API keys remain active](/images/features/auth/sign-out-all-devices.webp)

- **API keys stay active.** [Delete or rotate the user's key](/features/authentication-access/api-keys#managing-a-users-key-admin) to cut off scripts and integrations. To cut off sign-ins, API keys and stored OAuth sessions while keeping the account's data, [archive the user](#archiving-a-user).
- **Works without Redis.** The sign-out is stored in the database, so it applies on every worker and replica.
- **The primary administrator** can only be signed out this way by themselves.

Setting a new password for the user in the same dialog signs them out everywhere as well. The action is recorded as the `auth.sessions_revoked` [event](/reference/plugins/functions#event). See [Token Revocation](/getting-started/advanced-topics/hardening#token-revocation) for every action that signs an account out.

## Archiving a User

Archiving suspends an account and frees its license seat while keeping its data, role, group memberships and existing access grants.

In **Settings > Users**, open a user's row menu and select **Archive User**. Because the list shows **Active** accounts by default, switch the **Show** filter to **Archived** (or **All**) when you need to restore someone, then open their row menu and select **Unarchive User**. You cannot archive your own account or the [primary administrator](#the-primary-administrator). An admin can archive another non-primary admin.

When you archive a user, Open WebUI stops their access immediately.

- **Sessions and tokens:** Signs the user out on every device without needing Redis and deletes all stored OAuth sessions. Existing session tokens and preview tokens stay invalid even after you restore the account.
- **Live connections and runs:** Disconnects active WebSocket connections and stops running chats for that user.
- **Sign-in and API keys:** Blocks password, OAuth, SAML, LDAP, trusted-header and MFA sign-in, and rejects [API key](/features/authentication-access/api-keys) requests. Open WebUI rejects archived accounts before syncing groups, updating roles or linking OAuth identities by email. Existing API keys remain stored and cannot be rotated while archived, though an admin can delete them in **Edit User**.
- **Background work:** Stops the user's automations, sub-agents and timers from running.
- **Collaboration and sharing:** Excludes the user from mentions and blocks new direct messages, new access grants, new group (through admin edits and sign-in sync, while SCIM group provisioning does not filter archived accounts), channel or team memberships, new task assignments and new calendar event invitations. Direct messages where every other participant is archived become read-only.

## Editing a User

In **Settings > Users**, open a user's row menu and select **Edit User** to manage the account across up to four tabs.

- **General:** View the user's groups and linked OAuth IDs, rotate or delete their API key and click **Sign out all devices**.
- **Activity:** Review the user's activity feed. Chat items follow the [`ENABLE_ADMIN_CHAT_ACCESS`](#administrator-admin) setting above.
- **Chats:** Search, filter by active or archived chats, sort and open or delete the user's chats. Shown when [`ENABLE_ADMIN_CHAT_ACCESS`](/reference/env-configuration#enable_admin_chat_access) is on.
- **Preview:** Inspect every model, knowledge base and tool a non-admin user can read (hidden for admins). See [Previewing Access (Audit)](/features/authentication-access/rbac/groups#previewing-access-audit).

## The Primary Administrator

The first account created on an instance (see [Initial Setup](#initial-setup)) is the **primary administrator**. It is identified as the earliest-created account, by its creation timestamp.

The primary administrator has one small piece of extra protection. The interface hides the delete control for every admin account, and the backend refuses to delete or archive the primary one through the user API. It also refuses any change to that account (role, name, email or password) by another admin, and refuses the account demoting itself. This exists purely to prevent the original bootstrap account from being removed by accident, which could otherwise leave an instance without its founding administrator or trigger an unwanted role reassignment. To change the primary administrator's email, sign in as that account and use **Edit User** on it in **Settings > Users**, which updates the address in both the `user` and `auth` tables. Changing it in only one table breaks sign-in, because password sign-in looks the address up in `user` while LDAP and trusted-header sign-in look it up in `auth`.

This is a convenience safeguard. All administrators share full control of the system, so any administrator can still change or remove any account, including the primary one, at the data layer.

### Swapping the Primary Administrator

Sometimes the primary administrator legitimately needs to change, for example when the person who first set up the deployment leaves the organization. Because the role is decided purely by creation timestamp, the primary administrator is whichever account is oldest, whatever its current role, so reorganizing or removing accounts at the database level changes which one is treated as primary.

This is a data-layer operation on purpose, so that changing the founding account stays an intentional, considered action. Back up your database before making the change, and perform it while the instance is idle. We do not list exact queries here because the database schema evolves between releases. Work against your current schema, and reach out on our community channels if you need guidance for your version.

## Headless Admin Account Creation

For **automated deployments** (Docker, Kubernetes, cloud platforms) where manual interaction is impractical, Open WebUI supports creating an admin account automatically on first startup using environment variables.

### How It Works

When the following environment variables are configured:
- `WEBUI_ADMIN_EMAIL`: The admin account email address
- `WEBUI_ADMIN_PASSWORD`: The admin account password
- `WEBUI_ADMIN_NAME`: (Optional) The admin display name (defaults to "Admin")

Open WebUI will automatically:
1. Check if any users exist in the database on startup
2. If the database is empty (fresh installation), create an admin account using the provided credentials
3. Securely hash and store the password
4. Automatically disable sign-up (`ENABLE_SIGNUP=False`) to prevent unauthorized account creation

### Use Cases

This feature is particularly useful for:
- **CI/CD Pipelines**: Automatically provision Open WebUI instances with admin credentials from secrets management
- **Docker/Kubernetes Deployments**: Eliminate the time gap between container startup and manual admin creation
- **Automated Testing**: Create reproducible test environments with pre-configured admin accounts
- **Headless Servers**: Deploy instances where accessing the UI to manually create an account is impractical

### Example Configuration

#### Docker Compose
```yaml
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    environment:
      - WEBUI_ADMIN_EMAIL=admin@example.com
      - WEBUI_ADMIN_PASSWORD=${ADMIN_PASSWORD}  # Use secrets management
      - WEBUI_ADMIN_NAME=System Administrator
    # ... other configuration
```

#### Kubernetes Secret
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: openwebui-admin
type: Opaque
stringData:
  admin-email: admin@example.com
  admin-password: your-secure-password
  admin-name: System Administrator
---
apiVersion: v1
kind: Pod
metadata:
  name: open-webui
spec:
  containers:
  - name: open-webui
    image: ghcr.io/open-webui/open-webui:main
    env:
    - name: WEBUI_ADMIN_EMAIL
      valueFrom:
        secretKeyRef:
          name: openwebui-admin
          key: admin-email
    - name: WEBUI_ADMIN_PASSWORD
      valueFrom:
        secretKeyRef:
          name: openwebui-admin
          key: admin-password
    - name: WEBUI_ADMIN_NAME
      valueFrom:
        secretKeyRef:
          name: openwebui-admin
          key: admin-name
```

### Important Notes

:::warning Security Considerations
- **Use Secrets Management**: Never hardcode `WEBUI_ADMIN_PASSWORD` in Docker Compose files or Dockerfiles. Use Docker secrets, Kubernetes secrets, or environment variable injection.
- **Strong Passwords**: Use a strong, unique password for production deployments.
- **Change After Setup**: Consider changing the admin password through the UI after initial deployment for enhanced security.
- **Automatic Signup Disable**: After admin creation, sign-up is automatically disabled. You can re-enable it later via **New Sign Ups** in **Settings > Authentication** (admin section) if needed.
:::

:::info Behavior Details
- **Only on Fresh Install**: The admin account is created **only** if no users exist in the database. If users already exist, these environment variables are ignored.
- **Password Hashing**: The password is securely hashed using the same mechanism as manual account creation, ensuring security.
- **One-Time Operation**: This is a one-time operation on first startup. Subsequent restarts with the same environment variables will not modify the existing admin account.
:::

For complete documentation on these environment variables, see the [Environment Configuration Guide](/reference/env-configuration#webui_admin_email).
