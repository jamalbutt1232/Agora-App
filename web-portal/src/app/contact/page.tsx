import type { Metadata } from "next";
import Link from "next/link";

import { PublicLegalLayout } from "@/components/layout/public-legal-layout";
import { legalConfig } from "@/lib/constants/legal";
import { routes } from "@/config/routes";

export const metadata: Metadata = {
  title: `Contact & Support | ${legalConfig.appName}`,
  description:
    "Contact Agora Voting App (AGORApp) support for account help, verification, data requests, and payment questions.",
};

export default function ContactPage() {
  const { appName, appShortName, operatorName, supportEmail, supportResponseDays } =
    legalConfig;

  return (
    <PublicLegalLayout
      title="Contact & Support"
      description={`Get help with ${appName} (${appShortName}) on mobile or the politician web portal.`}
    >
      <section className="space-y-3 rounded-lg border bg-card p-6">
        <h2 className="text-xl font-semibold">Support email</h2>
        <p>
          For account issues, email verification, Google Sign-In, data deletion or
          export, politician verification, payment questions, Premium subscriptions,
          or general app support, contact us at:
        </p>
        <p>
          <a
            href={`mailto:${supportEmail}`}
            className="text-lg font-semibold text-primary underline-offset-2 hover:underline"
          >
            {supportEmail}
          </a>
        </p>
        <p className="text-sm text-muted-foreground">
          We aim to respond within <strong>{supportResponseDays}</strong>.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">What we can help with</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Citizen account access, verification codes, and password reset</li>
          <li>Google Sign-In and profile completion</li>
          <li>Data export and account deletion requests</li>
          <li>Politician registration, verification status, and portal access</li>
          <li>Stripe payments, participation fees, and Premium subscriptions</li>
          <li>Reporting abuse, impersonation, or technical problems</li>
          <li>Privacy and consent questions</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">App Store and Google Play</h2>
        <p>
          This page is the official support URL for the {appName} listing on the{" "}
          <strong>Apple App Store</strong> and <strong>Google Play Store</strong>.
          Please include your registered email address and a clear description of the
          issue so we can assist you faster.
        </p>
        <p className="text-sm text-muted-foreground">
          For store billing disputes tied to in-app purchases (if applicable in future
          releases), you may also use Apple or Google&apos;s respective refund
          processes; we can still help investigate account-related issues at the email
          above.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Business contact</h2>
        <p>
          <strong>Service name:</strong> {appName} ({appShortName})
          <br />
          <strong>Operated by:</strong> {operatorName}
          <br />
          <strong>Support:</strong>{" "}
          <a
            href={`mailto:${supportEmail}`}
            className="text-primary underline-offset-2 hover:underline"
          >
            {supportEmail}
          </a>
        </p>
        <p className="text-sm text-muted-foreground">
          {legalConfig.operatorLegalEntityNote}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Related information</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <Link
              href={routes.legal.privacy}
              className="text-primary underline-offset-2 hover:underline"
            >
              Privacy Policy
            </Link>
          </li>
          <li>
            <Link
              href={routes.legal.terms}
              className="text-primary underline-offset-2 hover:underline"
            >
              Terms &amp; Conditions
            </Link>
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground">
        <p>
          We do not offer a web contact form at this time. Please email{" "}
          <a
            href={`mailto:${supportEmail}`}
            className="text-primary underline-offset-2 hover:underline"
          >
            {supportEmail}
          </a>{" "}
          for all support requests.
        </p>
      </section>
    </PublicLegalLayout>
  );
}
