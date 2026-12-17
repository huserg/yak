# Changelog

## 2651k — 2026-12-17

- Documentation in English, project rules for agents in `AGENTS.md`

## 2651j — 2026-12-16

- Home page: new headline and pitch, a setup block for AI agents (CLI, MCP
  server, llms.txt)
- llms.txt links to the new legal page addresses

## 2651i — 2026-12-16

- English URLs: `/week`, `/time`, `/reports`, `/weekly`, `/follow-up`,
  `/settings`, `/project`, `/search`, `/link`, `/terms`, `/privacy`. The
  former French paths redirect to them
- The home page stays reachable once an environment is open (logo, settings,
  environment switcher) to add an environment or open another one

## 2651h — 2026-12-16

- App colors taken from the logo: dark brown, beige and orange, in light and
  dark themes
- New home page with the logo, the features and a link to the source code
- Accessibility: WCAG 2.2 AA contrast for accents, field borders and the
  keyboard focus outline

## 2651g — 2026-12-16

- Icon redrawn: a half-shaved yak and its straight razor, in three flat
  colors. The browser tab icon follows the dark theme

## 2651f — 2026-12-16

- New yak icon for the browser tab, the home screen and the installed app
- The former todo.huser.network address is retired: move-out pages,
  redirect and passkeys made there are gone

## 2651e — 2026-12-16

- Security: Next.js 16.5.2 and dependency updates for published advisories
- Sync rate limits count the real client address instead of one the client
  can forge, IPv6 clients counted per /64
- New environments limited per client and per day, instance cap set with
  `YAK_MAX_ENVIRONMENTS`, a full instance reclaims environments never
  written after creation and idle for 30 days
- CLI: the key typed at `login --key` is no longer shown, an unreachable
  server is no longer reported as a refused key
- Agents: time entries of multi-word projects can be edited, weeks that do
  not exist are rejected
- Contributing guide, security policy, code of conduct, issue templates, CI

## 2651d — 2026-12-15

- yak.huser.network is live, todo.huser.network redirects to it
- Agent skill and llms.txt always point to the canonical origin
- CLI defaults to yak.huser.network
- MIT license, neutral examples, self-hosting docs

## 2651c — 2026-12-15

- Agent access for everyone: `yak.mjs` CLI download, agent skill at
  `/.well-known/agent-skills`, `/llms.txt`, agent key in Settings (`YAK_KEY`)
- Move-out page retries when yak does not answer, service worker no longer
  caches redirects

## 2651b — 2026-12-15

- POS Tracker becomes Yak ("Yak shaving... or not!"), served on
  yak.huser.network
- todo.huser.network moves remembered environments to yak in the browser
  (`/demenager`), passkeys made on todo keep working on yak

## 2651a — 2026-12-15

- Local MCP server: manage tasks and time from an agent session, linked to
  the environment open in the browser through a `login` command and the
  `/lier` page

## 2645b — 2026-11-02

- Lint clean: state-mirroring refs sync after commit, swipe transitions and
  speech support read from state instead of refs

## 2645a — 2026-11-02

- Deadline calendar, week and month formats: drag a task onto another day to
  move its deadline (long press on touch screens)

## 2644a — 2026-10-26

- Deadline calendar, week and month formats: open overdue tasks are repeated
  in red at the top of today, before the day's own deadlines. The "En retard"
  card only shows when today is out of view

## 2643e — 2026-10-19

- Deadline calendar takes the full width, the side cards move below it.
  Week format: wider day columns, and narrow screens open on today's column

## 2643d — 2026-10-19

- Deadline calendar, week format: one column per day, kanban style, each task
  a card tinted by its deadline state with its checkbox and deadline picker.
  Narrow screens scroll the columns sideways, day by day

## 2643c — 2026-10-19

- Dark theme: native controls follow it, so the date field's calendar icon
  and picker are no longer black on black

## 2643b — 2026-10-19

- Deadline sort shows a calendar instead of a list, with a week, month or
  year format picked in its header and remembered. Open and done tasks sit on
  their deadline day (done ones struck through), open tasks overdue before
  the shown period are listed above it and undated tasks below. In the month
  view a day lists its tasks under the grid. In the year view, a day or a
  month name opens the month

## 2643a — 2026-10-19

- Task deadlines: set one in the task form or with the calendar button on any
  task row. The date chip turns orange on the day and red once it has passed
- The sort button now cycles by project, by priority and by deadline (earliest
  first across projects, undated tasks last), on the week and weekly screens

## 2638b — 2026-09-17

