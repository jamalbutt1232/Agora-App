# Agora — Live Requirements Status Checklist

> **Generated:** 2026-05-05
> **Codebase coverage:** Admin Portal (`AgoraWeb-master`) · Backend (`voter_app_backend-master`) · Mobile App (`votingApp-master`)
> **Source document:** Agora User Manual v1.0

---

## Legend

| Symbol         | Meaning                                      |
| -------------- | -------------------------------------------- |
| ✅ Done        | Fully implemented across relevant layers     |
| ⚠️ In Progress | Partially implemented — specific gaps listed |
| ❌ Not Started | No implementation found in any codebase      |

---

## Section 2 — Citizen Registration & Access

### 2.1 Account Creation Fields

| #      | Requirement                                     | Status         | File Reference                                                                                             | Missing Pieces                                                                                                                                                                                                                                                                   |
| ------ | ----------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1.1  | First and last name                             | ✅ Done        | `voter_app_backend-master/logic/userAuth.py:29-78` · `votingApp-master/lib/screens/signup_screen.dart:244` | —                                                                                                                                                                                                                                                                                |
| 2.1.2  | Email address                                   | ✅ Done        | `voter_app_backend-master/logic/userAuth.py:37` · `votingApp-master/lib/screens/signup_screen.dart:282`    | —                                                                                                                                                                                                                                                                                |
| 2.1.3  | Password (hashed with bcrypt)                   | ✅ Done        | `voter_app_backend-master/logic/userAuth.py:55` · `votingApp-master/lib/screens/signup_screen.dart:513`    | —                                                                                                                                                                                                                                                                                |
| 2.1.4  | Date of birth — adults only (18+)               | ⚠️ In Progress | `votingApp-master/lib/screens/signup_screen.dart:365-374` · `voter_app_backend-master/sql/schema.sql:27`   | Backend stores `age` as an integer, not actual DOB. Age validation (`>= 18`) exists only on mobile — no server-side check. **Must:** add `dob DATE` column to `users` table; add server-side age validation in `userAuth.py` signup handler.                                     |
| 2.1.5  | Municipality of residence                       | ✅ Done        | `votingApp-master/lib/screens/signup_screen.dart:449` · `voter_app_backend-master/sql/schema.sql:24`       | —                                                                                                                                                                                                                                                                                |
| 2.1.6  | Province + Region auto-filled from municipality | ⚠️ In Progress | `votingApp-master/lib/screens/signup_screen.dart:399-424` · `voter_app_backend-master/sql/schema.sql:25`   | Mobile has a province dropdown. Backend `users` table has `provinceID` but the `/auth/signup` endpoint does **not** accept or persist it. `region` is entirely absent from the schema. **Must:** accept `provinceID` in signup endpoint; add a `region` field to schema and API. |
| 2.1.7  | Gender (optional — stats only)                  | ⚠️ In Progress | `votingApp-master/lib/screens/signup_screen.dart:27` · `voter_app_backend-master/logic/userAuth.py:38`     | Mobile marks gender as **required** with a default of `"m"`, contradicting the spec. Backend stores `char(2)` with no allowed-value validation. **Must:** make field optional server-side; add a `CHECK` constraint or enum `('m','f','')`.                                      |
| 2.1.8  | One account per user                            | ⚠️ In Progress | `voter_app_backend-master/sql/schema.sql:20` `UNIQUE` on `email`                                           | Only enforced by email uniqueness. No IP rate-limiting, device fingerprinting, or phone verification. A user can create unlimited accounts with different emails.                                                                                                                |
| 2.1.9  | Registration free for citizens                  | ✅ Done        | No payment code exists in the citizen registration flow                                                    | —                                                                                                                                                                                                                                                                                |
| 2.1.10 | No purchases or subscriptions for citizens      | ❌ Not Started | `voter_app_backend-master/sql/schema.sql:29` (`premiumUser bit`)                                           | Backend has `premiumUser` flag and `dailyVotes` limit for citizens. **Must:** Remove Premium logic and vote limits (e.g. 5 votes/day) for citizens entirely, as all functions must be free and unrestricted.                                                                     |

---

### 2.2 Identity Verification

| #     | Requirement                                    | Status  | File Reference                                                                                                      | Missing Pieces |
| ----- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- | -------------- |
| 2.2.1 | Verification email sent at end of registration | ✅ Done | `voter_app_backend-master/logic/userAuth.py:69-75` · `votingApp-master/lib/screens/verify_screen.dart`              | —              |
| 2.2.2 | Account activated only after code confirmed    | ✅ Done | `voter_app_backend-master/logic/userAuth.py:80-108` · `voter_app_backend-master/sql/schema.sql:28` (`verified bit`) | —              |
| 2.2.3 | No document verification required              | ✅ Done | Correctly absent from all codebases                                                                                 | —              |

