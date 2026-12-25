---
sidebar_position: 1
title: "Teams"
---

# Teams

**A shared workspace for a group of people.**

A team is a named group of people with a home page of its own. Share a folder, a model, a knowledge base, a prompt, a skill or a tool with the team once, and every member finds it on the team's page instead of asking you for access one person at a time. Use a team for a department, a project or a client, and nest smaller teams inside it as the group grows.

[Groups](/features/authentication-access/rbac/groups) are the admin's tool for permissions and access control. Teams are made by the users themselves and are about working together.

## Turn Teams on

Teams are off by default. An admin switches them on under **Settings > Features > Teams** ([`ENABLE_TEAMS`](/reference/env-configuration#enable_teams)). A **Teams** section then appears in every user's sidebar.

Admins can always create teams. Everyone else needs the **Create Teams** permission, which an admin grants under **Settings > Groups** or by default with [`USER_PERMISSIONS_FEATURES_TEAMS`](/reference/env-configuration#user_permissions_features_teams). See [Permissions](/features/authentication-access/rbac/permissions#4-features-permissions).

## Create a team

1. Click **+** on the **Teams** section of the sidebar and choose **Create Team**.
2. Enter a **Name** and, if you like, an icon, a **Description** and an **Identifier**. The identifier is a short code such as `ENG` of 2 to 10 capital letters, digits or underscores, and no two teams share one.
3. Under **Team Access** pick **Private** (invite-only, the default) or **Public**. Anyone can find and join a public team from the same **+** menu.
4. Save. You become the team's owner.

## Members and owners

The **Members** tab lists the team. Owners and admins add people, change roles between **Member** and **Owner** and remove people. A top-level team always keeps at least one owner.

Owners can open three things up to all members in **Edit Team > Permissions**.

| Setting | What members can do when it is opened |
| :--- | :--- |
| **Settings Management** | Edit the team's name, identifier, icon and description |
| **Pin Management** | Pin and unpin items on the Overview |
| **Member Management** | Add and remove members. Only owners change roles |

Archiving, deleting, moving a team and choosing owners stay with the owners. Admins can do everything an owner can in every team. Any member can leave a team from the team's **More** menu.

## Sub-teams

An owner nests a team inside another by dragging it onto the parent in the sidebar. Dropping it on the **Teams** heading makes it a top-level team again. Moving a team takes ownership of that team and of the new parent.

- Owners of a parent team own all of its sub-teams.
- Joining a sub-team also joins the teams above it.
- Adding someone to a sub-team, or moving a team under a new parent, also adds people to the teams above it. For each private team they would newly join, you must be an owner or an admin, or that team must have **Member Management** open to its members.
- A private team hides everything inside it. People find a sub-team only when it and every team above it is public, or when they are in one of them.
- Deleting a team moves its sub-teams up one level.

## The team page

Click a team in the sidebar to open it. **Overview** shows the team's pins, everything shared with it (folders, models, knowledge, prompts, skills and tools) and its sub-teams. Owners pin the items the team uses most to the top, and anyone with pin access can reorder or remove them. **Members** shows who is in the team.

The **More** menu next to the team name creates a folder that is already shared with the team, edits the team, archives or restores it, leaves it and deletes it.

## Share with a team

Every place that shares an item has the **Access** picker. Search for a team there and give it read or write access, the same as for a person or a group. The item then appears on the team's Overview for every member. For folders, the team shows as the first part of the folder's path.

Sharing with teams is on by default and needs the **Allow Sharing With Teams** permission ([`USER_PERMISSIONS_ACCESS_GRANTS_ALLOW_TEAMS`](/reference/env-configuration#user_permissions_access_grants_allow_teams)), plus the usual sharing permission for the item type. Machines, and connections that admins manage, such as tool servers, cannot be shared with teams.

## Archive and delete

An owner archives a team that is no longer active from its **More** menu. An archived team moves to the **Archived** list at the bottom of the **Teams** section and becomes read-only. Archive its sub-teams first. **Unarchive** brings it back (restore a parent before its sub-teams). Deleting a team removes its access to everything shared with it. The items themselves stay with their owners.

## Manage every team as an admin

When Teams are on, **Settings > Teams** (in the **System** group) lists every team, archived ones included, as a searchable tree. Filter by access, members or parent team, create a team and open any team to edit it. The **Users** list also shows each person's teams.