- À reporter: an entry ticked by mistake can be unticked. A "Afficher les
  reportés" toggle keeps the last 14 days of reported entries visible in
  their day, struck through, with the checkbox ready to be cleared

## 2638a — 2026-09-15

- Time screen: a long project name or label no longer widens the day column
  past the page, which was forcing a horizontal scroll (and a vertical one
  with it) on desktop — labels truncate again

## 2636g — 2026-09-07

- Copy button on every card: suivi entries, week project cards, and the
  project page blocks (open tasks, done tasks per week, time per week). A
  click copies a plain bulleted list (done items marked ✓); shift+click or a
  long press on touch copies a markdown task list with checkboxes. The icon
  switches while shift is held, and confirms with a check after copying

## 2636f — 2026-09-03

- Project page (`/projet`): click any coloured project name to gather its
  open tasks, completed tasks and time entries by week (older weeks load on
  demand), and its suivi entries — all editable in place, with quick add
  pre-filled for the project and a type filter (tasks / suivi / time)
- Search results page (`/recherche`): the search sheet gains an "Ouvrir"
  button (or Enter) that opens every match grouped by type — tasks, suivi
  entries, time entries — paged by 30, editable, project names linked
- Search also matches suivi entries and their points; ctrl+F opens the
  search sheet

## 2636e — 2026-09-02

- Dark-mode fixes on the time screen: day sections become card surfaces, so
  the swipeable rows and their drag handles sit on one seamless block
  instead of floating rounded chunks; the drop highlight is now a ring on
  the card. The quick-add "Tâche" pill drops its border for a soft shadow —
  no more double outline inside the capsule

## 2636d — 2026-09-02

- Visual and accessibility pass: modals announce themselves as dialogs to
  screen readers; the nav badge no longer brushes the "À reporter" label;
  interactive header icons and drag handles gain enough contrast for the
  WCAG non-text minimum (decorative text stays quiet); day titles write the
  first of the month as "1er"; the weekly goal field shows an example

## 2636c — 2026-09-02

- A small (?) in the settings opens "Astuces & gestes": a static tour of the
  hidden features — Tab completion (project and free duration), double-click
  renames, swipe gestures, drag handles, day arrows, dictation, ctrl+K —
  grouped by screen

## 2636b — 2026-09-02

- Time entries move to another day by drag & drop: a grip handle on each
  row, drop on a day section or on any day chip (empty days included), the
  hovered target highlights. The move is logged, so it can be undone
- The time sheet gains day arrows above the fields: ‹ mardi 2 sept. › picks
  the target day without leaving the modal, across weeks if needed — no more
  delete-and-recreate when a log landed on the wrong day

## 2636a — 2026-08-31

- Free duration entry in the time sheet: typing "1h25" (or "45m", "2,5h" —
  the free-text grammar) at the start of the label + Tab sets that exact
  duration, shown as an extra selected chip next to the presets. Chains with
  the project shortcut: "1h25 acme réunion" resolves with two Tabs



- Forms unified on the task form's layout: the time sheet now starts with
  the label field (mic included), then project chips, then durations — and
  the label gains the same Tab shortcut ("acme réunion" + Tab picks the
  Acme project and keeps "réunion"). The suivi entry field gets the mic and
  the Tab shortcut too, and now shows in the all-projects view: typing a
  project's name + Tab focuses it, no need to click a chip first. Project
  chips (with inline creation) are one shared component, sized identically
  everywhere
- The priority-sort toggle is remembered locally (never synced): one shared
  preference for the week and weekly screens, restored on reload



- Security hardening pass. The sync API now caps stored environments at 50
  rows and rate-limits requests per IP (60/min), so a stranger forging auth
  keys can no longer fill the disk; malformed JSON bodies answer 400 instead
  of crashing to 500. Every response carries security headers (strict CSP
  with connect-src 'self', nosniff, frame denial, HSTS, referrer and
  permissions policies). The Docker image runs as the unprivileged node
  user, the unused APP_PASSWORD/APP_SECRET vars are gone from
  docker-compose, and the esbuild advisory (GHSA-67mh-4wv8-2f99) is closed
  via an override to 0.25+



- Archived projects: swipe right restores, swipe left deletes. Deleting
  cascades over the project's tasks, time entries and suivi memos — when any
  still exist, a confirmation sheet lists exactly what would go before
  anything is touched; an empty project deletes directly. Deletion syncs as
  tombstones, so it holds across devices, with no undo

## 2635f — 2026-08-25

- Environment rows in settings no longer switch on click — a dedicated
  switch button sits next to the forget one, so double-clicking the active
  environment's name reliably opens the rename field, consistent with the
  rest of the app

## 2635e — 2026-08-25

