-- =============================================================================
-- Agora voterApp — Stripe integration schema (reference)
-- =============================================================================
-- Purpose:
--   Documents database objects used by Stripe Checkout + webhooks.
--   NOT part of the fresh-install path — tables already exist in schema.sql.
--   Use this file for onboarding, ER review, and ad-hoc payment diagnostics.
--
-- Related migrations (existing DBs only):
--   migrations/005_politician_milestone4.sql  — politicianAccount, payment columns
--   migrations/007_politician_linked_user.sql — linkedUserID → users
--   migrations/008_stripe_checkout_unique.sql — unique checkout session id
--
-- Backend:
--   logic/politician_stripe.py      — politician one-time fee (Checkout mode=payment)
--   logic/citizen_stripe.py         — citizen premium subscription (mode=subscription)
--   main.py POST /webhook           — routes checkout.session.completed by metadata
--
-- Env (.env):
--   STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET
--   STRIPE_POLITICIAN_FEE_AMOUNT   — cents (default 5000 = EUR 50.00)
--   STRIPE_POLITICIAN_FEE_CURRENCY — default eur
--   WEB_PORTAL_BASE_URL            — Stripe success/cancel redirect base
--   ALLOW_ADMIN_MARK_PAID          — dev bypass for manual mark-paid
-- =============================================================================

USE voterApp;

-- -----------------------------------------------------------------------------
-- FLOW A — Politician participation fee (Milestone 4)
-- -----------------------------------------------------------------------------
-- 1. Citizen submits politician signup (optional citizen JWT → linkedUserID).
-- 2. POST /politician/payment/checkout creates Stripe Checkout Session.
--    metadata: payment_type=politician_registration, politicianID=<id>
-- 3. On payment:
--    a) GET /politician/payment/complete?session_id=cs_...  (redirect confirm)
--    b) POST /webhook checkout.session.completed             (async RQ worker)
--    Both call mark_politician_paid() — idempotent.
-- 4. DB transition (only when paymentStatus != 'paid'):
--      paymentStatus        → 'paid'
--      accountStatus        → 'pending_verification'
--      slaDueAt             → now + 5 working days
--      stripeCheckoutSessionID, stripePaymentIntentID, stripeCustomerID ← Stripe
-- 5. politicianStatusHistory row appended with note.
--
-- accountStatus values (politicianAccount.accountStatus):
--   payment_pending | registered | changes_requested | pending_verification |
--   payment_received | verified | rejected
--
-- paymentStatus values (politicianAccount.paymentStatus):
--   unpaid (default) | paid | failed
-- paidAt: set when paymentStatus becomes paid (NULL otherwise)
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- TABLE: politicianAccount (primary Stripe storage for politician fee)
-- -----------------------------------------------------------------------------
-- Source of truth: sql/schema.sql
--
-- ER (payment-related):
--   politicianAccount.linkedUserID     → users.userID        (citizen who submitted)
--   politicianAccount.figureID         → publicFigure.figureID (after admin approve)
--   politicianAccount.decidedByAdminID → admins.adminID
--   politicianStatusHistory.politicianID → politicianAccount.politicianID
--
/*
CREATE TABLE politicianAccount (
    politicianID            INT AUTO_INCREMENT PRIMARY KEY,
    fullName                NVARCHAR(120) NOT NULL,
    email                   NVARCHAR(200) NOT NULL,
    passwordHash            CHAR(60) NOT NULL,
    role                    NVARCHAR(80) NOT NULL,
    organization            NVARCHAR(200) NOT NULL,
    territoryType           VARCHAR(32) NOT NULL,
    territoryLabel          NVARCHAR(200) NOT NULL,
    territoryCityID         INT NULL,
    officialSourceUrl       NVARCHAR(500) NULL,
    picture                 NVARCHAR(500) NULL,
    linkedUserID            INT NULL,                    -- FK → users.userID

    -- Verification workflow
    accountStatus           VARCHAR(32) NOT NULL DEFAULT 'payment_pending',
    paymentStatus           VARCHAR(32) NOT NULL DEFAULT 'unpaid',  -- unpaid | paid

    -- Stripe references (written on successful Checkout)
    stripeCustomerID        VARCHAR(255) NULL,           -- session.customer
    stripePaymentIntentID   VARCHAR(255) NULL,           -- session.payment_intent
    stripeCheckoutSessionID VARCHAR(255) NULL,           -- session.id (unique)

    figureID                INT NULL,                    -- FK → publicFigure after verify
    submittedAt             TIMESTAMP NULL,
    decisionAt              TIMESTAMP NULL,
    slaDueAt                TIMESTAMP NULL,              -- set when payment → paid
    decidedByAdminID        INT NULL,
    internalNotes           TEXT NULL,
    createdAt               TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt               TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_politician_email (email),
    UNIQUE KEY uq_politician_checkout_session (stripeCheckoutSessionID),
    KEY idx_politician_status (accountStatus),
    KEY idx_politician_payment (paymentStatus),

    FOREIGN KEY (territoryCityID) REFERENCES city(cityID)
        ON UPDATE CASCADE ON DELETE SET NULL,
    FOREIGN KEY (figureID) REFERENCES publicFigure(figureID)
        ON UPDATE CASCADE ON DELETE SET NULL,
    FOREIGN KEY (linkedUserID) REFERENCES users(userID)
        ON UPDATE CASCADE ON DELETE SET NULL,
    FOREIGN KEY (decidedByAdminID) REFERENCES admins(adminID)
        ON UPDATE CASCADE ON DELETE SET NULL
);
*/