---

### 2.3 Platform Access

| #     | Requirement                  | Status         | File Reference                                                                                                                                                        | Missing Pieces                                                                        |
| ----- | ---------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 2.3.1 | Email + password login       | ✅ Done        | `voter_app_backend-master/logic/userAuth.py:111-160` · `votingApp-master/lib/screens/login_screen.dart`                                                               | —                                                                                     |
| 2.3.2 | Google account login (OAuth) | ❌ Not Started | Not found in any codebase                                                                                                                                             | Need Google OAuth2 integration on the backend + Google Sign-In SDK in the mobile app. |
| 2.3.3 | Apple ID login               | ❌ Not Started | Not found in any codebase                                                                                                                                             | Need Sign in with Apple SDK (iOS) + backend token validation endpoint.                |
| 2.3.4 | Password reset via email     | ✅ Done        | `voter_app_backend-master/logic/userAuth.py:162-245` · `votingApp-master/lib/screens/passwordrequest_screen.dart` · `votingApp-master/lib/screens/passwordReset.dart` | —                                                                                     |

---

## Section 3 — Politician Registration & Access

### 3.1 Political Account Creation

| #     | Requirement                             | Status         | File Reference                                                                        | Missing Pieces                                                                                                                                                                              |
| ----- | --------------------------------------- | -------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.1.1 | Self-registration form for politicians  | ❌ Not Started | Absent from all three codebases                                                       | No `/politician/signup` endpoint, no politician-facing login, no registration screen exists anywhere. Needs an entirely new flow: endpoint, DB table or role flag, and a web/mobile screen. |
| 3.1.2 | Field: First and last name              | ❌ Not Started | Absent                                                                                | Part of missing politician registration (3.1.1).                                                                                                                                            |
| 3.1.3 | Field: Institutional or personal email  | ❌ Not Started | Absent                                                                                | Part of missing politician registration (3.1.1).                                                                                                                                            |
| 3.1.4 | Field: Role held (mayor, MP, etc.)      | ⚠️ In Progress | `voter_app_backend-master/sql/schema.sql:49` (`designation` on admin-created figures) | `designation` exists for admin-created politicians but not for self-registration. Needs a structured role list/enum, not free-text.                                                         |
| 3.1.5 | Field: Organization / institution       | ❌ Not Started | Absent from `publicFigure` schema                                                     | Must add `organization NVARCHAR(200)` column to `publicFigure` table.                                                                                                                       |
| 3.1.6 | Field: Reference territory              | ⚠️ In Progress | `voter_app_backend-master/sql/schema.sql:51` (`cityID` only)                          | Only city-level territory is stored. Province, region, and **national** territory are missing.                                                                                              |
| 3.1.7 | Small participation fee at registration | ❌ Not Started | Absent                                                                                | No Stripe checkout for politician signup. Need a one-time payment gate before account creation.                                                                                             |

---

### 3.2 Profile Verification

| #     | Requirement                                | Status         | File Reference                                           | Missing Pieces                                                                                                                                    |
| ----- | ------------------------------------------ | -------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.2.1 | Profile not activated automatically        | ❌ Not Started | Absent — admin creates politicians as active immediately | Need `isVerified BIT DEFAULT 0` and a `pendingApproval` status in the `publicFigure` table. Citizens should not see unverified profiles.          |
| 3.2.2 | Agora team verifies via official sources   | ❌ Not Started | Absent                                                   | No moderation queue or verification workflow in the admin portal for politician profiles.                                                         |
| 3.2.3 | Verification within 5 working days         | ❌ Not Started | Absent                                                   | No `submittedAt` / `verifiedAt` timestamps, no SLA tracking mechanism.                                                                            |
| 3.2.4 | Verified profiles display checkmark symbol | ❌ Not Started | Absent from `publicFigure` schema and all UIs            | Must add `isVerified BIT` to DB; return it from all public profile endpoints; display a badge in `personDetail_screen.dart` and `vote_card.dart`. |

---

### 3.3 Functions Available to the Politician (Their Own Portal)

