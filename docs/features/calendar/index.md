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

Open **User Menu > Calendar**. Your **Personal** calendar is created on your first visit, and you can add events with reminders, make more calendars, share them, bring in calendars from iCloud, Fastmail, Nextcloud or any iCal link, and ask a model to schedule things for you. If you use [Automations](/features/automations/), their runs show on a read-only **Scheduled Tasks** calendar.

Calendar is on by default. Admins always have it, and other users need the **Calendar** permission under **Features**, which is on by default. See [Turn Calendar on or off](#turn-calendar-on-or-off).

Hold **Shift** in the **User Menu** to show the pin buttons. Pinning **Calendar** adds it to the sidebar rail.

## Create an event

1. Click **+** (**Create**) in the top bar, or click an hour in week or day view.
2. Fill in **Title** (required), **Calendar**, **When** (or toggle **All day**), **Location**, **Repeat**, **Reminder** and **Description**.
3. Click **Create**.

**+** opens the form on today's date, from the current time to an hour later, both from your own clock. Clicking an hour opens it on that hour, for example 09:00 to 10:00. Clicking a day in month view, or a day's header in week view, opens that day in day view.

## Change, move or delete an event

Click an event to open it, change the details and click **Save**, or click **Delete**. To move a single event, drag it to another day, or in week and day view to another time, in 15-minute steps.

Clicking one occurrence of a repeating event opens the whole series, dated from its first occurrence. **Save** changes every occurrence and **Delete** removes the series. Repeating events are moved through the editor, not by dragging.

Events on a calendar shared with you for reading, and events from a subscribed calendar, open read-only.

## Repeat an event

Set **Repeat** to **No Repeat** (the default), **Daily**, **Monday – Friday**, **Weekly**, **Monthly** or **Yearly**. Occurrences count from the event's own start, so a weekly event lands on the weekday it starts on and a monthly one on the same day of the month.

Every occurrence keeps the clock time you set, in your own time zone. A 09:00 standup stays at 09:00 whatever time zone the server runs in, and after the clocks change for daylight saving. Your time zone comes from your browser and is stored on your account. When an account has no usable time zone, its repeating events fall back to the server's.

### Why can't an event repeat more often than daily?

The server refuses any rule that repeats more often than once a day with **Recurring events cannot repeat more often than daily**, whether the event comes from the interface, the API or a model. Use [Automations](/features/automations/) for anything faster. An existing event with a sub-daily rule cannot be saved again until its repeat rule is changed.

## Get a reminder before an event

Each event's **Reminder** sets when its alert fires: **None**, **At time of event**, **5**, **10**, **15** or **30 minutes before**, **1 hour** or **2 hours before**, or **1 day**, **2 days** or **1 week before**. New events default to **10 minutes before**.

Events from an imported `.ics` file, a subscribed calendar or a CalDAV account keep the reminder they carry, and have none if they carry none. An event saved without any reminder setting, for example through the API, alerts [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) before it starts (default 10).

The alert goes to the person who created the event, not to everyone who can see the calendar, and fires once per start time. Moving the event arms it again.

### Where reminders show up

- **A toast** in every open Open WebUI tab, with the title and the time left, for 30 seconds. Clicking it opens the Calendar.
- **A browser notification** from your most recently used tab, while **Browser Notifications** is on in **Settings > Notifications**.
- **Your [inbox](/features/chat/#inbox)** (the bell at the top of the sidebar), while the admin keeps the inbox on.

### Get reminders when the tab is closed

The toast and the browser notification need an open Open WebUI tab. With none open, the alert still lands in your inbox for later, and these can reach you right away:

- **A webhook to Slack, Discord or your own endpoint.** Add a target under **Notification Targets** in **Settings > Notifications** and select **Calendar alert** under **Automatic Events**. With **Automatic Delivery** at **Only when away** (the default) it is sent only when you have not used Open WebUI in about three minutes, and **Always** sends it every time. The payload's `action` is `calendar_alert`. This needs the admin to turn on **User Webhooks** and grant the permission: see [Get notified somewhere else](/features/chat/#get-notified-somewhere-else-webhooks).
- **A desktop notification through [Tether](/ecosystem/tether).** With Tether running in the background and **Browser Notifications** on in **Settings > Notifications**, calendar alerts arrive as system notifications with no browser open.
- **Your phone's calendar app, through CalDAV.** Events you save on a [CalDAV calendar](#connect-a-caldav-account) are written to the server with their reminder, so the iCloud, Fastmail or Nextcloud apps on your devices alert you themselves.

There is no email reminder.

## Organize events into calendars

Open the **Calendars** menu (the filter icon in the top bar):

- **New calendar** asks for a name and a color and creates the calendar. It belongs to you and can be [shared](#share-a-calendar).
- Pick a calendar under **Edit** to rename or recolor it. The same dialog deletes a calendar you created, with all its events, after you confirm. The **Personal** calendar cannot be deleted.
- Click a calendar in the menu to show or hide its events. A check marks the ones shown, and a dot on the button means at least one is hidden. Every calendar shows again when you reload the page.

Switch between **Month**, **Week** and **Day** in the top bar. Use the arrows to move and **Today** to come back. Click the date in the top bar for a mini month, and click a day in it to open that day.

## See your automations on the calendar

Users with Automations access get a **Scheduled Tasks** calendar, built from their active automations each time the calendar loads. It is not stored and cannot be edited from the calendar.

- **Upcoming runs** are computed from each schedule, in your time zone, and stop at the automation's **Expires** date. When a code action moves the next run with `next_run_at`, the calendar shows that time and drops the scheduled runs before it. Clicking one opens the automation.
- **Past runs** show the automation's name. Clicking one opens the chat the run created.

Manage the automations themselves on the [Automations](/features/automations/) page.

## Let a model manage your calendar

With [native function calling](/features/tools#tool-calling-modes-default-vs-native) and the model's **Calendar** built-in tool category on (both the default), a model can list your calendars, search events and create, update, move between editable calendars or delete them, in your time zone.

> **You:** Schedule a team standup every weekday at 9am starting next Monday.
>
> **You:** What do I have on my calendar this week?
>
> **You:** Move tomorrow's design review to 3pm and add Building A as the location.

A change to a repeating event applies to the whole series, and deletion is permanent. The model needs Calendar on for the instance and your **Calendar** permission. Tools and parameters are in the [built-in tools reference](/features/tools/built-in-tools#calendar).

## Share a calendar

Edit a calendar you own, click **Access**, then add users or groups at **Read** (see the calendar and its events) or **Write** (also create, change and delete its events). Only the owner or an admin can change sharing or delete the calendar. A calendar shared with you shows with its owner's name in the **Calendars** menu.

A subscribed calendar can only be shared for reading. A CalDAV calendar can be shared at either level. Making a calendar readable or writable by every user with Calendar needs the **Calendars Public Sharing** permission, off by default (see [Sharing permissions](/features/authentication-access/rbac/permissions#2-sharing-permissions)). Sharing with specific people and groups needs none.

## Connect other calendars

The **Calendars** menu has **Subscribe to calendar…** and **Add CalDAV account…**, and editing a calendar of your own offers **Import .ics** and **Publish calendar**. Each except **Import .ics** is available only while the admin has it on.

### Does it sync with Google Calendar?

Not both ways. Open WebUI connects to CalDAV servers with a username and password, and Google's CalDAV requires Google's own sign-in, so a Google account cannot be added under **Add CalDAV account…**. What works:

- **Google into Open WebUI, read-only.** In Google Calendar's settings for a calendar, copy its **Secret address in iCal format** and [subscribe to it](#subscribe-to-an-ical-link). Changes in Google show up at each refresh.
- **Open WebUI into Google, read-only.** [Publish a calendar](#publish-a-calendar-for-other-apps) and add its link in Google Calendar with **From URL**. Google fetches the link from its own servers, so your Open WebUI must be reachable from the internet.
- **A one-time copy.** Export an `.ics` file from Google and [import it](#import-an-ics-file).

For two-way sync, use a calendar service with CalDAV and app passwords, such as iCloud, Fastmail or Nextcloud.

### Connect a CalDAV account

Choose **Add CalDAV account…**, enter the **Server** address, your **Username** and your **Password** (or an app password), click **Continue** and pick the calendars to add. iCloud and Fastmail need an app password made in your account settings.

Changes sync both ways. Events you create or edit here, including through a model, are written to the CalDAV server first. Changes made elsewhere arrive at the next refresh, every [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) minutes (default 10), or right away with **Refresh now** when you edit the calendar. If an event changed on the server since you opened it, saving is refused with **This event changed on the server. Reload and try again.**

To replace a changed password, edit the calendar and click **Change password**. Open WebUI stores the password encrypted with a key derived from [`WEBUI_SECRET_KEY`](/reference/env-configuration#webui_secret_key). After that key changes, enter the password again for each CalDAV calendar. Deleting a CalDAV calendar removes it from Open WebUI only; the calendar and its events stay on the server.

### Subscribe to an iCal link

Choose **Subscribe to calendar…**, paste the iCal link (`webcal://` links work too) and click **Subscribe**. The calendar is read-only. It refreshes in the background at the interval the feed asks for, or every [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) minutes when it sets none. Edit the calendar to see where it comes from, when it last updated or why the last update failed, and to click **Refresh now**. Only the owner sees the link.

### Import an .ics file

Edit your Personal calendar, or one you made with **New calendar**, and click **Import .ics** to copy the events of a file into it. Importing the same file again updates those events instead of duplicating them.

### Publish a calendar for other apps

Edit a calendar of your own and turn on **Publish calendar** to get a secret iCal link. **Copy** takes the link, **Open in Calendar** hands it to your calendar app, and **Reset link** makes a new one and stops the old one. Anyone with the link can read the events without signing in, so share it only with people you trust. Published events carry no reminders.

The link stops working when you turn publishing off, while the admin has **Calendar Publishing** off, or when the owner loses the **Calendar** permission. Subscribed and CalDAV calendars cannot be published.

Subscribed links and CalDAV servers on a private network address, such as a Nextcloud on your LAN, work only while [`ENABLE_LOCAL_WEB_FETCH`](/reference/env-configuration#enable_local_web_fetch) is on. Each download is capped by **Max Upload Size** in **Settings > Documents** (admin section).

## Through the API: attendees and RSVP

Attendees, RSVP and the default calendar for new events have no controls in the interface. Through the API, an event can list attendees, each with a status of `pending` (the start), `accepted`, `declined` or `tentative`. Only the attendee can change their own status. An event you attend shows on your calendar unless you declined it. Only a calendar you own can be your default.

## Turn Calendar on or off {#turn-calendar-on-or-off}

- **For the instance:** **Calendar** in **Settings > Features** (admin section), or [`ENABLE_CALENDAR`](/reference/env-configuration#enable_calendar). While it is on, the same section shows **Calendar Subscriptions** ([`ENABLE_CALENDAR_SUBSCRIPTIONS`](/reference/env-configuration#enable_calendar_subscriptions)), **Calendar Publishing** ([`ENABLE_CALENDAR_PUBLISHING`](/reference/env-configuration#enable_calendar_publishing)) and **CalDAV Calendars** ([`ENABLE_CALENDAR_CALDAV`](/reference/env-configuration#enable_calendar_caldav)). All four are on by default.
- **Per user or group:** **Calendar** under **Features** in **Settings > Groups**, on by default ([`USER_PERMISSIONS_FEATURES_CALENDAR`](/reference/env-configuration#user_permissions_features_calendar)). Without it, opening `/calendar` goes to the home page and the model gets no calendar tools. See [Permissions](/features/authentication-access/rbac/permissions#4-features-permissions).
- **Public sharing:** **Calendars Public Sharing** in **Settings > Groups**, off by default ([`USER_PERMISSIONS_CALENDAR_ALLOW_PUBLIC_SHARING`](/reference/env-configuration#user_permissions_calendar_allow_public_sharing)).
- **Timing:** reminders are checked and due calendars refreshed on every scheduler tick, every [`SCHEDULER_POLL_INTERVAL`](/reference/env-configuration#scheduler_poll_interval) seconds (shared with automations).