-- -----------------------------------------------------------------------------
-- TABLE: politicianStatusHistory (audit trail after payment / admin actions)
-- -----------------------------------------------------------------------------
/*
CREATE TABLE politicianStatusHistory (
    historyID           BIGINT AUTO_INCREMENT PRIMARY KEY,
    politicianID        INT NOT NULL,                   -- FK → politicianAccount
    status              VARCHAR(32) NOT NULL,
    note                TEXT NULL,                      -- e.g. "Participation fee received via Stripe webhook"
    changedByAdminID    INT NULL,                       -- FK → admins (NULL = system/Stripe)
    changedAt           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_pol_hist_politician (politicianID),
    FOREIGN KEY (politicianID) REFERENCES politicianAccount(politicianID)
        ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (changedByAdminID) REFERENCES admins(adminID)
        ON UPDATE CASCADE ON DELETE SET NULL
);
*/

-- -----------------------------------------------------------------------------
-- FLOW B — Citizen premium subscription (legacy)
-- -----------------------------------------------------------------------------
-- Stripe Checkout mode=subscription (no payment_type metadata on session).
-- Webhook checkout.session.completed → citizen_stripe.citizen_checkout_completed()
--   1. Match users.email to session.customer_details.email
--   2. UPDATE users.stripeCustomerID
--   3. INSERT premiumSubscription (subscriptionID = Stripe subscription id)
--   4. UPDATE users.premiumUser = 1
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- TABLE: users (citizen Stripe customer id)
-- -----------------------------------------------------------------------------
/*
ALTER TABLE users ADD COLUMN stripeCustomerID VARCHAR(255) NULL;
-- Also: premiumUser BIT(1) DEFAULT 0
*/

-- -----------------------------------------------------------------------------
-- TABLE: premiumSubscription (citizen recurring subscription)
-- -----------------------------------------------------------------------------
-- Note: webhook handler may use extended columns on upgraded DBs
-- (subscriptionStart, subscriptionEnd, plan, subscriptionStatus, repeatableStripeCustomerID).
-- Fresh schema.sql uses: subscriptiondate, enddate, type.
/*
CREATE TABLE premiumSubscription (
    userID              INT NOT NULL,                   -- FK → users
    subscriptionID      VARCHAR(100) NOT NULL,          -- Stripe sub_...
    subscriptiondate    DATETIME NULL,
    enddate             DATETIME NULL,
    type                INT NULL,
    PRIMARY KEY (userID, subscriptionID),
    FOREIGN KEY (userID) REFERENCES users(userID)
        ON UPDATE CASCADE ON DELETE CASCADE
);
*/

-- -----------------------------------------------------------------------------
-- VIEW: politician payment summary (admin / diagnostics)
-- Safe to create on any DB that has politicianAccount.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_politician_stripe_payments AS
SELECT
    pa.politicianID,
    pa.fullName,
    pa.email,
    pa.accountStatus,
    pa.paymentStatus,
    pa.stripeCheckoutSessionID,
    pa.stripePaymentIntentID,
    pa.stripeCustomerID,
    pa.submittedAt,
    pa.slaDueAt,
    pa.linkedUserID,
    u.email AS citizenEmail,
    pa.figureID,
    pf.isVerified AS figureVerified,
    COALESCE(pa.stripeCheckoutSessionID, pa.stripePaymentIntentID) AS paymentReference
FROM politicianAccount pa
LEFT JOIN users u ON u.userID = pa.linkedUserID
LEFT JOIN publicFigure pf ON pf.figureID = pa.figureID;

-- -----------------------------------------------------------------------------
-- VIEW: citizen → own politician applications (mobile list / GET /user/politician-applications)
-- Filter: linkedUserID only — Person A never sees Person B's rows.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_citizen_politician_applications AS
SELECT
    pa.politicianID AS id,
    pa.fullName,
    pa.email,
    pa.role,
    pa.organization,
    pa.territoryType,
    pa.territoryLabel,
    pa.officialSourceUrl,
    pa.accountStatus AS status,
    pa.paymentStatus,
    pa.submittedAt,
    pa.decisionAt,
    pa.slaDueAt,
    pa.figureID AS figureId,
    pa.linkedUserID AS linkedUserId,
    COALESCE(pa.stripeCheckoutSessionID, pa.stripePaymentIntentID) AS paymentReference
FROM politicianAccount pa;

-- -----------------------------------------------------------------------------
-- Diagnostic queries (ad-hoc; copy/paste as needed)
-- -----------------------------------------------------------------------------

-- All unpaid politician applications awaiting Checkout
-- SELECT * FROM v_politician_stripe_payments WHERE paymentStatus = 'unpaid';

-- Paid, pending admin verification (SLA tracking)
-- SELECT * FROM v_politician_stripe_payments
-- WHERE paymentStatus = 'paid' AND accountStatus = 'pending_verification'
-- ORDER BY slaDueAt;

-- Applications for one citizen (by linked user id)
-- SELECT * FROM v_citizen_politician_applications WHERE linkedUserId = ?;

-- Stripe session id lookup (webhook / support)
-- SELECT * FROM politicianAccount WHERE stripeCheckoutSessionID = 'cs_test_...';

-- Payment history notes for one politician
-- SELECT h.changedAt, h.status, h.note, a.email AS adminEmail
-- FROM politicianStatusHistory h
-- LEFT JOIN admins a ON a.adminID = h.changedByAdminID
-- WHERE h.politicianID = ?
-- ORDER BY h.changedAt DESC;

-- -----------------------------------------------------------------------------
-- Idempotency rules (application logic — not DB triggers)
-- -----------------------------------------------------------------------------
-- mark_politician_paid():
--   UPDATE ... WHERE politicianID = ? AND paymentStatus != 'paid'
--   Early return if already paid (webhook + redirect may both fire).
-- uq_politician_checkout_session:
--   Prevents duplicate session ids across accounts; NULL allowed (multiple unpaid).
