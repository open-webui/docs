---
sidebar_position: 3
title: "Archived Chats"
---

Open WebUI allows you to archive conversations to declutter your sidebar while preserving them for future reference. The **Archived Chats** dashboard lets you manage all your archived conversations in one place.

## Accessing Archived Chats

1. Click on your **profile name** or avatar in the bottom-left corner of the sidebar.
2. Select **Settings** from the menu.
3. Open the **Archived Chats** tab, under **Data**.

You can also list archived chats in the sidebar. Open the **More** menu in the **Chats** section header and set **Status** to **Archived** or **All**. **Unarchive** in an archived chat's three-dot menu restores it.

## Dashboard Features

The **Archived Chats** view provides tools to manage your archived conversations:

- **Search**: Quickly find archived chats by title using the search bar.
- **Restore**: Bring an archived chat back to your main sidebar, outside any folder. Archiving a single chat also removes it from its folder and stops any response still generating.
- **Delete**: Permanently remove an archived chat from your account.

## Bulk Operations

Open **Settings > Data Controls** (under **Data**) for bulk operations:

- **Archive All Chats**: Move all your current conversations to the archive at once. This is useful for periodic cleanup.
- **Delete All Chats**: Permanently remove all chats you own, including archived chats and chats in folders, along with every share link you created. The scope is your own account, even when signed in as an admin. Uploaded files and generated images remain and can be removed in **Manage Files**.
  - :::warning
    This action is permanent. To keep some chats, delete the others individually.
    :::

:::info Deleting needs the Chat Delete permission

**Delete** on an archived chat and **Delete All Chats** appear only for people who hold **Allow Chat Delete**. Admins always have it, and it is on by default. See [Permissions](/features/authentication-access/rbac/permissions#3-chat-permissions).

:::

:::info Archive hidden by the admin

An admin can hide **Archive** under [Visible controls](/features/administration/interface-defaults#hiding-controls), which also hides unarchiving. Archived chats can still be opened and deleted here.

:::

## FAQ

**Q: Can I search within archived chats?**  
**A:** Yes. The archive dashboard itself searches by chat title. The search window (`Cmd+K` / `Ctrl+K`) and the **Reference Chats** picker in the chat input's **+** menu read the messages of archived chats too when you add the `archived:true` filter, for example `archived:true quarterly report`. Archived chats stay searchable without restoring them. See [History & Search](/features/chat-conversations/chat-features/history-search#filter-prefixes).

**Q: Is there a limit to how many chats I can archive?**  
**A:** There is no hard limit. The scalability depends on your database configuration.

**Q: Do archived chats still use storage?**  
**A:** Yes. Archived chats remain in your database. To free up space, you must permanently delete them.
