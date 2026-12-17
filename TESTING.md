# IncidentHub Demo: Test Cases and Results

| | |
|---|---|
| **Build under test** | `incidenthub/` demo MVP (PR #6), plus the fixes in this PR |
| **Date** | 2026-12-17 |
| **Type** | Manual functional testing in a real browser, plus static checks |
| **Result** | 31 test cases: **all pass** after fixes (4 failed first, were fixed and retested). 1 known gap open |

---

## 1. How We Tested

### 1.1 Environment
| Item | Value |
|------|-------|
| OS | macOS (Darwin 25.5) |
| Runtime | Node.js 24.22.1, Next.js 16.5.3 dev server (`npm run dev`) |
| Browser | Chromium-based built-in browser of the Claude desktop app |
| Viewports | Desktop 1280×900; mobile 375×812 |
| Data | `incidenthub/data/db.json`, deleted before the run so it reseeds with one closed incident (INC-101) |

### 1.2 Method
- **End-to-end through the UI:** every case was run against the running app by browser automation: clicking buttons, filling forms, reading the page (accessibility tree and text), and taking screenshots.
- **Two runs:**
  - **Run 1** (during the build, PR #6): core flow and private-incident visibility. Private visibility was also checked with `curl` as two different users.
  - **Run 2** (this PR): full regression with screenshots, plus permissions, severity changes, IC handoff, auto-close, reopen, overdue reminder, and mobile layout.
- **Test helpers:**
  - **Switching users:** sign-in is simulated, so we switched users through the header picker. After that picker showed the bug below (BUG-4), we set the `uid` cookie directly.
  - **Hidden fields:** a few submissions inside dense forms (task status, timeline source, severity) were triggered with a small JavaScript `requestSubmit()` call on the real form.
  - **Overdue update:** to test the overdue warning without waiting 30 minutes, we moved INC-102's timestamps 45 minutes into the past in `db.json`.
- **Static checks:** `npx tsc --noEmit` (TypeScript) and `npx eslint src` after every code change.

### 1.3 Test users (seeded)
| User | Role in the tests |
|------|-------------------|
| Priya Shah | On-call for checkout-api; declares INC-102, is its IC |
| Sam Patel | Made Communications Lead |
| Aisha Khan | Payments manager; owns the INC-102 postmortem; declares private INC-103 |
| Leo Garcia | Support lead; not invited, used for permission and privacy checks |
| Mei Chen | Declares SEV3 INC-104 and hands IC to Marcus |
| Marcus Lee | IC on-call; becomes IC of INC-104 |

---

## 2. Test Cases

Result key: ✅ pass · 🔧 failed, fixed, then retested and passed.

### 2.1 Incident list and declaration

| ID | Test case | Steps | Expected | Result | Evidence |
|----|-----------|-------|----------|--------|----------|
| TC-01 | Seeded list renders | Open `/` on fresh data | INC-101 under "Resolved and closed", SEV2 badge, Closed | ✅ | [01](docs/testing/screenshots/01-incident-list.jpg) |
| TC-02 | Declare form | Open `/incidents/new` | Title required; severity defaults to SEV3; 5 services; private option | ✅ | [02](docs/testing/screenshots/02-declare-form.jpg) |
| TC-03 | Declare SEV1 | As Priya: title, SEV1, checkout-api + payments-gateway, description, submit | Redirect to INC-102; Priya is IC; Slack channel `#inc-102-…` created (simulated) | ✅ | [03](docs/testing/screenshots/03-incident-declared.jpg) |
| TC-04 | Paging on declare | Same as TC-03 | Raj paged (payments-gateway on-call), Marcus (IC on-call), Dana (exec on-call); Priya not re-paged; 4 participants | ✅ | [05](docs/testing/screenshots/05-timeline.jpg) |
| TC-05 | Announcement | Same as TC-03 | "Announced in #incidents (simulated)" on timeline | ✅ | [05](docs/testing/screenshots/05-timeline.jpg) |
| TC-06 | Update cadence | Same as TC-03 | "Next update due in 29m" (SEV1 = 30 min) | ✅ | [03](docs/testing/screenshots/03-incident-declared.jpg) |

### 2.2 Running the incident

| ID | Test case | Steps | Expected | Result | Evidence |
|----|-----------|-------|----------|--------|----------|
| TC-07 | Save summary and impact | Enter summary + impact, Save | Shown with "Last updated by Priya"; timeline event | ✅ | [04](docs/testing/screenshots/04-incident-in-progress.jpg) |
| TC-08 | Assign Comms Lead | Role "Make Comms Lead" → Sam → Apply | Sam shown as Comms Lead; reminder target switches to Sam | ✅ | [04](docs/testing/screenshots/04-incident-in-progress.jpg) |
| TC-09 | Add task | "Roll back deploy 4512", owner Priya, mitigation | Task listed, "Tasks (1 open)", timeline event | ✅ | [04](docs/testing/screenshots/04-incident-in-progress.jpg) |
| TC-10 | Update template uses latest summary | After TC-07, read composer | Template text contains the new summary | 🔧 BUG-1 | [04](docs/testing/screenshots/04-incident-in-progress.jpg) |
| TC-11 | Publish update | Publish to incident channel + #incidents | Update listed with author, audience, destinations; countdown resets; timeline event | ✅ | [05](docs/testing/screenshots/05-timeline.jpg) |
| TC-12 | Pinned Slack message | Add timeline entry with source "Pinned Slack message" | Entry tagged 📌 SLACK with purple marker | ✅ | [05](docs/testing/screenshots/05-timeline.jpg) |
| TC-13 | Timeline completeness | Review timeline after TC-03…TC-12 | Every action recorded, newest first, with actor | ✅ | [05](docs/testing/screenshots/05-timeline.jpg) |
| TC-14 | Overdue update warning | Shift INC-102 times −45 min, reload | Banner turns red: "Next update OVERDUE by 15m"; reminder to Sam | ✅ | [07](docs/testing/screenshots/07-update-overdue.jpg) |
| TC-15 | Complete task | Set task status to Done | Struck through, "Tasks (0 open)", status dropdown shows Done | 🔧 BUG-2 | [08](docs/testing/screenshots/08-resolved-postmortem-created.jpg) |

### 2.3 Permissions

| ID | Test case | Steps | Expected | Result | Evidence |
|----|-----------|-------|----------|--------|----------|
| TC-16 | Non-IC cannot change status | As Leo, open INC-102 | Status card: "Only the Incident Commander can change status and severity"; no status buttons | ✅ | [06](docs/testing/screenshots/06-non-ic-view.jpg) |
| TC-17 | Non-IC/Comms cannot publish | As Leo, open INC-102 | "Only the IC or Communications Lead can publish updates"; no composer | ✅ | [06](docs/testing/screenshots/06-non-ic-view.jpg) |
| TC-18 | IC handoff removes controls | As Mei (IC of INC-104), hand IC to Marcus | Timeline "IC handed from Mei Chen to Marcus Lee"; Mei loses status controls | ✅ | [15](docs/testing/screenshots/15-severity-handoff-autoclose-timeline.jpg) |
| TC-19 | Postmortem edit rights | As Aisha (owner), open postmortem | Editor with Draft / Review / Publish buttons | ✅ | [09](docs/testing/screenshots/09-postmortem-editor.jpg) |

### 2.4 Resolve, postmortem, close

| ID | Test case | Steps | Expected | Result | Evidence |
|----|-----------|-------|----------|--------|----------|
| TC-20 | Status flow | INC-102: Monitoring → Resolved | Status badge updates; "Reopen" offered; countdown stops | ✅ | [08](docs/testing/screenshots/08-resolved-postmortem-created.jpg) |
| TC-21 | SEV1 creates postmortem | Resolve INC-102 | Draft created, owner Aisha (checkout-api manager), due +7 days; resolution announced | ✅ | [08](docs/testing/screenshots/08-resolved-postmortem-created.jpg) |
| TC-22 | Postmortem pre-filled | Open postmortem | Summary, impact, severity, duration, services, full timeline, tasks, participants, blameless sections | ✅ | [09](docs/testing/screenshots/09-postmortem-editor.jpg) |
| TC-23 | Review then publish | Send for review → Publish | Badge "in review" then "published"; incident becomes Closed | ✅ | [10](docs/testing/screenshots/10-postmortem-published.jpg), [11](docs/testing/screenshots/11-list-closed.jpg) |
| TC-24 | SEV3 auto-closes | INC-104 (SEV3): Resolve | Closed immediately: "Closed automatically (postmortem not required)"; optional postmortem button | ✅ | [16](docs/testing/screenshots/16-sev3-auto-closed.jpg) |
| TC-25 | Severity upgrade pages | INC-104: SEV3 → SEV2 | Marcus (IC on-call) paged on upgrade | ✅ | [15](docs/testing/screenshots/15-severity-handoff-autoclose-timeline.jpg) |
| TC-26 | Severity downgrade | INC-104: SEV2 → SEV3 | Logged; nobody un-paged | ✅ | [15](docs/testing/screenshots/15-severity-handoff-autoclose-timeline.jpg) |
| TC-27 | Reopen | INC-104 closed → Reopen | Back to Investigating; "Incident reopened" on timeline | ✅ | (checked via page text) |

### 2.5 Private incidents

| ID | Test case | Steps | Expected | Result | Evidence |
|----|-----------|-------|----------|--------|----------|
| TC-28 | Declare private | As Aisha: SEV2, auth-service, Private | Private badge; private Slack channel; **no** #incidents announcement; update destinations limited to the incident channel | ✅ | [12](docs/testing/screenshots/12-private-incident-participant.jpg) |
| TC-29 | Hidden from uninvited users | As Leo: open `/` and `/incidents/103` | Not in list ("1 private incident(s) hidden"); direct URL shows an access message, title not leaked | ✅ | [13](docs/testing/screenshots/13-private-hidden-in-list.jpg), [14](docs/testing/screenshots/14-private-access-denied.jpg) |

### 2.6 Layout and header

| ID | Test case | Steps | Expected | Result | Evidence |
|----|-----------|-------|----------|--------|----------|
| TC-30 | Mobile 375 px | Viewport 375×812; open `/`, `/incidents/new`, `/incidents/104`, postmortem | No horizontal scrolling (page width = 375 px) | 🔧 BUG-3 | [17 before](docs/testing/screenshots/17-mobile-before-fix.jpg), [18 after](docs/testing/screenshots/18-mobile-after-fix.jpg) |
| TC-31 | User picker reflects user | Switch user in header | Page content **and** dropdown show the new user | 🔧 BUG-4 | (checked via page state) |

> TC-31 was added during Run 2 after the picker misbehaved.

### 2.7 Static checks

| Check | Command | Result |
|-------|---------|--------|
| TypeScript | `npx tsc --noEmit` | ✅ no errors |
| Lint | `npx eslint src` | ✅ clean (one React purity error during the build was fixed by moving the time calculation into `updateCountdown()`) |

---

## 3. Bugs Found

| ID | Bug | Found in | Cause | Fix | Status |
|----|-----|----------|-------|-----|--------|
| BUG-1 | Update composer kept the old summary after "Save summary" | Run 1, TC-10 | Composer state initialised once from props | Remount composer when summary, status, severity or Comms Lead changes (`key`) | 🔧 Fixed in PR #6 |
| BUG-2 | After marking a task Done, its dropdown still showed "Open" (task correctly struck through) | Run 2, TC-15 | React form reset restored the original `defaultValue` | Key each task row by id + status | 🔧 Fixed in this PR |
| BUG-3 | On a 375 px phone, the page was 502 px wide; cards cut off on the right | Run 2, TC-30 | Inputs/selects with intrinsic min-width, non-wrapping rows, long user picker | `min-width: 0; max-width: 100%` on fields, wrapping rows under 600 px, scrollable incident table | 🔧 Fixed in this PR |
| BUG-4 | After switching user, the page changed but the header dropdown still showed the previous user | Run 2, TC-31 | Same form-reset cause as BUG-2 | Remount the picker when the user changes (`key={user.id}`) | 🔧 Fixed in this PR |

---

## 4. Known Gaps and Not Tested

| Item | Notes |
|------|-------|
| **Private incident: task and note actions** | The server actions for adding tasks/notes don't check private-incident membership, so a direct POST could add to a private incident. The UI never shows the page to uninvited users. Recorded in [ARCHITECTURE.md](ARCHITECTURE.md) Section 10; not fixed in the demo. |
| Real integrations | Slack, PagerDuty/Opsgenie, email and SSO are simulated in the demo; only the simulated timeline events were tested. |
| Reminder delivery | Only the on-page countdown/overdue state is tested; no reminder is actually sent. |
| Automated tests | None yet. Planned: unit (domain rules), integration, Playwright E2E for the flows above ([ARCHITECTURE.md](ARCHITECTURE.md) Section 15). |
| Concurrency | Two users editing at the same time was not tested (JSON file storage, last write wins). |
| Cross-browser / accessibility audit | Only one Chromium-based browser; no screen-reader or contrast audit. |
| Performance / load | Not tested. |

---

## 5. Screenshot Index

| # | Screen / flow |
|---|---------------|
| [01](docs/testing/screenshots/01-incident-list.jpg) | Incident list on fresh data |
| [02](docs/testing/screenshots/02-declare-form.jpg) | Declare form filled for a SEV1 |
| [03](docs/testing/screenshots/03-incident-declared.jpg) | Incident page right after declaring |
| [04](docs/testing/screenshots/04-incident-in-progress.jpg) | Summary, Comms Lead, task, update composer with latest summary |
| [05](docs/testing/screenshots/05-timeline.jpg) | Published update and automatic timeline |
| [06](docs/testing/screenshots/06-non-ic-view.jpg) | Same incident as a non-IC user (Leo) |
| [07](docs/testing/screenshots/07-update-overdue.jpg) | Overdue update warning |
| [08](docs/testing/screenshots/08-resolved-postmortem-created.jpg) | Resolved; postmortem draft created |
| [09](docs/testing/screenshots/09-postmortem-editor.jpg) | Pre-filled postmortem editor (owner Aisha) |
| [10](docs/testing/screenshots/10-postmortem-published.jpg) | Postmortem published |
| [11](docs/testing/screenshots/11-list-closed.jpg) | List with INC-102 closed |
| [12](docs/testing/screenshots/12-private-incident-participant.jpg) | Private incident as a participant |
| [13](docs/testing/screenshots/13-private-hidden-in-list.jpg) | Private incident hidden from Leo's list |
| [14](docs/testing/screenshots/14-private-access-denied.jpg) | Leo opening the private incident URL |
| [15](docs/testing/screenshots/15-severity-handoff-autoclose-timeline.jpg) | Severity up/down, IC handoff, auto-close timeline |
| [16](docs/testing/screenshots/16-sev3-auto-closed.jpg) | SEV3 incident auto-closed |
| [17](docs/testing/screenshots/17-mobile-before-fix.jpg) | Mobile 375 px before fix (overflow) |
| [18](docs/testing/screenshots/18-mobile-after-fix.jpg) | Mobile 375 px after fix |
