import type { Metadata } from "next";

import { PublicLegalLayout } from "@/components/layout/public-legal-layout";
import { legalConfig } from "@/lib/constants/legal";

export const metadata: Metadata = {
  title: `Terms & Conditions | ${legalConfig.appName}`,
  description:
    "Terms and conditions for using Agora Voting App (AGORApp) — civic voting, polls, consultations, and politician services.",
};

export default function TermsAndConditionsPage() {
  const { appName, appShortName, operatorName, supportEmail, verificationSlaDays } =
    legalConfig;

  return (
    <PublicLegalLayout
      title="Terms & Conditions"
      description={`Please read these terms carefully before using the ${appName} (${appShortName}).`}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">1. Acceptance of terms</h2>
        <p>
          By creating an account, signing in (including with Google), or using the{" "}
          {appName}, you agree to these Terms &amp; Conditions and our Privacy
          Policy. If you do not agree, do not use the service.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">2. The service</h2>
        <p>
          {operatorName} provides {appShortName} as a civic participation platform.
          Citizens can vote on public figures, respond to polls and consultations,
          and manage a personal profile. Politicians can register for verification,
          submit polls and consultations for review, and access dashboard and
          Premium analytics after approval and payment where applicable.
        </p>
        <p>
          The platform provides tools for civic engagement and information. It does{" "}
          <strong>not</strong> guarantee official government recognition, electoral
          outcomes, or binding public decisions.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">3. Eligibility</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>You must be at least 18 years old to register as a citizen user.</li>
          <li>
            You must provide accurate information and keep your account details up
            to date.
          </li>
          <li>
            Politician registration is subject to additional review and verification
            by the Agora team.
          </li>
          <li>
            You must not use the service where prohibited by applicable law.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">4. Account registration</h2>
        <p>
          You may register with email and password or, where available, Google
          Sign-In. Email registration requires verification of your email address
          before you can sign in. You are responsible for maintaining the
          confidentiality of your credentials and for all activity under your
          account.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">5. Google Sign-In</h2>
        <p>
          If you use Google Sign-In, you also agree to Google&apos;s terms and
          privacy policy for your Google account. We receive limited profile
          information from Google to authenticate you, as described in our Privacy
          Policy. Linking Google to an existing email account is subject to our
          account-linking rules.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">6. Civic voting, polls, and consultations</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Votes and responses reflect user opinions within the app and are subject
            to platform rules and moderation.
          </li>
          <li>
            Poll and consultation content may be submitted by politicians and approved
            by administrators before publication.
          </li>
          <li>
            You must vote and respond honestly and in good faith, without automated
            manipulation or coordinated abuse.
          </li>
          <li>
            We may apply rate limits, fraud detection, and other safeguards to protect
            integrity.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">7. Politician registration and verification</h2>
        <p>
          Politicians must complete registration, pay any required participation fee,
          and pass Agora&apos;s verification review. Verification confirms eligibility
          to appear as a verified public figure within the platform; it is not a
          government credential.
        </p>
        <p>
          We aim to complete standard verification reviews within{" "}
          <strong>{verificationSlaDays} working days</strong>, but timelines may vary
          depending on volume, completeness of your application, and requests for
          additional information.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">8. Payments and subscriptions</h2>
        <p>
          Participation fees and Premium subscriptions are billed through{" "}
          <strong>Stripe</strong>. Prices, currencies, and renewal terms are shown at
          checkout. Fees are generally non-refundable except where required by law or
          explicitly stated at purchase. Failed or disputed payments may limit access
          to politician features until resolved.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">9. Premium analytics</h2>
        <p>
          Premium provides aggregated analytics to verified politicians. Analytics are
          subject to privacy thresholds (including k-anonymity) and do not expose
          individual voter identities. Premium does not grant access to raw personal
          data of citizens.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">10. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Create fake accounts, impersonate others, or misrepresent your identity</li>
          <li>Manipulate votes, rankings, or analytics through bots or coordinated abuse</li>
          <li>Harass, threaten, or post unlawful, defamatory, or hateful content</li>
          <li>Spam, scrape, or attempt to reverse engineer the service</li>
          <li>Circumvent security, verification, or payment requirements</li>
          <li>Use the service for commercial solicitation unrelated to its civic purpose</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">11. Content you submit</h2>
        <p>
          You retain ownership of content you submit, but grant us a licence to host,
          display, and process it as needed to operate the service (including
          moderation and publication of approved polls/consultations). You confirm you
          have the right to submit such content and that it does not infringe third-party
          rights.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">12. Suspension and termination</h2>
        <p>
          We may suspend or remove accounts that violate these terms, pose security
          risks, or harm other users or the integrity of the platform. You may delete
          your account through in-app tools or by contacting support. Provisions that
          by nature should survive termination (including liability limits) will
          continue to apply.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">13. Disclaimer</h2>
        <p>
          The service is provided on an &quot;as is&quot; and &quot;as available&quot;
          basis. {operatorName} does not warrant uninterrupted or error-free operation.
          Civic participation results within the app do not constitute official
          government action, legal advice, or professional political endorsement.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">14. Limitation of liability</h2>
        <p>
          To the fullest extent permitted by law, {operatorName} and its operators will
          not be liable for indirect, incidental, special, consequential, or punitive
          damages, or for loss of profits, data, or goodwill arising from your use of
          the service. Our total liability for any claim relating to the service is
          limited to the amount you paid us in the twelve (12) months before the claim,
          or zero if you are a free citizen user, except where liability cannot be
          limited by applicable law.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">15. Changes to the service and terms</h2>
        <p>
          We may modify features, pricing, or these terms. Material changes will be
          communicated through the app, email, or this page. Continued use after the
          effective date of updated terms constitutes acceptance where permitted by
          law.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">16. Governing law</h2>
        <p>
          These terms are governed by the laws applicable to the operator of the
          service. Specific jurisdiction and dispute resolution details should be
          confirmed with your legal adviser when the formal legal entity is finalised.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">17. Contact</h2>
        <p>
          Questions about these terms:{" "}
          <a
            href={`mailto:${supportEmail}`}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {supportEmail}
          </a>
        </p>
      </section>
    </PublicLegalLayout>
  );
}