| #     | Requirement                                         | Status         | File Reference | Missing Pieces                                                                                                                                                                  |
| ----- | --------------------------------------------------- | -------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.3.1 | Politician can view own approval index in real time | ❌ Not Started | Absent         | No politician-facing login or dashboard exists anywhere in the codebase.                                                                                                        |
| 3.3.2 | Politician dashboard with statistical data          | ❌ Not Started | Absent         | Same — requires a dedicated politician portal (web or mobile).                                                                                                                  |
| 3.3.3 | Politician can subscribe to Premium plan            | ❌ Not Started | Absent         | Current Premium system is for **citizens** (extra daily votes). The spec requires Premium for **politicians** (demographic analytics). The entire concept needs rearchitecting. |

---

## Section 4 — Function 1: Evaluation of Representatives

### 4.1 Representative Search

| #     | Requirement                                           | Status         | File Reference                                                                                                 | Missing Pieces                                                                                                                                                    |
| ----- | ----------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1.1 | Auto-display representatives from user's municipality | ✅ Done        | `voter_app_backend-master/logic/userCore.py:81-107` · `votingApp-master/lib/screens/personList_screen.dart:29` | —                                                                                                                                                                 |
| 4.1.2 | Manual search by name                                 | ✅ Done        | `votingApp-master/lib/screens/personList_screen.dart:122-134`                                                  | —                                                                                                                                                                 |
| 4.1.3 | Manual search by territory                            | ⚠️ In Progress | `votingApp-master/lib/screens/cityList_screen.dart` · `votingApp-master/lib/screens/provinceList_screen.dart`  | City/province browsing exists but no free-text territory search. Cannot search "Sicily" and get all Sicilian politicians. Need a territory-based search endpoint. |

---

### 4.2 Casting a Vote

| #     | Requirement                                     | Status  | File Reference                                                                                            | Missing Pieces |
| ----- | ----------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------- | -------------- |
| 4.2.1 | Yes / No question format                        | ✅ Done | `voter_app_backend-master/sql/procedure.sql:3-54` · `votingApp-master/lib/widgets/vote_card.dart:230-284` | —              |
| 4.2.2 | Vote validity of 7 days                         | ✅ Done | `voter_app_backend-master/sql/triggers.sql:17-22` (`DELETE WHERE voteTime < NOW() - 7 days`)              | —              |
| 4.2.3 | Vote auto-expires after 7 days                  | ✅ Done | `voter_app_backend-master/sql/triggers.sql:17-22` — MySQL EVENT runs daily at 1:05 AM                     | —              |
| 4.2.4 | Citizen must re-vote to keep evaluation active  | ✅ Done | `votingApp-master/lib/screens/expiringVotes_screen.dart` surfaces expiring votes                          | —              |
| 4.2.5 | Approval index reflects current-week votes only | ✅ Done | `publicFigureVotes` pruned by the 7-day EVENT                                                             | —              |

---

### 4.3 Vote Modification

| #     | Requirement                                | Status         | File Reference                                                                                                      | Missing Pieces                                                                                                                                                                                                                                                                                                             |
| ----- | ------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.3.1 | User can change vote before natural expiry | ❌ Not Started | `voter_app_backend-master/sql/procedure.sql:30` returns `-2` on duplicate; mobile shows "vote already exists" error | Backend `addVote` procedure blocks re-voting entirely. No UPDATE path exists. **Must:** add a `modifyVote(userID, figureID, newAnswer)` stored procedure that UPDATEs the existing row; expose a `/user/modifyVoteOnPublicFigure` endpoint; add a UI state in mobile to show current vote selection and allow changing it. |

---

### 4.4 Display of Results

| #     | Requirement                                        | Status  | File Reference                                                                                                | Missing Pieces |
| ----- | -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------- | -------------- |
| 4.4.1 | % Yes and % No out of total active votes           | ✅ Done | `votingApp-master/lib/widgets/pieChart.dart:13` — calculates `(likes / (likes + dislikes) * 100).round()`     | —              |
| 4.4.2 | Total number of active evaluations in current week | ✅ Done | `votingApp-master/lib/screens/personDetail_screen.dart` displays vote count                                   | —              |
| 4.4.3 | Trend graph of approval index over time            | ✅ Done | `votingApp-master/lib/screens/personDetail_screen.dart:552-562` — `fl_animated_linechart`                     | —              |
| 4.4.4 | Green graph for positive, red for negative         | ✅ Done | `votingApp-master/lib/screens/personDetail_screen.dart:552` — uses primary (green) / error (red) theme colors | —              |

---

## Section 5 — Function 2: Public Consultations

### 5.2 Opening a Consultation (Entity Side)