- The priority dot's quiet delay before the row re-sorts drops from 2s to
  1.2s — still enough to keep cycling with quick clicks, less waiting after
  the last one

## 2635d — 2026-08-25

- Adding a task now shows where it landed: the new row pops in with a brief
  glow, and if its card sits outside the viewport the page smoothly scrolls
  to it first — no more silent adds into an off-screen card

## 2635c — 2026-08-25

- Critical fix: switching environments while a sync push was in flight could
  write one environment's document into the other's cache — the next merge
  then fused them, showing both environments' tasks together. The store now
  re-checks the active environment after every async step, clears the
  document during the switch window, and flushes the outgoing environment's
  pending push before changing. The two-second priority commit delay (2635a)
  had made this race very easy to hit

## 2635b — 2026-08-25

- Quick project entry from the task title: typing a project name (or an
  unambiguous prefix of one) at the start of the title shows a Tab hint —
  Tab selects that project and strips its name from the title, so
  "acme fix drag" + Tab leaves "fix drag" on Acme

## 2635a — 2026-08-25

- Clicking a task's priority dot still changes it on the spot, but the change
  only lands after two quiet seconds — so in the priority listing the row
  stays put while quick successive clicks keep cycling, instead of jumping to
  another band between clicks; a faint ring marks the dot while it is armed
- Fix: a very fast swipe on a task, time, project or memo row could be
  dropped at release — the gesture distance now lives outside React state so
  the release always sees the last move

## 2634u — 2026-08-20

- The priority sort toggle moves back into the week header, grouped with the
  week controls — the chip above the cards read worse on both desktop and
  mobile

## 2634t — 2026-08-20

- Fix: on a phone, enter in the suivi fields moved focus to the next field
  instead of validating — every field is its own form now, so the mobile
  keyboard shows a submit action and enter submits the focused field

## 2634s — 2026-08-20

- Completing a task prefills the time sheet's label with the task title,
  ready to adjust; the manual Temps button still opens blank

## 2634r — 2026-08-19

- The pull-up gesture continues sideways: once the sheet is up, sliding left
  or right arms an environment per ~70px notch — the armed row is outlined
  and nudged, the others recede, and a hint names what release will switch
  to. Nothing changes until the finger lifts, and sliding back disarms
- Crossing the pull threshold now pops the sheet fully up mid-gesture, so
  the rows are visible while the finger keeps moving

## 2634q — 2026-08-19

- Pull the tab bar upward on a phone to open the environment sheet: it tracks
  the finger, opens past ~60px and falls back otherwise; a grab line on the
  bar makes the gesture visible. Works from every screen, replaces the
  week-header pill
- The week header slims down to the week navigation and search; the priority
  sort becomes a labelled chip above the cards, where it acts
- One sheet serves every path (pull, ctrl+K, settings), so nothing jumps
  between two components; keyboard hints only show where a keyboard is
- The service worker no longer registers in dev builds

## 2634p — 2026-08-19

- Environment pill in the week header: a tap opens the picker, a long press
  jumps to the next environment — the touch counterpart of ctrl+K and
  ctrl+shift+K. It also says which environment is open, which a phone had no
  way of showing before
- The pill keeps to its icon on narrow phones so the week title stays on one
  line

## 2634o — 2026-08-18

- Cards drop their outline: in light mode the page canvas carries a whisper of
  grey instead, so a white card reads as raised on its own

## 2634n — 2026-08-18

- Cards now go to the shortest column, weighted by how many rows they hold, so
  the columns stay balanced when one project is far taller than the others
- Dragging a card no longer stretches or shoves its neighbours: the card dims
  in place, a compact label follows the pointer, and the card it will land on
  is outlined

## 2634m — 2026-08-18

- Cards are dealt round-robin into columns: each column packs tight, with no
  dead space under a short card, and a card's column depends only on its rank
  — never on how tall its neighbours grew
- Dragging a card drops it where the pointer is, instead of where the dragged
  card's centre happened to hang
- The grabbing cursor holds for the whole drag, not just while the pointer
  stays on the handle

## 2634l — 2026-08-18

- Week and suivi cards lay out left to right in a grid instead of a vertical
  masonry: a card keeps its place and a new one is appended at the end, where
  the masonry could push the top card of a column down to the bottom of the
  previous one and out of sight
- Tighter copy on the suivi screen and in the environment picker

## 2634k — 2026-08-18

- The environment picker opens with the active environment focused; up and
  down walk the list without scrolling the page behind, enter switches
- Settings spell out the environment shortcuts next to the list

## 2634j — 2026-08-18

