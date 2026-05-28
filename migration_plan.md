# Executive Summary

This plan outlines the complete resurrection and modernization of the 6-year-old Agora Flutter/React codebase into a modern, high-performance React Native (mobile) and React (web) ecosystem. Based on our codebase review, the original app relies on a central custom REST API (`https://myadminapp.xyz`) without Firebase/Supabase, utilizing basic JWT-like token authentication and `shared_preferences`/`localStorage` for state. The 5-week strategy focuses on rebuilding the mobile app using React Native (Expo) in Weeks 1-4, introducing modern UI/UX with Tailwind (NativeWind), and establishing a secure, scalable architecture for new features like national-level voting and end-to-end encrypted anonymous votes. Week 5 is dedicated to rigorous testing, web deployment, and App Store / Play Store publishing.

# Codebase Review Summary

### Key Findings
*   **Architecture & State:** 
    *   **Mobile (Flutter):** Relies on the `provider` package for state management (e.g., [auth.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/providers/auth.dart)), HTTP requests via the `http` package, and `shared_preferences` for token/user data persistence. Routing is standard Flutter named routes.
    *   **Web (React):** Built on an older React version (16.12.0) using class components, `react-router-dom` v5, and a custom [Auth.js](file:///c:/Users/jamal/Downloads/AgoraWeb-master/AgoraWeb-master/src/Provider/Auth.js) provider relying on `localStorage`. It uses Reactstrap and the Argon Dashboard template for UI.
*   **Backend Connection:** Both apps interact with a central custom API (`https://myadminapp.xyz`). There is no direct Firebase or Supabase integration. The backend handles logic for Auth, Questions, Profiles, and Voting.
*   **Existing Features:** Authentication (Login/Signup/Verify/Reset), Categories, Survey/Question Listing, Details (Pie chart visualization), Voting (Yes/No), Trending, User Profile, and Premium Subscriptions (pricing).
*   **Security & Anonymity (Current State):** The current voting flow (`/user/voteOnQuestion`) sends `questionID`, `userID`, and [vote](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/question_screen.dart#78-132). This means the backend explicitly ties a user's ID to their vote, which lacks true anonymity. 

# Feature Mapping Table

| Existing Feature (Flutter / Legacy React) | New Implementation (React Native / Modern React) | Libraries / Stack Used |
| :--- | :--- | :--- |
| **State Management** (Flutter `provider`) | **Zustand** or **Redux Toolkit** | `zustand` (Lightweight, perfect for auth/user state) |
| **API Client** (Flutter `http` / JS [fetch](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/question_screen.dart#133-161)) | **Axios** + **React Query** (TanStack Query) | `axios`, `@tanstack/react-query` (Caching, auto-refetch) |
| **Routing** (Flutter Navigator / RRv5) | **Expo Router** (Mobile) / **React Router v6** (Web) | `expo-router` / `react-router-dom` |
| **Local Storage** (`shared_preferences`) | **MMKV** (Mobile) / **Zustand Persist** (Web) | `react-native-mmkv` (Extremely fast, sync) |
| **UI Styling** (Material/Cupertino / Reactstrap) | **Tailwind CSS** | `nativewind` (Mobile) / `tailwindcss` + `shadcn/ui` (Web) |
| **Charts** (`fl_animated_linechart`, `react-chartjs-2`) | **Victory Native** / **Recharts** (Web) | `victory-native` / `recharts` |
| **Voting Flow** (Send `userID` + [vote](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/question_screen.dart#78-132)) | **Encrypted Voting Flow** (Zero-Knowledge / Blind Sig) | `react-native-quick-crypto` / Blind Signatures API |
| **Icons** (Cupertino / FontAwesome) | **Lucide Icons** | `lucide-react-native` / `lucide-react` |

# Detailed 5-Week Plan

This timeline is highly actionable for a solo developer heavily utilizing Cursor for conversion and scaffolding.

### Week 1: Foundation, Auth & Navigation (Mobile First)
*   **Goals:** Setup the React Native Expo ecosystem, establish routing, port over authentication, and build the foundation.
*   **Key Tasks:**
    *   **Day 1-2:** Scaffolding. Initialize `create-expo-app` with TypeScript, Expo Router, and NativeWind (Tailwind). Set up Axios instance and Zustand store for auth.
    *   **Day 3-4:** Convert [login_screen.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/login_screen.dart), [signup_screen.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/signup_screen.dart), and [verify_screen.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/verify_screen.dart). Write Cursor prompts to translate Flutter UI to React Native Tailwind views.
    *   **Day 5:** Rebuild [auth.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/providers/auth.dart) provider logic in Zustand and connect `/auth/login`, `/auth/signup`, `/auth/verify` endpoints.
*   **Cursor Prompt Example:**
    > "Convert the attached Flutter [login_screen.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/login_screen.dart) to a React Native functional component using Expo Router and NativeWind (Tailwind CSS). Use `react-hook-form` for validation instead of Flutter's Form widget."
*   **Deliverables:** Working mobile shell, functional login/signup flow, persisted auth token via MMKV.

### Week 2: Core Voting Flow & UI Modernization
*   **Goals:** Port all main screens (Questions List, Categories, Trends) and the core voting mechanism.
*   **Key Tasks:**
    *   **Day 1-2:** Recreate Dashboard, Categories ([categories_screen.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/categories_screen.dart)), and Question List ([questionsList_screen.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/questionsList_screen.dart)). Use React Query to fetch data from the legacy backend APIs.
    *   **Day 3-4:** Convert [question_screen.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/question_screen.dart). Implement the Yes/No voting logic, handling API responses (`vote already exists`, etc). Add `victory-native` for the pie charts.
    *   **Day 5:** Port User Profile, Settings, and Favourites. Polish the UI with modern micro-animations (using `react-native-reanimated`).
*   **Cursor Prompt Example:**
    > "Review this Flutter [question_screen.dart](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/question_screen.dart). Convert the UI to React Native with NativeWind. Extract the [vote()](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/question_screen.dart#78-132) API call into a custom TanStack React Query mutation. Use `lucide-react-native` for the thumbs up/down icons."
*   **Deliverables:** Users can browse questions, view statistics (charts), and cast basic votes.

### Week 3: Advanced Features & Anonymity Overhaul (Mobile)
*   **Goals:** Implement National-level voting support and transition to a secure, end-to-end encrypted anonymous voting architecture.
*   **Key Tasks:**
    *   **Day 1-2 (National Voting):** Expand the UI to support multi-region/national filters. Ensure React Query handles caching efficiently for large data sets. (Requires backend update to distinguish national polls).
    *   **Day 3-5 (Encryption & Anonymity):**
        *   Rearchitect the voting payload. Instead of sending `userID`, implement a **Blind Signature** or **Token-based Anonymization** layer.
        *   Integrate `react-native-quick-crypto` for client-side hashing/encryption.
        *   The mobile app requests a signed voting token from the backend, then submits the vote payload *anonymously* using that token, dissociating the vote from the user identity.
*   **Cursor Prompt Example:**
    > "I need to implement client-side encryption for an anonymous voting payload in React Native. Using `react-native-quick-crypto`, generate a secure hash of the user's vote combined with a server-provided blind token before submitting to the API."
*   **Deliverables:** Enhanced scalable polling UI and a fundamentally secure, anonymized voting integration.

### Week 4: Web App Resurrection & Convergence
*   **Goals:** Rebuild the outdated React web dashboard using a modern stack, sharing business logic with the mobile app.
*   **Key Tasks:**
    *   **Day 1:** Scaffolding. Initialize Next.js (or Vite + React) with Tailwind CSS and `shadcn/ui`.
    *   **Day 2:** Copy over the Axios and Zustand/React Query logic from the React Native project (store in a shared modular folder or just duplicate for speed).
    *   **Day 3-4:** Rebuild the Admin/Web portal based on [src/views/Question.js](file:///c:/Users/jamal/Downloads/AgoraWeb-master/AgoraWeb-master/src/views/Question.js) and `src/views/Index.js`. Use Cursor to quickly convert the old class components and Reactstrap syntax to functional components + Tailwind.
    *   **Day 5:** Implement web-specific charts (`recharts`) and data tables for poll results and administration.
*   **Cursor Prompt Example:**
    > "Convert this legacy React class component ([Question.js](file:///c:/Users/jamal/Downloads/AgoraWeb-master/AgoraWeb-master/src/views/Question.js) using reactstrap) into a modern Next.js functional component using Tailwind CSS, `shadcn/ui` form elements, and React Query for the fetch calls."
*   **Deliverables:** A fully modernized, responsive web app connected to the same backend.

### Week 5: Testing, Security Audit & Launch
*   **Goals:** End-to-end testing, verifying anonymity, and publishing to stores.
*   **Key Tasks:**
    *   **Testing:** Write unit tests for the encryption logic (Jest). Conduct E2E testing using Maestro for React Native and Playwright for Web.
    *   **Security Audit:** Explicitly test the network layer via proxy to ensure the `userID` is never exposed alongside the vote payload in the new architecture.
    *   **Publishing Mobile:** Configure EAS Build (Expo Application Services). Generate production iOS `.ipa` and Android `.aab`. Run Android through Google Play Console closed testing; submit iOS to TestFlight.
    *   **Publishing Web:** Deploy the Next.js/Vite app to Vercel or Netlify. Link custom domains and enforce HTTPS.
*   **Deliverables:** Apps live in stores (or in review), web app deployed, and a robust rollback/monitoring plan in place using Sentry.

# Recommended Tech Stack

### Mobile Architecture (React Native)
*   **Framework:** **Expo (Managed Workflow)** with Expo Router. (Fastest development cycle, avoids native build headaches).
*   **State & Data Fetching:** **Zustand** (global state) + **TanStack Query** (API caching and synchronization).
*   **Styling:** **NativeWind** (Tailwind for React Native) to ensure consistency with the web implementation.
*   **Storage:** **React Native MMKV** (Extremely fast synchronous Key-Value storage, replacing SharedPreferences).
*   **Security:** `react-native-quick-crypto` for fast, native-backed cryptographic operations.

### Web Architecture (React)
*   **Framework:** **Next.js** (App Router) or **Vite**. Next.js is preferred for SEO and initial load performance if the web app is public-facing.
*   **Styling:** **Tailwind CSS** + **shadcn/ui** (Premium, accessible, highly customizable UI components).
*   **Data Visualization:** **Recharts** (Lightweight, declarative, React-friendly).

# New Features Implementation Guide

### 1. National-Level Voting (Scalability)
*   **Database/Backend Change:** The backend must support polling scoped by region (`null` for national, or a specific `cityId`/`provinceId`).
*   **Frontend UI:** Expand the `cityList_screen` and `provinceList_screen` concepts. Introduce a unified "Feed" screen where users can toggle tabs between "Local" and "National". React Query's infinite scrolling (`useInfiniteQuery`) is crucial here to handle large datasets of national polls efficiently.

### 2. Strong Anonymity + Encrypted Votes
The legacy `voteOnQuestion` API directly accepts `userID` and [vote](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/question_screen.dart#78-132). This must be replaced.
*   **Modern Architecture (Blind Signatures / 2-Phase Commit):**
    1.  **Phase 1 (Eligibility):** The app sends a request to the backend with the `userID` to verify they haven't voted, and requests a "voting token". The backend marks the user as "has voted on this poll" but does *not* record what the vote is.
    2.  **Phase 2 (Anonymity):** The app disconnects (or uses a proxy/different endpoint) and submits the actual [vote](file:///c:/Users/jamal/Downloads/AgoraWeb-master/votingApp-master/lib/screens/question_screen.dart#78-132) payload alongside the anonymous valid "voting token". The backend validates the token is real without knowing which user claimed it, and tallies the vote.
*   **Libraries:** For zero-knowledge or advanced encryption if you wish to encrypt the vote on-device, use `react-native-quick-crypto` to hash payloads before sending.

# Risks & Mitigation

1.  **Backend Legacy Code (High Risk):** The plan relies heavily on the `https://myadminapp.xyz` API remaining stable. Modifying the API for the new anonymity features risks breaking the old apps.
    *   **Mitigation:** Version the new API endpoints (e.g., `/api/v2/vote`) so the legacy apps can function while the new suite rolls out.
2.  **Cursor/AI Hallucinations with Legacy Code (Medium Risk):** Attempting to copy an entire 400-line Flutter `StatefulWidget` into Cursor at once may result in incomplete or visually broken React Native code.
    *   **Mitigation:** Break prompts down. Convert the UI structure first, then implement the custom hooks/logic separately.
3.  **App Store Review Policies (Medium Risk):** Apple is strict about login requirements and voting/political apps.
    *   **Mitigation:** Ensure the app features an easily accessible feedback loop, a clear privacy policy regarding vote anonymity, and an "Apple Sign-In" option if you are using third-party logins. Provide the review team with a dedicated test account.