| #     | Requirement                                                      | Status         | File Reference                                                                                     | Missing Pieces                                                                                                                                                                                                                     |
| ----- | ---------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5.2.1 | Entity submits question via institutional reserved area          | ✅ Done        | `AgoraWeb-master/src/views/Question.js:94-108` (admin portal)                                      | —                                                                                                                                                                                                                                  |
| 5.2.2 | Form: subject, question text, territory, duration                | ⚠️ In Progress | `AgoraWeb-master/src/views/Question.js:156-305`                                                    | Form has question text, end date, province, and cities. Missing: a **start/opening date** field and a separate "subject" field distinct from question text.                                                                        |
| 5.2.3 | Submission goes to editorial team for approval before publishing | ❌ Not Started | `voter_app_backend-master/logic/adminCore.py:100-133` creates question as `isActive=1` immediately | No approval queue. Questions publish instantly. **Must:** add `status ENUM('pending','approved','rejected')` to `questionPoll` table; create admin approval/rejection endpoints; gate citizen visibility on `status = 'approved'`. |
| 5.2.4 | Editorial team reviews for legal compliance                      | ❌ Not Started | Absent                                                                                             | No review workflow UI in the admin portal.                                                                                                                                                                                         |
| 5.2.5 | Opening and closing dates established                            | ⚠️ In Progress | `endDate` stored — `voter_app_backend-master/logic/adminCore.py:109`                               | No `startDate` / `openDate` field. Must add to `questionPoll` table and the admin creation form.                                                                                                                                   |
| 5.2.6 | Non-compliant questions returned with modification notes         | ❌ Not Started | Absent                                                                                             | Need a `rejectionReason TEXT` field and a mechanism to notify the submitting entity.                                                                                                                                               |

---

### 5.3 Citizen Participation

| #     | Requirement                                                      | Status         | File Reference                                                                                                                       | Missing Pieces                                                                                             |
| ----- | ---------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| 5.3.1 | Push notification when consultation opens in user's municipality | ❌ Not Started | Absent entirely                                                                                                                      | No FCM/APNs integration in mobile. No device token table in DB. No trigger on consultation activation.     |
| 5.3.2 | In-app notification for new consultation                         | ❌ Not Started | Absent                                                                                                                               | No notification inbox or bell icon in mobile app.                                                          |
| 5.3.3 | Access via Consultations section                                 | ✅ Done        | `votingApp-master/lib/screens/questionsList_screen.dart`                                                                             | —                                                                                                          |
| 5.3.4 | Read official question                                           | ✅ Done        | `votingApp-master/lib/screens/question_screen.dart:242`                                                                              | —                                                                                                          |
| 5.3.5 | Cast vote on consultation                                        | ✅ Done        | `voter_app_backend-master/logic/userCore.py:216-250` · `votingApp-master/lib/screens/question_screen.dart:78-131`                    | —                                                                                                          |
| 5.3.6 | Each citizen votes only once per consultation                    | ✅ Done        | `voter_app_backend-master/sql/procedure.sql:96-120` — PK `(userID, questionPollID)` enforces uniqueness                              | —                                                                                                          |
| 5.3.7 | Vote cannot be modified once confirmed                           | ✅ Done        | `voter_app_backend-master/sql/procedure.sql:108` returns `-2`; `votingApp-master/lib/screens/question_screen.dart:95-96` shows error | —                                                                                                          |
| 5.3.8 | Explicit confirmation before casting vote                        | ❌ Not Started | `votingApp-master/lib/screens/question_screen.dart`                                                                                  | Mobile app directly casts vote without a secondary "Confirm participation" step as required by the manual. |

---

### 5.4 Closing and Transmission of Results

| #     | Requirement                                               | Status         | File Reference                                                       | Missing Pieces                                                                                                                                                                 |
| ----- | --------------------------------------------------------- | -------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 5.4.1 | Auto-generate aggregated report at close                  | ❌ Not Started | Absent                                                               | No scheduled job or trigger fires when `endDate` passes to generate a result document. Need a cron/MySQL event that creates an aggregated result record on consultation close. |
| 5.4.2 | Transmit results to promoting entity in structured format | ❌ Not Started | Absent                                                               | No email or API delivery mechanism for results. Need an export endpoint (JSON / CSV) and a delivery mechanism to the entity's registered contact.                              |
| 5.4.3 | Results made public on platform after close               | ⚠️ In Progress | `AgoraWeb-master/src/views/QuestionStat.js` — admin can view results | Citizens cannot see published results after a consultation closes in the mobile app. A public results screen post-close is not implemented.                                    |

---

## Section 6 — Function 3: Thematic Surveys

### 6.1 Eligibility and Scope