- Suivi opens on a global view: no project focused, every project's séances as
  cards labelled with their project, newest first; click a chip to focus a
  project, click it again to come back
- ctrl+K opens an environment picker, ctrl+shift+K jumps straight to the next
  environment
- A finished task fades its priority dot and its carry-over count right down
  so open rows stand out

## 2634i — 2026-08-18

- The page is now at least as tall as the viewport on both mobile and desktop,
  so the version stamp always rests at the bottom instead of following short
  content up the page

## 2634h — 2026-08-18

- The release stamp now reads « v… » and sits in the free strip below the
  floating buttons instead of behind them: the page ends 0.25rem from the edge
  on desktop, and above the capsule and the safe area on mobile

## 2634g — 2026-08-18

- Versions switch to CalVer (0Y0Wa: year, ISO week, release of that week);
  the whole history was renamed, tags included
- The release stamp shows discreetly at the foot of the app and in the
  landing footer, and the service worker is registered as /sw.js?v=<stamp>
  so each release installs its own cache and drops the previous one
- Fix: modals on the time screen were painted under the logged hours — they
  render in a portal now, above every column

## 2634f — 2026-08-18

- Suivi: sub-points hang from a visible rail, and the add field moves into
  that rail while a sub-point is being typed — the rail turns accent so the
  parent it will attach to is unmistakable
- Tab indents the point being typed under the last point, shift+tab brings it
  back out, keeping the text and the caret
- Drag to reorder points and sub-points inside a séance
- Suivi header with the project and its séance count, per-entry progress
  (checked/total) and readable dates instead of ISO stamps
- Reminder from 1.6.0, now spelled out: a right swipe on a point archives it
  and swiping again restores it, while deleting a whole séance takes a
  near-full swipe

## 2634e — 2026-08-17

- Project follow-up space: per-project entries (séances, checklists) with
  checkable points and one level of sub-points; checked points stay until
  archived (swipe right) or deleted (swipe left)
- Promote a memo point into a weekly task of the same project
- New Suivi tab (toggleable in settings) and shortcut on week project cards
- Fix: nested swipe rows no longer trigger their ancestor's action, so
  swiping a point can never delete its whole entry

## 2634d — 2026-08-17

- Projects are sorted alphabetically inside each priority band

## 2634c — 2026-08-17

- Priority listing rows span the full card width instead of flowing into
  two columns

## 2634b — 2026-08-17

- Priority sort now shows one merged cross-project listing: bands high,
  none, low; tasks grouped by project inside each band, most carried-over
  weeks first; two columns on wide screens
- Priorities and carry-over badges sit in fixed columns so task rows line up

## 2634a — 2026-08-17

- Task priorities: high (orange) or low (blue), cycled from the task row or
  picked in the add form; the recurring copy inherits the priority
- Priority sort toggle on the week and weekly views (high, none, low;
  manual order kept within each band)
- Fix: project card drag was nearly impossible since cross-project task
  drag — collisions now only consider project cards while a card is dragged

## 2633aa — 2026-08-15

- Cross-project drag now shows the dragged task under the cursor and a
  dashed preview inside the target project once the switch is armed
- Feature toggles in settings: time tracking, time prompt after completing
  a task, project creation, scrum block, weekly view

## 2633z — 2026-08-15

- Drag and drop tasks between projects, with a short dwell delay before the
  target project is armed (prevents accidental switches during long drags)
- Task form remembers the last project used across openings
- Time form remembers its own last project, independent from tasks

## 2633y — 2026-08-14

- Offline shell (service worker): the app works without network
- Weekly recurring tasks with automatic re-creation each week
- Global search over tasks and time entries (slash shortcut, loupe button)
- Eight-week trend chart with optional weekly hour goal
- Timer: pause/resume and editable start time
- Local JSON export/import as a personal safety net

## 2633x — 2026-08-13

- Public zero-knowledge release: legacy password gate, login page, plaintext
  export route and server-side business code removed
- The server now only stores encrypted environment blobs

## 2633w — 2026-08-13

- Actionable guidance when the passkey provider lacks PRF (e.g. Dashlane)

## 2633v — 2026-08-13

- Two-step passkey creation: create, then an explicit gesture derives the
  encryption secret, with precise PRF and WebAuthn error messages
- Sync hardening: flush before logoff, on tab hide, and reconciliation
  push after activation — no more edits lost to page reloads

## 2633u — 2026-08-13

- Fix passkey secret derivation: always evaluate PRF on get(), never trust
  the create() output (hmac-secret can differ between the two)
- Surface real WebAuthn error names in the UI

## 2633t — 2026-08-13

