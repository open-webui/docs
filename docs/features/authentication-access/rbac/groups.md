---
sidebar_position: 3
title: "Groups"
---


Groups in Open WebUI are a powerful mechanism for organizing users and managing access control at scale. They serve two primary purposes:
1.  **Permission Management:** Assigning granular permissions to multiple users efficiently.
2.  **Resource Access Control:** controlling who can access specific private resources (Models, Knowledge Bases, Tools).

Groups are managed by admins. For a shared workspace of their own, users with the Create Teams permission can make a [team](/features/teams).

:::info Permission Merging Logic
Open WebUI permissions are **additive** (Union-based).
*   If a user is in multiple groups, they receive the **superset** of all permissions.
*   If *Group A* allows "Image Generation" and *Group B* does not, a user in both groups **WILL** have access to Image Generation.
*   Permissions only grant access. A group cannot deny one.
*   Members of a subgroup also receive the permissions of every parent group above it (see [Nested Groups](#nested-groups)).
:::

## Group Management

Groups can be managed in the **Settings > Groups** section.

### Group Configuration
When creating or editing a group, you can configure its visibility in the system:

*   **Who can share to this group**: (Access Control setting) New groups start with the value of [`DEFAULT_GROUP_SHARE_PERMISSION`](/reference/env-configuration#default_group_share_permission), which defaults to **Members**.
    *   **Anyone**: Any user on the platform can see this group in the "Access Control" menus for Sharing and share Chat items, Models, Prompts or Knowledge Bases to it.
    *   **Members**: (Default) Only users who are **already members** of this group, directly or through one of its subgroups, will see it as an option in the "Access Control" menus for Sharing. This is the ideal setting for private team collaboration (e.g., a "Marketing" team), ensuring only teammates can share resources (Models, Prompts, Knowledge) with each other.
    *   **No one**: The group is completely **hidden** from sharing menus for non-administrators. This is perfect for technical groups used exclusively for **RBAC Permission assignment** (e.g., a "High-Tier Users" group) where content sharing is not required.

:::tip Strategy: Permission Groups vs. Sharing Groups
To maintain a clean and manageable system, consider separating your groups into two distinct categories using a naming scheme:

1.  **Permission Groups** (e.g., prefix `[Perms]`, `Role-`, or `P-`)
    *   **Purpose**: Exclusively for granting features (e.g., `[Perms] Image Gen`, `[Perms] Web Search`).
    *   **Config**: Set "Who can share" to **No one**.
    *   **Result**: Users get the features they need, but these technical groups don't clutter the "Share" menu.

2.  **Sharing Groups** (e.g., prefix `Team-`, `Project-`, or normal names)
    *   **Purpose**: Exclusively for organizing people (e.g., `Marketing`, `Engineering`, `Team Alpha`) to share resources.
    *   **Config**: Set "Who can share" to **Members** or **Anyone**.
    *   **Best Practice**: **Disable all permissions** in these groups.
        *   Rely on *Global Default Permissions* (or separate *Permission Groups*) for feature rights.
        *   *Why?* A group's `True` overrides the Global `False`, so if Sharing Groups enabled a feature you later disable globally, you would have to update every one of them. Keeping them clean keeps Global control.
:::

### Creation Methods
*   **Manual Creation:** Administrators can manually create groups and add users via the UI.
*   **OAuth Synchronization:** If `ENABLE_OAUTH_GROUP_MANAGEMENT` is enabled, groups can be synced from your OAuth provider (e.g., Keycloak, Azure AD).
    *   **Auto-Creation:** With `ENABLE_OAUTH_GROUP_CREATION`, groups that don't exist locally will be created automatically.
    *   **Membership Sync:** Users are strictly added/removed from groups to match their OAuth claims.
*   **Synced groups and the hierarchy:** OAuth, LDAP and trusted-header group sync manage a user's direct memberships. Groups created by sync start at the top level. Once you place one under a parent group, it keeps that parent and its synced members inherit from it like any other subgroup.

### Default group for new users

Create the group first, then select it under **Settings > Authentication > User Access > Default Group** (admin section) and save. Open WebUI adds users to this group when their accounts are created. Changing the setting leaves existing memberships as they are. To enroll an existing user, edit the group and add them from its **Users** tab.

If you sync groups through [OAuth](../auth/sso/index.mdx) or [LDAP](../auth/ldap.mdx), synchronization can remove the default group membership at sign-in. Check the corresponding sync settings if a new user is missing from the group.

### Group Structure
A group definition typically includes:
*   **Name**: The display name of the group.
*   **Description**: Purpose of the group.
*   **Parent group**: Optional. Places the group inside another group (see [Nested Groups](#nested-groups)).
*   **Default models**: Optional. The models members start a new chat with (see [Default Models per Group](#default-models-per-group)).
*   **Permissions**: A detailed JSON object overriding default user permissions (see [Permissions](./permissions.md)).
*   **Members**: A list of User IDs belonging to the group.

## Nested Groups

A group can sit inside another group. Members of the inner group (the subgroup) get everything the outer group (the parent) gives its own members: its permissions and its access to models, knowledge bases, tools and every other shared resource. This carries all the way up. Put a `Platform` group inside `Backend`, and `Backend` inside `Engineering`. Someone added to `Platform` gets everything shared with `Platform`, `Backend` and `Engineering`, while someone added only to `Engineering` gets just what is shared with `Engineering`.

Inheritance applies everywhere Open WebUI checks group membership: resource access, feature permissions, channel membership, the **Who can share to this group: Members** setting and the group placeholders such as `{{USER_GROUPS}}`.

### Building the Hierarchy

*   **Parent group**: In the group editor's **General** tab, pick a parent from the **Parent group** dropdown, or **No parent** for a top-level group. You can also choose the parent when creating a group.
*   **Drag and drop**: In **Settings > Groups**, the list shows the hierarchy as a tree. Drag a group onto another to make it a subgroup, or onto **Move to top level** to take it out of its parent. Each group with subgroups has an arrow to expand or collapse them.
*   **Search**: The search box matches the full path (for example `Engineering / Backend`) and keeps the parents of every match visible.
*   **Filter**: The filter button next to the search box narrows the list by **Permissions** (**Custom permissions** or **Uses defaults**), **Members** (**Has members** or **Empty**), **Parent group** (once subgroups exist), **Default models** (**Custom** or **Inherit**) and **Sharing** (**No one**, **Members** or **Anyone**).
*   **Loops are blocked**: The **Parent group** dropdown and the drag targets offer only groups outside the group's own branch, and the server rejects a move under the group itself or one of its subgroups.

![The groups list showing the hierarchy as a tree: Staff with Engineering and Sales inside it, and Platform inside Engineering](/images/features/auth/nested-groups-tree.webp)

### Direct and Inherited Members

The member count in the group list counts **direct members**, the people added to that group itself. The group editor's **Users** tab lists every active user, with the group's direct members ticked and shown first. Tick or clear the box beside a person to add or remove them. [Archived users](./roles.md#archiving-a-user) keep their existing group memberships and appear (marked **Archived**) only when you filter under **Members** to **Members** or **Inherited**. Admin edits and sign-in sync cannot add them to new groups (SCIM group provisioning does not filter archived accounts). The **Filter** button narrows the list by **Role**, orders it under **Sort**, and has two choices under **Members**:

*   **Members**: the people in this group, including those who belong through a subgroup.
*   **Inherited**: the people in its subgroups, who share this group's access. The **Inherited via** column names the subgroup each person comes through, with a link to it, and the table is searchable and paged at 30 people. Manage these people in the subgroup they were added to.

![The Users tab of the Engineering group set to Inherited, listing a member with the Inherited via path Staff / Engineering / Platform](/images/features/auth/group-inherited-members.webp)

To add many people at once, open the **⋯** menu in the **Users** tab and choose **Import CSV**. The file needs a header row and then one `Name,Email` row per person. Open WebUI matches each row to an existing account by email and adds that person to the group. Rows that match no account, or that do not have exactly two columns, are reported by row number and skipped. **Download CSV Template** saves an empty template with the header row.

### Inherited Permissions

When a group has a parent, its **Permissions** tab notes that parent permissions are inherited. A permission that the global defaults or a parent group already grants stays on for members even when you switch it off in the subgroup, and the tab marks it as remaining enabled. To take a permission away, switch it off in the defaults and in every group above.

### Deleting a Group

Deleting a group moves its subgroups up one level, into the deleted group's parent, or to the top level when it had none. The confirmation dialog names where they will go. The group's permissions, its direct memberships and every access grant given to it are deleted with it.

### When Changes Take Effect

Changing a group's members, permissions, parent or default models, or deleting it, takes effect at once for every affected user, including the members of its subgroups. Their open browser tabs reconnect and reload their permissions, default models, model list, tools, tool servers, skills and channels, so nobody needs to reload the page.

## Teams

Teams are sets of people that users create and run themselves, so they can share items with each other. Groups stay admin-managed and are the only place permissions live, so a team grants no features. An admin turns Teams on with **Teams** in **Settings > Features** (admin section) or [`ENABLE_TEAMS`](/reference/env-configuration#enable_teams), and non-admins need **Create Teams** to start one. Joining a team or being added to one needs no permission. The sidebar's **Teams** section has a **+** menu to create a team or join a public one. A new team is private, so people join it only when invited. Owners can open **Settings Management**, **Pin Management** and **Member Management** to every member. A team's **Overview** lists what is shared with it. Admins see every team in the **Teams** tab of the admin settings.

## Default Models per Group

The **Default models** field in the group editor's **General** tab sets the models the group's members start a new chat with. For those members they replace the instance's [Selected Models](/features/models/model-settings#set-a-default-model-for-everyone). Leave the field empty, or click **Inherit**, to keep what applies above: the editor then shows the default models of the nearest parent group that sets some, or the global defaults, and where they come from.

![The General tab of the Platform group, with Engineering as its parent group and its own default model set next to Inherit](/images/features/auth/group-default-models.webp)

When a user's groups set different default models, including groups they inherit from:

*   The group deepest in the hierarchy wins, so a subgroup's choice beats its parent's.
*   Between groups at the same depth, the group created first wins.

A user's own default model, saved with **Set as default** in the model selector, still comes first. Hidden models and models the user cannot access are dropped from the winning group's list, and when none remain the user gets the instance's Selected Models. Group default models also decide the starting model in Notes and the Playground. The full order is listed in [How a selected model resolves for a user](/features/models/model-settings#how-a-selected-model-resolves-for-a-user).

## Assigning Permissions to Groups

When editing a group, you can toggle specific permissions.
*   **Default State**: By default, a group grants *no* extra permissions; members rely on the global defaults.
*   **Granting Access**: Toggling a permission (e.g., "Web Search") to **ON** for a group means all members get that feature, even if it's disabled globally. Members of its subgroups get it too.
*   **Instance-wide features**: Toggles such as Web Search, Channels, Notes, API Keys and Allow Rate Response only show while that feature is on for the whole instance. A hidden toggle keeps its saved value and applies again once the feature is back on (see [Permissions](./permissions.md#permission-categories)).

## Resource Access (RBAC)

You can restrict access to specific objects (like a proprietary Model or sensitive Knowledge Base) using Groups or individual user grants.

1.  **Tag the Resource**: When creating/editing a Model or Knowledge Base, set its visibility to **Private**. On resources you can edit, **Access** in the **⋯** menu of the **Models**, **Knowledge**, **Prompts**, **Skills** and **Tools** lists opens the same settings. Non-admins see the **Access** button and menu entry only with the matching [sharing permission](/features/authentication-access/rbac/permissions#2-sharing-permissions).
2.  **Grant Access**: Select the specific **Groups** or **individual users** that should have "Read" or "Write" access. Add several groups or users at once. A grant to a group also reaches the members of its subgroups.

The **Add Access** picker offers only the people and groups that do not have access yet, so the list gets shorter as you grant access and nobody can be added a second time.

Their row in the **Access List** is where you change what someone already has. Each row carries the level (a **Read**/**Write** selector on resources that accept write grants, a **Read** badge on the ones that do not) and an **✕** that removes the grant.

Deleting a group deletes its access grants. Grants left behind by a deleted group show in the access list under the group's ID, with no member count, so you can remove them with **✕**.

Deleting a user in **Settings > Users** (or through [SCIM](/features/authentication-access/auth/scim)) removes that user from every access list they were on, so the list shows no leftover rows for the deleted account. [Archiving a user](./roles.md#archiving-a-user) keeps their existing access grants while blocking new ones.

:::tip Knowledge Scoping for Models
Beyond visibility, knowledge access is also scoped by model configuration. When a model has **attached knowledge bases**, it can only access those specific KBs (not all user-accessible KBs). See [Knowledge Scoping with Native Function Calling](/features/knowledge/knowledge-bases#which-knowledge-can-the-model-search) for details.
:::

### What Private Means for Each Resource Type

Two kinds of resource share the same access control dropdown, and **Private** with an empty access list means something different for each.

**Workspace items have an owner.** Every model, knowledge base, prompt, tool, skill, note, folder and shared chat has an owner, the account that created it. Private with no grants means only the owner can see and use the item. Other admins see the item when `BYPASS_ADMIN_ACCESS_CONTROL` is on (the default) or when a grant names them or one of their groups. The **No access grants. Private to you.** message in the modal describes this case.

**Admin-configured resources have no owner.** Connectors, MCP servers and machines that an admin adds to the instance are instance configuration, added and edited only by admins. Private with no grants means admin-only: every admin can see and use the resource, and no regular user can, until you grant a group or a user. Admin-only access applies with `BYPASS_ADMIN_ACCESS_CONTROL` on or off, because there is no owner to fall back to.

### Combining Public with the Access List

**Public** is stored as one more grant: read access for every signed-in user. Choosing Public or Private in the dropdown adds or removes only that grant. Rows in the access list stay where they are, so switching a resource back to Private later makes the rows take effect again at once.

The rows behave like this on a Public resource:

*   A **Read** row adds nothing while the resource stays Public, since everyone already has read access. It matters again the moment you switch back to Private.
*   A **Write** row is the useful combination: everyone can view and use the resource, and that user or group can also update or delete it. Choosing Write on a row stores read and write together.
*   **Allow public write access**, on resources that offer it, stores write access for every signed-in user. With it on, the rows add nothing, but they stay for the day you switch it off.

Public means every signed-in user.

### Access Grant System
A grant gives a group or a user one of two levels of access to a resource.

*   **Read**: Users can view and use the resource.
*   **Write**: Owner-equivalent access to that resource. Users can update or delete it, and manage its access list, which includes sharing it onward with other users and groups. Sharing onward is still limited by that user's own [sharing permissions](/features/authentication-access/rbac/permissions#2-sharing-permissions). Channels, calendars and folders are the exception: only their owner or an admin changes who has access. Grant write only to people you would trust with the resource as if it were their own.

### Previewing Access (Audit)

When access grants span many groups and resources, it's easy to lose track of who can see what. Open WebUI ships an admin-only **Preview Access** view that resolves every access grant for a specific user or group and lists the result in one place, no need to crawl through individual resource pages.

**For a user**: In **Settings > Users**, open the row menu on a non-admin user, choose **Edit User** and open the **Preview** tab. The tab shows every model, knowledge base and tool the user can read, aggregated across all of their group memberships (including groups inherited through parent groups) and any direct user grants, **plus the resources they own themselves**, which they can always read without a grant existing for them. Models that have been deactivated are left out, since nobody reaches them.

**For a group**: In **Settings > Groups**, open the group editor and use its **Preview** tab. The output is the same shape (models, knowledge, tools), scoped to the grants given to that group and to its parent groups.

Both views are admin-only and read-only: they reflect what the access-grant table currently says without modifying it. Use them after a permission change to confirm the result matches intent, or as part of a periodic RBAC audit.

