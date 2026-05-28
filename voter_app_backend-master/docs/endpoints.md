# Voter app backend — HTTP API reference

Generated from `voter_app_backend-master` Flask-RESTful resources (`logic/*.py`, `main.py`).  
**Production base URL (mobile app):** `https://myadminapp.xyz`  
**Local:** `http://127.0.0.1:5000` (default `python main.py`)

---

## Conventions

| Topic | Behavior |
|--------|-----------|
| **HTTP methods** | Every resource below uses **`POST`** only (including reads). Exception: Stripe **`POST /webhook`**. |
| **Request body** | Almost all handlers use **`request.form`** — send **`application/x-www-form-urlencoded`** or **`multipart/form-data`**, not JSON, unless you add JSON parsing on the server. |
| **Citizen JWT** | After `POST /auth/login`, send **`Authorization: Bearer <token>`** on `/user/*` routes. Token is HS256 with payload `{"userID": <int>}` (signed with server secret). |
| **Admin JWT** | After `POST /admin/login`, send **`Authorization: Bearer <token>`** on `/admin/*` routes. Payload includes `{"adminToken": true}`. |
| **Errors** | Many endpoints return JSON like `{ "error": "..." }` or `{ "error": "SQL query fail", "exception": "..." }` with 4xx/5xx. |

---

## 1. Public & citizen auth (`/auth/*`)

No `Authorization` header required.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/signup` | Register a new user; hashes password, stores verification code, sends email with `vCode`. |
| POST | `/auth/verify` | Mark user verified when `email` + `vCode` match the row (success when `rows affected` is 1). |
| POST | `/auth/login` | Email + password login; returns JWT and profile fields if user is verified. |
| POST | `/auth/requestReset` | Look up email, set new `vCode`, email reset code to user. |
| POST | `/auth/resetPassword` | Set new password when `email`, `vCode`, and `password` match the stored code. |

---

## 2. Integrations

| Method | Path | Description |
|--------|------|-------------|
| POST | `/webhook` | Stripe webhook: raw body + `Stripe-Signature`; verifies event and may enqueue RQ job on `checkout.session.completed`. |

---

## 3. Admin auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/admin/login` | Admin email + password; returns admin JWT and display name on success. |

---

## 4. Admin API (`/admin/*`)

All require **`Authorization: Bearer <admin_token>`** (from `/admin/login`).

| Method | Path | Description |
|--------|------|-------------|
| POST | `/admin/addFigure` | Create public figure (name, base64 picture, designation, city); uploads image to S3 and updates URL. |
| POST | `/admin/addQuestion` | Create consultation (question) with cities, dates, visibility flags, details. |
| POST | `/admin/getUserCount` | Returns counts of users grouped by `verified` status. |
| POST | `/admin/getPublicFigures` | List all public figures (`figureID`, `PFname`). |
| POST | `/admin/getQuestions` | List all question polls with metadata. |
| POST | `/admin/getPublicFigureDetail` | Vote history + figure row for one `pfID`. |
| POST | `/admin/getPublicFigureDetailFiltered` | Filtered vote stats for a figure (demographics / cities). |
| POST | `/admin/getQuestionCities` | Question metadata plus comma-separated city IDs for one `qID`. |
| POST | `/admin/questionVotesFiltered` | Filtered vote breakdown for a question (`qID`, age/gender/city filters). |
| POST | `/admin/getSuggestions` | List all citizen figure suggestions. |
| POST | `/admin/deleteSuggestion` | Delete suggestion by `sID`. |
| POST | `/admin/deletePublicFigure` | Delete public figure by `pfID`. |
| POST | `/admin/deleteQuestion` | Delete question poll by `qID`. |
| POST | `/admin/getComplaints` | List complaints joined with public figure info. |
| POST | `/admin/deleteComplaint` | Delete complaint by `cID`. |
| POST | `/admin/editFigure` | Update figure name, picture (base64 or URL), designation, city. |
| POST | `/admin/mostLikedDisliked` | Top-N liked and top-N disliked figures (`limit`). |
| POST | `/admin/addSurvey` | Create a survey (text, end date, visibility flags, details). |
| POST | `/admin/getSurveys` | List surveys with aggregated yes/no vote counts. |
| POST | `/admin/deleteSurvey` | Delete survey by `sID`. |
| POST | `/admin/getSurveysFiltered` | One survey’s counts filtered by age/gender. |

---

## 5. Citizen / mobile API (`/user/*`)

All require **`Authorization: Bearer <user_token>`** (from `/auth/login`), except where noted internally (middleware `token_required`).

