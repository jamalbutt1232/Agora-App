import type { Metadata } from "next";

import { PublicLegalLayout } from "@/components/layout/public-legal-layout";
import { legalConfig } from "@/lib/constants/legal";

export const metadata: Metadata = {
  title: `Privacy Policy | ${legalConfig.appName}`,
  description:
    "How Agora Voting App (AGORApp) collects, uses, and protects your data for civic voting, polls, consultations, and politician services.",
};

export default function PrivacyPolicyPage() {
  const { appName, appShortName, operatorName, supportEmail } = legalConfig;

  return (
    <PublicLegalLayout
      title="Privacy Policy"
      description={`This policy describes how ${operatorName} operates the ${appName} (${appShortName}) mobile application and related services.`}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">1. Who we are</h2>
        <p>
          The {appName} ({appShortName}) is a civic participation platform that
          lets citizens vote on public figures, respond to polls and consultations,
          and lets verified politicians register, manage their profiles, and access
          aggregated analytics. This policy applies to the mobile app, politician
          web portal, and related backend services operated under the name{" "}
          <strong>{operatorName}</strong>.
        </p>
        <p className="text-muted-foreground">{legalConfig.operatorLegalEntityNote}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">2. What we use your data for</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Create and manage your citizen or politician account</li>
          <li>Verify your identity by email and support Google Sign-In</li>
          <li>Enable civic voting, polls, consultations, and rankings</li>
          <li>Process politician registration, verification, and moderation</li>
          <li>Handle participation fees and Premium subscriptions through Stripe</li>
          <li>Send push notifications (e.g. consultation alerts, vote renewal reminders)</li>
          <li>Provide aggregated Premium analytics to verified politicians</li>
          <li>Improve security, prevent abuse, and comply with legal obligations</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">3. Data we collect</h2>
        <h3 className="font-medium">Account and profile</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>Display name</li>
          <li>Email address</li>
          <li>Age (you must meet the minimum age required to use the service)</li>
          <li>Gender (where you choose to provide it)</li>
          <li>City and province (territory)</li>
          <li>Profile image, if you upload one</li>
        </ul>
        <h3 className="mt-4 font-medium">Activity and content</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>Votes on public figures (likes, dislikes, and related preferences)</li>
          <li>Poll and consultation responses</li>
          <li>Favourites, search history within the app, and general app interactions</li>
          <li>Politician registration details (role, organization, territory, official sources)</li>
        </ul>
        <h3 className="mt-4 font-medium">Google Sign-In</h3>
        <p>
          If you sign in with Google, we receive information from Google according
          to your Google account settings, which may include your Google account
          email address, display name, and profile picture. We use this to create or
          link your account and do not receive your Google password.
        </p>
        <h3 className="mt-4 font-medium">Email verification and account recovery</h3>
        <p>
          We use your email address to send verification codes during registration,
          password reset codes, and service-related messages. Verification codes are
          used only for account security and are not published in the app.
        </p>
        <h3 className="mt-4 font-medium">Payments</h3>
        <p>
          Politician participation fees and Premium subscriptions are processed by{" "}
          <strong>Stripe</strong>. We receive payment status, subscription status,
          and limited billing metadata from Stripe. We do <strong>not</strong> store
          full card numbers on our servers.
        </p>
        <h3 className="mt-4 font-medium">Push notifications</h3>
        <p>
          With your consent, we may store a device push token to send notifications
          such as consultation alerts, vote renewal reminders, and important service
          updates. You can disable notifications in your device settings.
        </p>
        <h3 className="mt-4 font-medium">Technical data</h3>
        <p>
          We may collect standard technical information needed to operate the
          service (for example IP address, device type, app version, and error logs)
          for security, diagnostics, and performance.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">4. Premium analytics and privacy</h2>
        <p>
          Verified politicians with an active Premium subscription may view{" "}
          <strong>aggregated</strong> analytics about how citizens engage with their
          profile (for example approval trends and demographic breakdowns by
          territory). Analytics are designed so that{" "}
          <strong>individual voters are not identified</strong> to politicians.
        </p>
        <p>
          Where a group of responses is too small to protect privacy, data may be
          hidden or combined using <strong>k-anonymity</strong> (minimum group size)
          rules so that no single person can be inferred from the statistics shown.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">5. Legal bases and consent</h2>
        <p>
          When you register, you are asked to accept our privacy policy, terms of
          service, and data processing consent. Optional consent may be requested for
          marketing or notification preferences where applicable. You can withdraw
          optional consents through in-app settings or by contacting us.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">6. How we share data</h2>
        <p>We do not sell your personal data. We may share data with service providers who help us operate the platform, including:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Cloud hosting and infrastructure providers</li>
          <li>Stripe (payments and subscriptions)</li>
          <li>Email delivery providers (SMTP) for verification and service email</li>
          <li>Push notification services (e.g. Expo push infrastructure)</li>
          <li>Analytics and monitoring tools used to keep the service secure and reliable</li>
        </ul>
        <p>
          These providers process data on our instructions and only as needed to
          deliver their services. We may also disclose information if required by
          law or to protect the rights, safety, and integrity of users and the
          platform.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">7. Your rights</h2>
        <p>Depending on your location, you may have the right to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Access the personal data we hold about you</li>
          <li>Request correction of inaccurate data</li>
          <li>Request deletion of your account and associated data</li>
          <li>Export your data (available in the mobile app where supported)</li>
          <li>Object to or restrict certain processing</li>
          <li>Withdraw consent for optional processing (such as notifications)</li>
          <li>Lodge a complaint with a data protection authority</li>
        </ul>
        <p>
          To exercise these rights, use in-app account tools where available or
          email us at{" "}
          <a
            href={`mailto:${supportEmail}`}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {supportEmail}
          </a>
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">8. Data retention</h2>
        <p>
          We keep your data for as long as your account is active and as needed to
          provide the service, comply with law, resolve disputes, and enforce our
          terms. When you delete your account, we delete or anonymize personal data
          within a reasonable period, except where retention is required by law.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">9. Children</h2>
        <p>
          The {appName} is not intended for children below the minimum age required
          to register (currently 18 years). We do not knowingly collect personal
          data from children under that age. If you believe a child has provided us
          data, contact us and we will take appropriate steps to delete it.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">10. Security</h2>
        <p>
          We use appropriate technical and organizational measures to protect your
          data, including encryption in transit (HTTPS/TLS), access controls,
          authentication tokens, and monitoring for abuse. No method of transmission
          or storage is completely secure; please use a strong password and keep
          your credentials confidential.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">11. International transfers</h2>
        <p>
          Your data may be processed in countries where we or our service providers
          operate. Where required, we use appropriate safeguards for cross-border
          transfers.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">12. Changes to this policy</h2>
        <p>
          We may update this Privacy Policy from time to time. We will post the
          revised version on this page and update the &quot;Last updated&quot; date.
          Continued use of the service after changes constitutes acceptance of the
          updated policy where permitted by law.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">13. Contact</h2>
        <p>
          For privacy questions, data requests, or account support, contact:{" "}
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