| #     | Requirement                                                       | Status         | File Reference       | Missing Pieces                                                                                                |
| ----- | ----------------------------------------------------------------- | -------------- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| 6.1.1 | Open to all registered adult citizens, regardless of municipality | ⚠️ In Progress | Backend check needed | Must verify that survey retrieval endpoints do not filter by user's `cityID`, ensuring national availability. |

### 6.2 Available Topics and Rating Scale

| #     | Requirement                                                                                                                    | Status         | File Reference                                                                                                                 | Missing Pieces                                                                                                                                                                                                                                                                                          |
| ----- | ------------------------------------------------------------------------------------------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6.2.1 | 10 defined thematic areas (roads, transport, safety, greenery, waste, lighting, social services, school, healthcare, commerce) | ❌ Not Started | Absent from schema and mobile                                                                                                  | No `category` or `topic` concept exists in the `surveys` table or mobile UI. Surveys are free-text with no taxonomy. **Must:** create a `surveyTopic` table with the 10 categories; add `topicID FK` to `surveys`; add topic selector to admin portal and mobile filter.                                |
| 6.2.2 | 1-to-5 rating scale per topic                                                                                                  | ❌ Not Started | `voter_app_backend-master/sql/schema.sql:162` (`answer bit`) · `votingApp-master/lib/screens/survey_screen.dart` (Yes/No only) | Entire voting model is binary (`bit`). **Must:** change `answer` to `TINYINT(1) CHECK (answer BETWEEN 1 AND 5)`; update `voteSurvey` stored procedure; update mobile UI from Yes/No buttons to a 1-5 slider or star selector; update results aggregation to average score rather than true/false count. |
| 6.2.3 | Aggregated results broken down by municipality and region                                                                      | ⚠️ In Progress | `voter_app_backend-master/logic/adminCore.py:222-251` supports city filtering                                                  | No citizen-facing breakdown by municipality/region in mobile. No region-level aggregation endpoint.                                                                                                                                                                                                     |

---

### 6.3 Participation Flow

| #     | Requirement                                                    | Status         | File Reference                                               | Missing Pieces                                                 |
| ----- | -------------------------------------------------------------- | -------------- | ------------------------------------------------------------ | -------------------------------------------------------------- |
| 6.3.1 | Select topic from main screen                                  | ❌ Not Started | No topic navigation                                          | Blocked by missing topic taxonomy (6.2.1).                     |
| 6.3.2 | Score input 1–5                                                | ❌ Not Started | `votingApp-master/lib/screens/survey_screen.dart` has Yes/No | Blocked by missing rating scale (6.2.2).                       |
| 6.3.3 | Aggregated results publicly visible by region and municipality | ❌ Not Started | Absent from mobile UI                                        | Need a public-facing results screen with geographic breakdown. |

---

## Section 7 — Public Profile of the Politician

| #     | Requirement                                                  | Status         | File Reference                                                                                                    | Missing Pieces                                                                                                                                     |
| ----- | ------------------------------------------------------------ | -------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7.1.1 | First and last name                                          | ✅ Done        | `voter_app_backend-master/sql/schema.sql:47` (`PFname`) · `votingApp-master/lib/screens/personDetail_screen.dart` | —                                                                                                                                                  |
| 7.1.2 | Role held                                                    | ✅ Done        | `voter_app_backend-master/sql/schema.sql:49` (`designation`)                                                      | —                                                                                                                                                  |
| 7.1.3 | Organization / institution of affiliation                    | ❌ Not Started | Absent from `publicFigure` table                                                                                  | Add `organization NVARCHAR(200)` column; expose in all profile endpoints; display in `personDetail_screen.dart`.                                   |
| 7.1.4 | Reference territory                                          | ⚠️ In Progress | `voter_app_backend-master/sql/schema.sql:51` (`cityID` only)                                                      | Province and region are not shown. Must resolve `city → province → region` chain and display all three on the profile.                             |
| 7.1.5 | Verification checkmark (if verified)                         | ❌ Not Started | Absent from schema and all UIs                                                                                    | Add `isVerified BIT DEFAULT 0` to `publicFigure`; return in `/user/getPublicFigureDetail`; display a verified badge in `personDetail_screen.dart`. |
| 7.1.6 | Current approval index (% Yes / No, active week only)        | ✅ Done        | `votingApp-master/lib/widgets/pieChart.dart`                                                                      | —                                                                                                                                                  |
| 7.1.7 | Number of active evaluations                                 | ✅ Done        | Returned by `getPublicFigureVotes` endpoint                                                                       | —                                                                                                                                                  |
| 7.1.8 | Trend graph of approval index over time                      | ✅ Done        | `votingApp-master/lib/screens/personDetail_screen.dart:552-562`                                                   | —                                                                                                                                                  |
| 7.2.1 | Profile data updated in real time                            | ✅ Done        | Data fetched on demand from backend                                                                               | —                                                                                                                                                  |
| 7.2.2 | Approval index auto-updates with new votes and expired votes | ✅ Done        | MySQL EVENT handles expiry; API returns live counts                                                               | —                                                                                                                                                  |