- Real passkeys (WebAuthn + PRF): create and unlock environments with the
  native "clé d'accès" flow, biometric unlock, keychain sync; the manual
  base32 key remains as fallback and backup

## 2633s — 2026-08-13

- Environment name stored inside the encrypted document: it travels with
  the key across devices, no local label to retype; double-click to rename

## 2633r — 2026-08-13

- Key save now offered on form submission (managers hook real forms),
  masked key with reveal and copy icons, no silent store at creation

## 2633q — 2026-08-13

- Key creation: native save prompt fires immediately, key hidden by
  default with reveal toggle and manual copy

## 2633p — 2026-08-13

- Native credential manager integration: save prompt on key creation,
  one-tap account picker on unlock, proper autofill attributes
- CGU: jurisdiction set to canton du Valais

## 2633o — 2026-08-13

- Zero-knowledge storage: data lives client-side, encrypted with a per-
  environment access key (AES-256-GCM), synced as opaque blobs
- Environments: one key each, remembered locally, fast switch and local
  logoff; lost key means lost data by design
- Time tracking mode per environment: external (À reporter) or internal
  (Rapports with per-project totals and CSV export)
- New landing page with key onboarding, privacy policy and terms pages
- Transitional legacy import (password-gated) for existing server data

## 2633n — 2026-08-13

- Speech to text: dictation button on task title, time label and free-text inputs (Web Speech API)

## 2633m — 2026-08-13

- Keyboard navigation: tab moves between modal sections, arrows select chips spatially
- Global shortcuts 1-5 to switch tabs, escape closes modals
- Time tab: left column stays pinned while the entry list scrolls

## 2633l — 2026-08-13

- Reversible action log in settings (edits, deletes, completions), 5 shown then 15 more
- Unified time modal on both tabs: manual add (check) or timer start (play), label optional
- New tasks inserted first in their project, completed tasks sink below open ones
- Cleaner modals (centered dialog on desktop), contextual icons instead of plus signs
- Removed the top task form, floating buttons are the single entry point

## 2633k — 2026-08-13

- Unified gestures: double-click edits, left swipe deletes or archives
- Weekly view grouped by project with compact one-line tasks

## 2633j — 2026-08-13

- Double-click a task title to edit it inline
- Completing a task opens a quick time entry sheet for its project
- Blurred capsule behind the floating buttons

## 2633i — 2026-08-13

- Pointer cursor on all clickable elements

## 2633h — 2026-08-13

- Day and week views merged into a single home: sortable project cards left,
  today's time, scrum summary and completed projects right
- Per-card "+" button: scrolls up, preselects the project, focuses the title field
- Floating Tâche/Temps buttons, discreet week-off toggle, condensed task form
- Click the week title to jump back to the current week
- Quick project creation from the time entry chips

## 2633g — 2026-08-13

- Day view: sortable project cards, fully-done projects move under the scrum box
- Desktop top nav centered and pinned while scrolling
- Week view: sticky week header, single-line full-width task form on desktop

## 2633f — 2026-08-13

- Masonry layout on desktop: cards pack without vertical gaps
- Day view tasks split into per-project cards like the week view

## 2633e — 2026-08-13

- Settings tab: display preferences, project rename and temporary archiving
- Drag and drop ordering for projects and tasks (dnd-kit), reflected everywhere
- Project names keep their original casing, matching stays case-insensitive
- Project name shown prominently in the day view task list
- Desktop layouts: adaptive grids, wider container, no wasted space

## 2633d — 2026-08-13

- Week-off flag (vacation): carry-over badges skip off weeks, banners on Jour/Semaine/Weekly
- Import script for weekly POS markdown files (scripts/import-pos-week.mjs)

## 2633c — 2026-08-13

- Text size control (A- / A+) persisted in a cookie, applied at render
- Shorter UI copy: trimmed hints, examples and button labels

## 2633b — 2026-08-13

- New Jour home screen: today's tasks, time and scrum summary at a glance
- Timer with quick-start per project, 5-minute rounding on stop
- Two-tap time entry (duration + project chips) and bottom sheets for quick add
- Swipe gestures on tasks: right to complete, left to delete
- Readable dates everywhere: monday-sunday range next to week number, french day titles
- Dark mode toggle (persisted), green accent theme, Float badge with pending count
- Copyable weekly summary with per-project time bars

## 2633a — 2026-08-12

- Weekly task tracking with automatic carry-over and age badges
- Quick time entry with parsed text format (1h30 projet libellé)
- Float recap view with per-entry and per-day marking
- Weekly summary screen for Monday reviews
- Password auth, PWA manifest, Docker deployment
