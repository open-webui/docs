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

Calendar is a built-in scheduling feature that gives every user a personal calendar. Create events, set recurring schedules, share calendars with teammates through the API, and let AI models autonomously create and manage events through natural conversation.

Active [Automations](/features/chat-conversations/chat-features/automations) are automatically surfaced on a dedicated **Scheduled Tasks** calendar, so you get a unified view of both manual events and automated workflows in one place.

:::note
Calendar is enabled by default but can be disabled by an administrator via the [`ENABLE_CALENDAR`](/reference/env-configuration#enable_calendar) environment variable or the Admin Panel toggle.
:::

---

## Why Calendar?

Calendar gives models a way to interact with time. Once it is enabled, you can ask a model to remind you about something, schedule a recurring task, or check what is coming up this week, and it just works.

### AI-powered scheduling

With [native function calling](/features/extensibility/plugin/tools#tool-calling-modes-default-vs-native) enabled, models can search, create, update, and delete calendar events through natural language. Say *"Remind me to follow up with the design team at 3pm on Friday"* and the model creates an event with an alert. When the time arrives, you get a toast notification, a browser notification, and (optionally) a webhook, with no manual event creation on your part.

### Automation integration

Active [Automations](/features/chat-conversations/chat-features/automations) appear as virtual events on a dedicated **Scheduled Tasks** calendar. Upcoming runs show when the next execution is scheduled, and past runs link directly to the chat they produced, giving you a unified timeline of both your events and your automated workflows.

### Shared calendars

Calendars can be shared with specific users or groups through the API, as described in [Sharing Calendars](#sharing-calendars). The calendar view has no share control. Team members see the events of a calendar shared with them alongside their own. Attendees and their RSVP status (pending, accepted, declined, tentative) are also set through the API.

### Multi-calendar organization

Organize events across multiple calendars (e.g., "Personal", "Team Meetings", "On-Call") with color coding. Each user gets a **Personal** calendar created automatically on first access. Users with Automations access also see a **Scheduled Tasks** calendar.

---

## Key Features

| | |
| :--- | :--- |
| **Month/Week/Day views** | Full calendar UI with month, week, and day views |
| **Recurring events** | RRULE-based recurrence (daily, weekly, monthly, custom) |
| **Agentic management** | Models can search, create, update, and delete events autonomously |
| **Automation overlay** | Active automations and past runs surface as virtual calendar events |
| **Calendar sharing** | Share calendars with users or groups through the API |
| **Location & description** | Attach locations and rich descriptions to events |
| **Color coding** | Per-calendar and per-event color customization |
| **RSVP / Attendees** | Invite users to events with pending/accepted/declined/tentative status through the API |
| **Reminders** | Per-event alerts via toast, browser notification, and webhook |

---

## Access Control

Calendar is permission-gated for non-admin users.

- **Admins**: always have access to Calendar
- **Users**: require the **Features > Calendar** permission

Without access, opening `/calendar` goes to the home page.

See [RBAC Permissions](/features/authentication-access/rbac/permissions#4-features-permissions) for the permission category.

To grant user access:

1. Open **Admin Panel > Users > Groups**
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

Open the **Calendars** menu (the filter icon in the top bar) and click **New calendar** to open the **New Calendar** modal. Enter a name and pick a color from the preset palette (blue, red, green, amber, violet, pink, cyan, orange) and click **Create**. The new calendar appears in the **Calendars** menu immediately and shows up in the calendar picker when creating or editing events. Each calendar belongs to its creator and can be shared through the API, as described in [Sharing Calendars](#sharing-calendars).

To rename or recolor your Personal calendar or one you created, open the **Calendars** menu, pick it under **Edit**, change the name or color and click **Save**.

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

Click any event on the calendar to open the event editor. From there you can update details or delete the event. Automation-generated virtual events cannot be edited directly; clicking them navigates to the automation or the run's chat.

Clicking one occurrence of a repeating event opens the whole series, dated from its first occurrence. **Save** changes every occurrence, and **Delete** removes the series.

To move a single event, drag it to another day, or in week and day view to another time, in 15-minute steps. Repeating events move through the editor.

---

## Calendar Views

Switch between views using the dropdown in the top bar:

| View | Description |
|------|-------------|
| **Month** | Full month grid with event chips. |
| **Week** | 7-day time grid with hourly slots. Scroll vertically through the day. |
| **Day** | Single-day time grid with hourly slots for detailed scheduling. |

Use the **arrow buttons** to navigate forward/backward, or click **Today** to jump to the current date. Click the date in the top bar to open a mini month and jump to another day. The **Calendars** menu shows or hides each calendar.

---

## Recurring Events

Set **Repeat** in the event form to make an event come back: **No Repeat** (the default), **Daily**, **Monday – Friday**, **Weekly**, **Monthly** or **Yearly**. Occurrences are counted from the event's own start, so a weekly event lands on the weekday it starts on and a monthly one on the same day of the month.

Every occurrence sits at the clock time you set, read in your time zone rather than the server's. A 09:00 standup shows at 09:00 whether the server runs on UTC or anywhere else, and it stays at 09:00 after the clocks go forward or back for daylight saving.

Your time zone comes from your browser and is stored on your account, so there is nothing to configure. When an account carries no usable time zone, its recurring events fall back to the server's time zone.

### Daily is as often as an event can repeat

An event cannot repeat more often than once a day. Saving a rule that comes back every hour, or every fifteen minutes, is refused with **Recurring events cannot repeat more often than daily**. This is checked on the server, so it applies to events created through the API and by a model, as well as ones created in the interface.

Anything faster than daily is a job rather than an appointment, and it belongs in [Automations](/features/chat-conversations/chat-features/automations), which are built to run on that kind of schedule.

Sub-daily events saved before the limit existed keep running as they are. They cannot be saved again until their repeat rule is changed, so editing anything else about such an event means fixing the rule at the same time.

---

## Automation Integration

The **Scheduled Tasks** calendar bridges the gap between automations and the calendar view. It is a **virtual calendar**, not stored in the database, that is synthesized at API response time whenever the user has access to the Automations feature.

### Future runs

For each schedule of an active automation, the calendar computes upcoming occurrences and renders them as virtual events in the requested date range, in your own time zone.

### Past runs

Completed automation runs appear as historical events. Each shows the automation name and includes metadata linking to the generated chat (if available). Click a past run event to open the chat it created.

### How it works

- The virtual calendar uses a constant ID (`__scheduled_tasks__`) and is excluded from the event editor's calendar picker
- Virtual events have IDs prefixed with `auto_` (future) or `run_` (past)
- They cannot be edited or deleted from the calendar UI
- Clicking a future run event navigates to the automation editor
- Clicking a past run event navigates to the run's chat

---

## Agentic Event Management

With [**native function calling**](/features/extensibility/plugin/tools#tool-calling-modes-default-vs-native) enabled, models can manage your calendar autonomously:

| Tool | What it does |
|------|-------------|
| `search_calendar_events` | Search events by text and/or date range across all accessible calendars |
| `create_calendar_event` | Create a new event on the default or specified calendar |
| `update_calendar_event` | Update an event's title, time, description, location, or cancel it |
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

The calendar view has no share control. Sharing is set through the API: send the calendar's full list of access grants to `POST /api/v1/calendars/{calendar_id}/access/update`, each grant naming a user or group with `read` or `write` permission.

### What shared access provides

| Permission | Effect |
|------------|--------|
| **Read** | See the calendar and its events |
| **Write** | Read + create, update, and delete events on the calendar |

Only the calendar **owner** (or an admin) can manage access grants and delete the calendar itself.

:::info Sharing is permission-gated
Users who are not admins can share only as far as their [sharing permissions](/features/authentication-access/rbac/permissions#2-sharing-permissions) allow. **Calendars Public Sharing** opens a calendar to every user with Calendar. Calendars can never be shared with people who are not signed in.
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
| **1 hour before** | Alert 60 minutes ahead |

The default is **10 minutes before**.

### How alerts are delivered

1. **Toast notification**: appears in the Open WebUI UI with the event title and time remaining. Clicking the toast navigates to the Calendar.
2. **Browser notification**: if browser notifications are enabled in user settings, a native OS notification is shown.
3. **Webhook**: if the user has a webhook URL configured in **Settings > Notifications**, a `calendar_alert` payload is sent.

Alerts are de-duplicated server-side via `meta.alerted_at`, so each event fires at most once per start time, even across restarts and multi-instance deployments. Moving an event to a new start time arms its alert again.

The global alert polling window is configurable via [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) (default: 10 minutes).

---

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| [`ENABLE_CALENDAR`](/reference/env-configuration#enable_calendar) | `True` | Enable or disable the Calendar feature globally |
| [`USER_PERMISSIONS_FEATURES_CALENDAR`](/reference/env-configuration#user_permissions_features_calendar) | `True` | Enable or disable Calendar access for non-admin users by default |
| [`USER_PERMISSIONS_CALENDAR_ALLOW_PUBLIC_SHARING`](/reference/env-configuration#user_permissions_calendar_allow_public_sharing) | `False` | Allow non-admin owners to attach wildcard read/write access grants to a calendar |
| [`SCHEDULER_POLL_INTERVAL`](/reference/env-configuration#scheduler_poll_interval) | `10` | Seconds between scheduler ticks (shared with automations) |
| [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) | `10` | Default alert window in minutes for upcoming events |

Calendar can also be toggled from **Settings > Features** (admin section).

---

## Limitations

### No external calendar sync

Calendar is currently a standalone feature within Open WebUI. It does not sync with Google Calendar, Outlook, or other external calendar services via CalDAV/iCal.

### Scheduled Tasks calendar is virtual and read-only

The Scheduled Tasks calendar is generated at runtime and is not stored in the database. Its events cannot be edited or deleted from the calendar UI. Manage the underlying automations from the [Automations](/features/chat-conversations/chat-features/automations) page instead.

### Recurring event expansion

Recurring events are expanded server-side at query time. Very complex RRULE patterns or extremely long date ranges may increase response time.