---

## Section 8 — Premium Dashboard for Politicians

> **Critical architectural gap:** The current Premium system is designed for **citizens** (30 daily votes vs. 5). The specification requires Premium for **politicians** (access to demographic analytics). These are entirely separate features — the citizen Premium system cannot be repurposed.

| #     | Requirement                                                | Status         | File Reference                                                                                                           | Missing Pieces                                                                                                                                                                        |
| ----- | ---------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 8.1.1 | Premium plan available exclusively to verified politicians | ❌ Not Started | `votingApp-master/lib/screens/pricing.dart` is citizen-facing                                                            | Requires politician authentication system (Section 3) first, then a separate Premium subscription flow for politicians.                                                               |
| 8.2.1 | Age group distribution of received votes                   | ⚠️ In Progress | `voter_app_backend-master/logic/adminCore.py:222-286` — `filteredPublicFigureVotes` accepts `minAge`/`maxAge`            | Backend filtering logic exists but no politician-accessible dashboard exposes it. Admin portal has the filter UI (`AgoraWeb-master/src/views/Index.js:679-732`) but it is admin-only. |
| 8.2.2 | Gender distribution of received votes                      | ⚠️ In Progress | `voter_app_backend-master/logic/adminCore.py:287-335` — `filterGender` param supported                                   | Same as 8.2.1 — backend ready, no politician-facing endpoint or UI.                                                                                                                   |
| 8.2.3 | Geographic distribution map by municipality/province       | ❌ Not Started | Absent                                                                                                                   | No map widget in any codebase. Need a choropleth or pin-map component in the politician dashboard.                                                                                    |
| 8.2.4 | Weekly and monthly historical trend graph                  | ⚠️ In Progress | `voter_app_backend-master/sql/views.sql` stores daily vote totals · `voter_app_backend-master/logic/userCore.py:310-333` | Vote data stored daily but no weekly/monthly aggregation endpoint. Need `GROUP BY WEEK / MONTH` queries and a dedicated API endpoint.                                                 |
| 8.2.5 | CSV data export                                            | ❌ Not Started | Absent                                                                                                                   | No export endpoint anywhere in the backend.                                                                                                                                           |
| 8.2.6 | PDF data export                                            | ❌ Not Started | Absent                                                                                                                   | No PDF generation library or endpoint.                                                                                                                                                |
| 8.2.7 | All Premium data aggregated and anonymous                  | ⚠️ In Progress | Demographic filters group by answer, not individual user                                                                 | No formal anonymization guarantee or minimum-group-size threshold. Must suppress demographic buckets with fewer than N voters (e.g., < 5) to prevent re-identification.               |
| 8.3.1 | Politician activates Premium from their reserved area      | ❌ Not Started | Absent                                                                                                                   | No politician portal exists. Blocked by Section 3.                                                                                                                                    |

---

## Section 9 — Notifications and Updates

### 9.1 Citizen Notifications

| #     | Requirement                                                            | Status         | File Reference                                                                       | Missing Pieces                                                                                                        |
| ----- | ---------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| 9.1.1 | Push notification — new consultation opens in user's municipality      | ❌ Not Started | Absent                                                                               | No FCM/APNs integration. No device token storage table in DB. No trigger fires on consultation activation.            |
| 9.1.2 | Weekly reminder to renew expiring evaluations                          | ⚠️ In Progress | `votingApp-master/lib/screens/expiringVotes_screen.dart` shows expiring votes in-app | User must open the app to see this. No scheduled push notification is sent. Need a weekly cron job to push reminders. |
| 9.1.3 | Notification when results of a participated consultation are published | ❌ Not Started | Absent                                                                               | Requires push infrastructure + tracking which users participated in which consultation.                               |

---

### 9.2 Politician Notifications

| #     | Requirement                                          | Status         | File Reference | Missing Pieces                                                                      |
| ----- | ---------------------------------------------------- | -------------- | -------------- | ----------------------------------------------------------------------------------- |
| 9.2.1 | Notification on significant approval index variation | ❌ Not Started | Absent         | Requires politician accounts (Section 3) and a threshold-monitoring background job. |
| 9.2.2 | Notification on reaching evaluation count thresholds | ❌ Not Started | Absent         | Same — requires politician accounts.                                                |
| 9.2.3 | Notification on Premium subscription expiry/renewal  | ❌ Not Started | Absent         | No politician Premium system yet (Section 8).                                       |

