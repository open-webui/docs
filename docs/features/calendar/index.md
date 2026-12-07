---
sidebar_position: 2
title: "Calendar"
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

# Calendar

<ThemedImage
  alt="Calendar: a month of day tiles with one day lifted out"
  sources={{
    light: useBaseUrl('/images/banners/calendar-light.svg'),
    dark: useBaseUrl('/images/banners/calendar-dark.svg'),
  }}
  style={{ width: '100%', margin: '0.25rem 0 1.75rem' }}
/>

**Schedule, track, and manage events, with AI that can plan for you.**

Calendar is a built-in scheduling feature that gives every user a personal calendar. Create events, set recurring schedules, share calendars with teammates, bring in calendars from other apps, and let AI models autonomously create and manage events through natural conversation.

Active [Automations](/features/chat-conversations/chat-features/automations) are automatically surfaced on a dedicated **Scheduled Tasks** calendar, so you get a unified view of both manual events and automated workflows in one place.

:::note
Calendar is enabled by default but can be disabled by an administrator via the [`ENABLE_CALENDAR`](/reference/env-configuration#enable_calendar) environment variable or the toggle in Settings.
:::

---

## Why Calendar?

Calendar gives models a way to interact with time. Once it is enabled, you can ask a model to remind you about something, schedule a recurring task, or check what is coming up this week, and it just works.

### AI-powered scheduling

With [native function calling](/features/extensibility/plugin/tools#tool-calling-modes-default-vs-native) enabled, models can search, create, update, and delete calendar events through natural language. Say *"Remind me to follow up with the design team at 3pm on Friday"* and the model creates an event with an alert. When the time arrives, you get a toast notification, a browser notification, and (optionally) a webhook, with no manual event creation on your part.

### Automation integration

Active [Automations](/features/chat-conversations/chat-features/automations) appear as virtual events on a dedicated **Scheduled Tasks** calendar. Upcoming runs show when the next execution is scheduled, and past runs link directly to the chat they produced, giving you a unified timeline of both your events and your automated workflows.

### Shared calendars

Calendars can be shared with specific users or groups, as described in [Sharing Calendars](#sharing-calendars). Team members see the events of a calendar shared with them alongside their own, and the **Calendars** menu shows the owner's name next to it. Attendees and their RSVP status (pending, accepted, declined, tentative) are set through the API.

### Your other calendars

Subscribe to an iCal link, connect a CalDAV account such as iCloud, Fastmail or Nextcloud, import an `.ics` file, or publish a calendar as an iCal link for other apps. See [Connect Other Calendars](#connect-other-calendars).

### Multi-calendar organization

Organize events across multiple calendars (e.g., "Personal", "Team Meetings", "On-Call") with color coding. Each user gets a **Personal** calendar created automatically on first access. Users with Automations access also see a **Scheduled Tasks** calendar.

---

## Access Control

Calendar is permission-gated for non-admin users.

- **Admins**: always have access to Calendar
- **Users**: require the **Features > Calendar** permission

Without access, opening `/calendar` goes to the home page.

See [RBAC Permissions](/features/authentication-access/rbac/permissions#4-features-permissions) for the permission category.

To grant user access:

1. Open **Settings > Groups**
2. Edit **Default permissions** or a specific group
3. Enable **Features > Calendar**

You can also set this default via [`USER_PERMISSIONS_FEATURES_CALENDAR`](/reference/env-configuration#user_permissions_features_calendar).

---

## Getting Started

### Access the Calendar

Open **User Menu > Calendar** from the sidebar. On first visit, your **Personal** calendar is created automatically. A **Scheduled Tasks** calendar also shows when you have Automations access:

:::tip Quick Access
Hold **Shift** in the User Menu to reveal pin/unpin buttons. Pinning Calendar adds a shortcut icon to the sidebar rail for one-click access.
:::

- **Personal**: your default calendar for manual events (blue, auto-created on first visit)
- **Scheduled Tasks**: virtual read-only overlay of automation schedules and runs (purple, only visible when the user has [Automations](/features/chat-conversations/chat-features/automations) access)

### Create a Calendar

Open the **Calendars** menu (the filter icon in the top bar) and click **New calendar** to open the **New Calendar** modal. Enter a name and pick a color from the preset palette (blue, red, green, amber, violet, pink, cyan, orange) and click **Create**. The new calendar appears in the **Calendars** menu immediately and shows up in the calendar picker when creating or editing events. Each calendar belongs to its creator and can be shared, as described in [Sharing Calendars](#sharing-calendars).

To rename or recolor your Personal calendar or one you created, open the **Calendars** menu, pick it under **Edit**, change the name or color and click **Save**. The same dialog has a **Delete** button for a calendar you created, which deletes the calendar and all its events after you confirm. Your Personal calendar cannot be deleted.

### Create an Event

1. Click the **+** (**Create**) button in the top bar or click an hour in week or day view
2. Fill in the event details:
   - **Title** (required)
   - **Calendar**: which calendar to add the event to
   - **When**: date and time, or toggle **All day**
   - **Location** (optional)
   - **Repeat**: how often the event comes back, see [Recurring Events](#recurring-events)
   - **Description** (optional)
3. Click **Create**

The **+** button opens the form on today's date, starting at the current time and ending an hour later. Both come from your own clock, so opening the form late in the evening or early in the morning still gives you today. Clicking an hour in week or day view opens the form on that hour instead, for example 09:00 to 10:00. Clicking a day in month view, or a day's header in week view, opens that day in day view.

### Edit or Delete an Event

Click any event on the calendar to open the event editor. From there you can update details or delete the event. Automation-generated virtual events cannot be edited directly. Clicking them navigates to the automation or the run's chat.

Clicking one occurrence of a repeating event opens the whole series, dated from its first occurrence. **Save** changes every occurrence, and **Delete** removes the series.

To move a single event, drag it to another day, or in week and day view to another time, in 15-minute steps. Repeating events move through the editor.

---

## Connect Other Calendars

Open the **Calendars** menu to bring in calendars you keep elsewhere. Each option is available only while an administrator has it switched on (see [Configuration](#configuration)).

### Subscribe to an iCal link

Choose **Subscribe to calendar…**, paste the iCal link and click **Subscribe**. The calendar is read-only. Open WebUI fetches the link in the background and uses the refresh interval the feed asks for, or [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) when the feed sets none. Edit the calendar to see where it comes from, when it was last updated or why the last update failed, and to click **Refresh now**. Only the owner sees the link.

### Connect a CalDAV account

Choose **Add CalDAV account…**, enter the server address, your username and your password, then click **Continue** and pick the calendars to add. iCloud and Fastmail need an app password made in your account settings. Changes sync both ways, so events you create or edit here (including through a model) are written to the CalDAV server first. To replace a changed password, edit the calendar and click **Change password**.

Open WebUI stores the password encrypted with a key derived from `WEBUI_SECRET_KEY`. After that key changes, enter the password again for each CalDAV calendar.

### Import an .ics file

Edit a calendar of your own and click **Import .ics** to copy the events of a file into it. Importing the same file again updates those events. Import works on your Personal calendar and on calendars you made with **New calendar**.

### Publish a calendar

Edit a calendar of your own and turn on **Publish calendar** to get a secret iCal link that other calendar apps can subscribe to. Anyone who has the link can read the events without signing in, so share it only with people you trust. Use **Copy** to take the link and **Reset link** to make a new one, which stops the old one working. Turning publishing off ends the link too.

The link also stops working while an administrator has Calendar publishing off, or when the owner no longer has the **Features > Calendar** permission.

---

## Calendar Views

Switch between views using the dropdown in the top bar:

| View | Description |
|------|-------------|
| **Month** | Full month grid with event chips. |
| **Week** | 7-day time grid with hourly slots. Scroll vertically through the day. |
| **Day** | Single-day time grid with hourly slots for detailed scheduling. |

Use the **arrow buttons** to navigate forward/backward, or click **Today** to jump to the current date. Click the date in the top bar to open a mini month, and click a date in it to open that day in day view. The **Calendars** menu shows or hides each calendar. A dot on the button means at least one calendar is hidden. Every calendar shows again when you reload the page.

---

## Recurring Events

Set **Repeat** in the event form to make an event come back: **No Repeat** (the default), **Daily**, **Monday – Friday**, **Weekly**, **Monthly** or **Yearly**. Occurrences are counted from the event's own start, so a weekly event lands on the weekday it starts on and a monthly one on the same day of the month.

Every occurrence sits at the clock time you set, read in your own time zone. A 09:00 standup shows at 09:00 whether the server runs on UTC or anywhere else, and it stays at 09:00 after the clocks go forward or back for daylight saving.

Your time zone comes from your browser and is stored on your account, so there is nothing to configure. When an account carries no usable time zone, its recurring events fall back to the server's time zone.

### Daily is as often as an event can repeat

An event cannot repeat more often than once a day. Saving a rule that comes back every hour, or every fifteen minutes, is refused with **Recurring events cannot repeat more often than daily**. This is checked on the server, so it applies to events created through the API and by a model, as well as ones created in the interface.

Anything faster than daily belongs in [Automations](/features/chat-conversations/chat-features/automations), which are built to run on that kind of schedule.

An existing event with a sub-daily rule cannot be saved again until its repeat rule is changed, so editing anything else about it means fixing the rule at the same time.

---

## Automation Integration

The **Scheduled Tasks** calendar bridges the gap between automations and the calendar view. It is built from your active automations each time you open it, for users with access to the Automations feature.

### Future runs

For each schedule of an active automation, the calendar computes upcoming occurrences and renders them as virtual events in the requested date range, in your own time zone.

### Past runs

Completed automation runs appear as historical events. Each shows the automation name and includes metadata linking to the generated chat (if available). Click a past run event to open the chat it created.

### How it works

- They cannot be edited or deleted from the calendar UI
- Clicking a future run event navigates to the automation editor
- Clicking a past run event navigates to the run's chat

---

## Agentic Event Management

With [**native function calling**](/features/extensibility/plugin/tools#tool-calling-modes-default-vs-native) enabled, models can manage your calendar autonomously:

| Tool | What it does |
|------|-------------|
| `list_calendars` | List the calendars you can see, including shared ones, and whether events can be added to each |
| `search_calendar_events` | Search events by text and/or date range across all accessible calendars |
| `create_calendar_event` | Create a new event, optionally repeating (`rrule`), on the default or specified calendar |
| `update_calendar_event` | Update an event's title, time, repeat rule, description, location, or cancel it. A change to a repeating event applies to the whole series |
| `delete_calendar_event` | Delete an event permanently |

> **You:** Schedule a team standup every weekday at 9am starting next Monday.
>
> **You:** What do I have on my calendar this week?
>
> **You:** Move tomorrow's design review to 3pm and add Building A as the location.

### Requirements

For chat-based calendar tools to be available:

1. **Native Function Calling** must be enabled for the model
2. **Builtin Tools** capability must be enabled for the model
3. **Calendar** category must be enabled in the model's Builtin Tools settings (enabled by default)
4. **`ENABLE_CALENDAR`** must be enabled globally (enabled by default)
5. The user must have the **Features > Calendar** permission (admins always pass)

All datetime values are automatically handled in the user's detected timezone.

See the [Builtin Tools reference](/features/extensibility/plugin/tools#built-in-system-tools-nativeagentic-mode) for full details on all builtin tools.

---

## Sharing Calendars

Calendars support the same access grant system used by knowledge bases, models, and other resources.

### Share a calendar

Edit a calendar you own, click **Access**, then add users or groups and give each **Read** or **Write** access. You can also manage access grants through the API. Subscribed calendars can only be shared as read-only. CalDAV calendars can be shared with read or write access. Only a calendar you own can be your default for new events.

### What shared access provides

| Permission | Effect |
|------------|--------|
| **Read** | See the calendar and its events |
| **Write** | Read + create, update, and delete events on the calendar |

Only the calendar **owner** (or an admin) can manage access grants and delete the calendar itself.

:::info Sharing is permission-gated
Users who are not admins can share only as far as their [sharing permissions](/features/authentication-access/rbac/permissions#2-sharing-permissions) allow. **Calendars Public Sharing** opens a calendar to every signed-in user with Calendar.
:::

---

## Attendees and RSVP

Events support attendees with RSVP tracking:

| Status | Meaning |
|--------|---------|
| `pending` | Invitation sent, no response yet |
| `accepted` | Attendee confirmed attendance |
| `declined` | Attendee declined |
| `tentative` | Attendee is uncertain |

Attendees can update their own RSVP status via the API. Events where a user is an attendee are visible regardless of calendar ownership.

---

## Reminders & Alerts

Each event has a **Reminder** setting that controls when an alert fires before the event starts.

| Option | Behavior |
|--------|----------|
| **None** | No alert |
| **At time of event** | Alert when the event starts |
| **5 / 10 / 15 / 30 minutes before** | Alert that many minutes ahead |
| **1 hour / 2 hours before** | Alert 60 or 120 minutes ahead |
| **1 day / 2 days / 1 week before** | Alert that long ahead |

The default is **10 minutes before**. Events that have no reminder set (for example ones imported from an iCal file) alert [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) before they start (default 10).

### How alerts are delivered

1. **Toast notification**: appears in the Open WebUI UI with the event title and time remaining. Clicking the toast navigates to the Calendar.
2. **Browser notification**: if browser notifications are enabled in user settings, a native OS notification is shown.
3. **Webhook**: if the user has a webhook URL configured in **Settings > Notifications**, a `calendar_alert` payload is sent.

Each event alerts at most once per start time. Moving an event to a new start time arms its alert again.

---

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| [`ENABLE_CALENDAR`](/reference/env-configuration#enable_calendar) | `True` | Enable or disable the Calendar feature globally |
| [`USER_PERMISSIONS_FEATURES_CALENDAR`](/reference/env-configuration#user_permissions_features_calendar) | `True` | Enable or disable Calendar access for non-admin users by default |
| [`USER_PERMISSIONS_CALENDAR_ALLOW_PUBLIC_SHARING`](/reference/env-configuration#user_permissions_calendar_allow_public_sharing) | `False` | Allow non-admin owners to attach wildcard read/write access grants to a calendar |
| [`ENABLE_CALENDAR_SUBSCRIPTIONS`](/reference/env-configuration#enable_calendar_subscriptions) | `True` | Allow subscribing to iCal links |
| [`ENABLE_CALENDAR_PUBLISHING`](/reference/env-configuration#enable_calendar_publishing) | `True` | Allow publishing a calendar as an iCal link |
| [`ENABLE_CALENDAR_CALDAV`](/reference/env-configuration#enable_calendar_caldav) | `True` | Allow connecting CalDAV calendars |
| [`SCHEDULER_POLL_INTERVAL`](/reference/env-configuration#scheduler_poll_interval) | `10` | Seconds between scheduler ticks (shared with automations) |
| [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) | `10` | Lead time in minutes for events with no reminder set, and the refresh interval in minutes for subscribed and CalDAV calendars whose feed sets none |

Admins can also switch these from **Settings > Features**: **Calendar**, and below it **Calendar Subscriptions**, **Calendar Publishing** and **CalDAV Calendars** (shown only while Calendar is on).

Links to private network addresses, such as a Nextcloud on your LAN, work only when [`ENABLE_LOCAL_WEB_FETCH`](/reference/env-configuration#enable_local_web_fetch) is on. Each download is capped by **Max Upload Size** in the admin Documents settings.

---

## Limitations

### Scheduled Tasks calendar is virtual and read-only

The Scheduled Tasks calendar is generated at runtime and is not stored in the database. Its events cannot be edited or deleted from the calendar UI. Manage the underlying automations from the [Automations](/features/chat-conversations/chat-features/automations) page instead.