| Method | Path | Description |
|--------|------|-------------|
| POST | `/user/getPublicFigures` | Browseable figures with current user’s like/dislike/golden state (`userID`); plural URL despite class name `getPublicFigure`. |
| POST | `/user/voteOnPublicFigure` | Cast like/dislike (and optional golden vote) on a figure; returns remaining votes or error codes. |
| POST | `/user/getAllQuestions` | Questions available to the user’s city with their vote state (`userID`). |
| POST | `/user/getQuestionByCity` | Active questions for a given `cityID`. |
| POST | `/user/voteOnQuestion` | One-time yes/no vote on a consultation question. |
| POST | `/user/getPublicFigureVotes` | Aggregated like/dislike counts for one `figureID`. |
| POST | `/user/getQuestionVotes` | Aggregated vote counts for one `qID`. |
| POST | `/user/getPublicFigureTrend` | Time series vote history for charts for one `figureID`. |
| POST | `/user/suggestFigure` | Submit a suggested new figure (name, image, designation, `cityID`). |
| POST | `/user/addComplaint` | File a complaint on a figure (`figureID`, `userID`, `cText`). |
| POST | `/user/getDBstats` | Dashboard-style counts for a city (`cityID`) and global figures/votes. |
| POST | `/user/questionsInCityCount` | Per-city count of questions linked via `questionPollLocations`. |
| POST | `/user/addFavouritePublicFigure` | Add figure to user favourites (`pfID`, `userID`). |
| POST | `/user/removeFavouritePublicFigure` | Remove favourite (`pfID`, `userID`). |
| POST | `/user/getFavPublicFigure` | List favourite figures with vote state for `userID`. |
| POST | `/user/mostGoldenLikes` | Figure with the most golden votes (leaderboard-style). |
| POST | `/user/mostLikedDisliked` | Top liked + top disliked lists (`limit`), same idea as admin variant. |
| POST | `/user/likesDislikesRanking` | Like-rank and dislike-rank position for one `pfID`. |
| POST | `/user/getNotvotedThisWeek` | Figures the user has not revoted this week (weekly reset logic). |
| POST | `/user/getPublicFigure` | Single-figure row by `pfID` (singular path; implemented by `getPublicFigureDetail` in code). |
| POST | `/user/getVotedThisWeekPublicFigure` | Figures the user **has** voted on this week. |
| POST | `/user/changeDetails` | Update profile (`uName`, `email`, `gender`, `cID`, `age`) for matching email. |
| POST | `/user/getSurveys` | Surveys with `responseType`, topic fields, user answer, and aggregates (scale avg / binary counts). |
| POST | `/user/getSurveyResults` | Per-survey breakdown: `national`, `region` (province), `municipality` (city). Respects visibility flags; buckets below `SURVEY_MIN_BUCKET_SIZE` (default 5) return `hidden: true`. |
| POST | `/user/voteOnSurvey` | Submit or update response: scale types use `rating` (1–5); binary uses `vote` (0\|1) or omit for don't know. Upserts one row per user per survey. |
| POST | `/user/getSubscriptions` | Active premium subscription row for `userID`, if any. |
| POST | `/user/cancelSubscription` | Cancel Stripe subscription and mark DB row canceled (`userID`, `subscriptionID`); **also** checks JWT `userID` matches `userID` form field. |

---

## 6. Quick test (curl) — login then call user API

Replace host, email, password, and use returned `token` and `userID`.

```bash
# Login
curl -s -X POST "https://myadminapp.xyz/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "email=YOU@example.com" \
  --data-urlencode "pass=YOUR_PASSWORD"

# Example protected call (figures list)
curl -s -X POST "https://myadminapp.xyz/user/getPublicFigures" \
  -H "Authorization: Bearer YOUR_JWT_HERE" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "userID=123"
```

---

## 7. Known quirks (migration / testing)

- **`/user/getNotvotedThisWeek`** — reads **`userID`** from the form (same as other user routes); the handler stores it in a variable named `pfID` but the SQL filters on `userID`, so send **`userID=<numeric user id>`**, not `pfID`.
- **`/user/getPublicFigures`** vs **`/user/getPublicFigure`** — plural URL returns the **list**; singular URL returns **one figure** by `pfID` (class names in code are swapped vs intuitive naming).

---

## 8. Source map (for deeper field-level docs)

| File | Routes |
|------|--------|
| `logic/userAuth.py` | `/auth/*` |
| `logic/adminAuth.py` | `/admin/login` |
| `logic/adminCore.py` | `/admin/*` |
| `logic/userCore.py` | `/user/*` |
| `main.py` | `/webhook` |

For exact **form field names** per endpoint, search the matching `class …(Resource)` `post(self)` in those files.