---

### 9.3 Notification Preferences

| #     | Requirement                                                   | Status         | File Reference | Missing Pieces                                                                                                                                  |
| ----- | ------------------------------------------------------------- | -------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 9.3.1 | User customizes push / email / disabled per notification type | ❌ Not Started | Absent         | No notification settings screen in mobile. No `notificationPreferences` table in DB. Need preference storage and enforcement in delivery logic. |

---

## Section 10 — Validation and Moderation

| #      | Requirement                                                         | Status         | File Reference                                                                                  | Missing Pieces                                                                                                                             |
| ------ | ------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 10.1.1 | All politician profiles verified before going public                | ❌ Not Started | `voter_app_backend-master/logic/adminCore.py:64-99` — creates politicians as active immediately | No pending/approval gate. Must add `isVerified BIT DEFAULT 0` and only return profiles where `isVerified = 1` to citizen-facing endpoints. |
| 10.1.2 | Cross-checking with official sources (team process)                 | ❌ Not Started | Absent                                                                                          | No workflow support: no checklist, no external link lookup, no approval record.                                                            |
| 10.1.3 | Verified profiles display checkmark                                 | ❌ Not Started | Absent                                                                                          | See Section 7.1.5.                                                                                                                         |
| 10.2.1 | Editorial review of consultation questions before publication       | ❌ Not Started | Absent                                                                                          | See Section 5.2.3.                                                                                                                         |
| 10.2.2 | Right to reject or request modifications on non-compliant questions | ❌ Not Started | Absent                                                                                          | No rejection endpoint or return-to-entity mechanism. See Section 5.2.6.                                                                    |
| 10.3.1 | Anomaly detection for non-authentic behavior (fake accounts)        | ❌ Not Started | Absent                                                                                          | No rate-limiting on signup beyond email uniqueness, no behavioral analysis, no flagging logic.                                             |
| 10.3.2 | Detection of mass fake-account creation                             | ❌ Not Started | Absent                                                                                          | No IP logging, device fingerprinting, or velocity checks.                                                                                  |
| 10.3.3 | Suspicious accounts suspended; associated votes cancelled           | ❌ Not Started | Absent                                                                                          | No `isSuspended BIT` field on `users` table. No cascading vote invalidation logic.                                                         |

---

## Section 11 — Privacy and Data Management

### 11.1 General Principles

| #      | Requirement                           | Status  | File Reference                                            | Missing Pieces                                    |
| ------ | ------------------------------------- | ------- | --------------------------------------------------------- | ------------------------------------------------- |
| 11.1.1 | User data never sold to third parties | ✅ Done | Stated in `AgoraWeb-master/src/views/examples/privacy.js` | No functional enforcement required beyond policy. |
| 11.1.2 | Data not used for advertising         | ✅ Done | Policy only                                               | —                                                 |

---

### 11.2 Aggregated and Anonymous Data

| #      | Requirement                                               | Status         | File Reference                                          | Missing Pieces                                                                                                                                                                     |
| ------ | --------------------------------------------------------- | -------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 11.2.1 | All public data exclusively in aggregated form            | ⚠️ In Progress | Vote counts returned as totals                          | Individual votes are protected by JWT auth, but small demographic groups could expose identities. Need a minimum-anonymity threshold: suppress results where group size < N users. |
| 11.2.2 | Premium demographic data cannot identify individual users | ⚠️ In Progress | Filtered results group by `answer` + demographic bucket | No k-anonymity enforcement. Must add a server-side guard: if a demographic bucket has fewer than (e.g.) 5 voters, suppress or merge it before returning data.                      |

---

### 11.3 User Rights (GDPR Article 17 / 20)

| #      | Requirement                                      | Status         | File Reference                                                                                                                       | Missing Pieces                                                                                                                                                                                                      |
| ------ | ------------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 11.3.1 | Right to access own personal data                | ❌ Not Started | Absent                                                                                                                               | No `/user/exportMyData` endpoint.                                                                                                                                                                                   |
| 11.3.2 | Right to correct inaccurate data                 | ✅ Done        | `voter_app_backend-master/logic/userCore.py:775-806` `/user/changeDetails` · `votingApp-master/lib/screens/edit_profile_screen.dart` | —                                                                                                                                                                                                                   |
| 11.3.3 | Right to delete account and all associated data  | ❌ Not Started | Absent                                                                                                                               | No `/user/deleteAccount` endpoint. No cascade-delete logic in DB (votes, favourites, complaints are linked by FK). Must add `ON DELETE CASCADE` on all FK references from `users`, then expose a deletion endpoint. |
| 11.3.4 | Right to object to statistical processing        | ❌ Not Started | Absent                                                                                                                               | No opt-out flag. Need `optOutStats BIT DEFAULT 0` on `users` table and enforcement in all analytics queries.                                                                                                        |
| 11.3.5 | Right to export personal data in readable format | ❌ Not Started | Absent                                                                                                                               | No data export endpoint. Need a JSON/CSV dump of user profile, votes cast, consultations participated in, and survey responses.                                                                                     |
| 11.3.6 | Contact email for GDPR requests                  | ✅ Done        | `AgoraWeb-master/src/views/examples/privacy.js:62` — `agorapp.info@gmail.com`                                                        | —                                                                                                                                                                                                                   |

---

### 11.4 GDPR Compliance

| #      | Requirement                                    | Status         | File Reference                                                       | Missing Pieces                                                                                                                                        |
| ------ | ---------------------------------------------- | -------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 11.4.1 | Explicit user consent obtained at registration | ❌ Not Started | Absent from `votingApp-master/lib/screens/signup_screen.dart`        | No Terms of Service / Privacy Policy acceptance checkbox on the signup screen. Must add a `consentGiven BIT` field stored with a timestamp in the DB. |
| 11.4.2 | Compliant with GDPR — Regulation EU 2016/679   | ⚠️ In Progress | `AgoraWeb-master/src/views/examples/privacy.js` — policy text exists | Policy document exists but functional gaps (no deletion endpoint, no data export, no consent checkbox) mean the platform is **not yet compliant**.    |

---

## Critical Security Issues (Blocking Production Deployment)

These issues were identified during the audit and must be resolved before any production release.

| #   | Issue                                                         | Severity    | File Reference                                                                                                |
| --- | ------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| S-1 | JWT secret hardcoded as `'secret'`                            | 🔴 Critical | `voter_app_backend-master/main.py:28`                                                                         |
| S-2 | AWS, Stripe, and SMTP credentials hardcoded in source code    | 🔴 Critical | `voter_app_backend-master/main.py`, `logic/adminCore.py`, `logic/userCore.py` — move to environment variables |
| S-3 | SQL injection via `.format()` string interpolation in queries | 🔴 Critical | `voter_app_backend-master/logic/userAuth.py:58` · `logic/userCore.py:201` — use parameterized queries         |
| S-4 | `surveryID` typo in `surveyVotes` table column                | 🟡 Medium   | `voter_app_backend-master/sql/schema.sql:162` — will break FK joins if corrected without migration            |
| S-5 | `resetDailyVotes` resets to 250, not 5 (free user limit)      | 🟡 Medium   | `voter_app_backend-master/sql/procedure.sql:162` — contradicts spec of 5 votes/day for free users             |

---

## Summary Scorecard

| Section                              | ✅ Done | ⚠️ In Progress | ❌ Not Started | Total   |
| ------------------------------------ | ------- | -------------- | -------------- | ------- |
| 2 — Citizen Registration & Access    | 9       | 4              | 2              | 15      |
| 3 — Politician Registration & Access | 0       | 2              | 9              | 11      |
| 4 — Evaluation / Voting              | 8       | 2              | 1              | 11      |
| 5 — Public Consultations             | 5       | 2              | 6              | 13      |
| 6 — Thematic Surveys                 | 0       | 1              | 5              | 6       |
| 7 — Politician Public Profile        | 7       | 2              | 3              | 12      |
| 8 — Premium Dashboard                | 0       | 3              | 5              | 8       |
| 9 — Notifications                    | 0       | 1              | 7              | 8       |
| 10 — Moderation & Validation         | 0       | 0              | 8              | 8       |
| 11 — Privacy & GDPR                  | 4       | 3              | 5              | 12      |
| **Total**                            | **33**  | **20**         | **51**         | **104** |

**Overall completion: ~32% (33/104 requirements fully done)**

---

## Biggest Structural Gap

The specification envisions a **politician-as-a-user** model: politicians self-register, pay a fee, log in, view their own analytics, and subscribe to Premium for demographic data. Currently, politicians are only **data records** managed by an admin — they have no accounts, no login, and no portal. This entire subsystem (politician auth, verification workflow, Premium analytics portal) does not exist and is a **prerequisite for approximately 30% of all other requirements** in Sections 3, 8, 9.2, and parts of Section 7.

---

_Agora · agoraapp.info@gmail.com · This document is confidential and intended for the development team._
