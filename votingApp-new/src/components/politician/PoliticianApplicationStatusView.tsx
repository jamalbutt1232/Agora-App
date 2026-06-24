import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { PoliticianPaymentPanel } from "./PoliticianPaymentPanel";
import { PoliticianRequestCard } from "./PoliticianRequestCard";
import { PrimaryCta } from "../ui/PrimaryCta";
import {
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import type { PoliticianPaymentStatus } from "../../services/politicianPaymentService";
import type { StoredPoliticianRequest } from "../../types/politician";
import type { PoliticianVerificationStatus } from "../../types/politician";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

type PaymentLabels = {
  pay: string;
  paying: string;
  paid: string;
  failed: string;
  pending: string;
  cancelled: string;
  cancelledTitle: string;
  successTitle: string;
  successBody: string;
  unavailable: string;
  fee: string;
  awaitingAdmin: string;
};

type Props = {
  request: StoredPoliticianRequest;
  paymentStatus?: PoliticianPaymentStatus;
  paymentLoading: boolean;
  paying: boolean;
  onPay: () => void;
  paymentLabels: PaymentLabels;
  onResubmit: () => void;
  showRefresh: boolean;
  onRefresh: () => void;
  refreshing: boolean;
};

function StatusSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View className="mb-4">
      <Text className="mb-2 font-heading text-base" style={{ color: APP_PRIMARY }}>
        {title}
      </Text>
      <View className="p-4" style={APP_CARD_SHELL}>
        {children}
      </View>
    </View>
  );
}

function verificationHeadlineKey(status: PoliticianVerificationStatus): string | null {
  switch (status) {
    case "verified":
      return "politicianRequest.sections.verifiedHeadline";
    case "rejected":
      return "politicianRequest.sections.rejectedHeadline";
    case "payment_pending":
      return "politicianRequest.sections.paymentHeadline";
    case "pending_verification":
    case "payment_received":
      return "politicianRequest.sections.pendingHeadline";
    case "changes_requested":
      return "politicianRequest.msgChangesRequested";
    default:
      return null;
  }
}

export function PoliticianApplicationStatusView({
  request,
  paymentStatus,
  paymentLoading,
  paying,
  onPay,
  paymentLabels,
  onResubmit,
  showRefresh,
  onRefresh,
  refreshing,
}: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const headlineKey = verificationHeadlineKey(request.status);

  const paymentComplete =
    request.status === "verified" ||
    request.status === "pending_verification" ||
    request.status === "payment_received" ||
    paymentStatus?.paymentStatus === "paid";

  return (
    <View className="mx-5 mt-2">
      <StatusSection title={t("politicianRequest.sections.applicationStatus")}>
        <View className="flex-row items-start gap-3">
          <MaterialIcons
            name={
              request.status === "verified"
                ? "verified"
                : request.status === "rejected"
                  ? "cancel"
                  : "hourglass-top"
            }
            size={28}
            color={APP_PRIMARY}
          />
          <View className="flex-1">
            <Text className="font-heading text-[16px] text-neutral-900">
              {t(`politicianRequest.status.${request.status}`)}
            </Text>
            {headlineKey ? (
              <Text className="mt-2 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
                {t(headlineKey)}
              </Text>
            ) : null}
          </View>
        </View>
      </StatusSection>

      <StatusSection title={t("politicianRequest.sections.paymentStatus")}>
        {request.status === "payment_pending" ? (
          <PoliticianPaymentPanel
            paymentStatus={paymentStatus}
            loading={paymentLoading}
            paying={paying}
            onPay={onPay}
            labels={paymentLabels}
          />
        ) : paymentComplete ? (
          <View className="flex-row items-center gap-2">
            <MaterialIcons name="check-circle" size={22} color={APP_PRIMARY} />
            <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
              {t("politicianRequest.payment.paid")}
            </Text>
          </View>
        ) : (
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("politicianRequest.payment.pending")}
          </Text>
        )}
      </StatusSection>

      <StatusSection title={t("politicianRequest.sections.verificationStatus")}>
        {request.status === "verified" ? (
          <View className="rounded-[10px] px-3 py-3" style={{ backgroundColor: APP_SURFACE_LAVENDER }}>
            <Text className="text-sm leading-5" style={{ color: APP_PRIMARY }}>
              {t("politicianRequest.msgApproved")}
            </Text>
          </View>
        ) : request.status === "rejected" ? (
          <Text className="text-sm leading-5 text-red-700">
            {t("politicianRequest.msgRejected")}
          </Text>
        ) : (
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("politicianRequest.submittedSuccessLine")}
          </Text>
        )}
      </StatusSection>

      <View className="mb-4">
        <Text className="mb-2 font-heading text-base" style={{ color: APP_PRIMARY }}>
          {t("politicianRequest.sections.profile")}
        </Text>
        <PoliticianRequestCard
          request={request}
          statusLabel={t(`politicianRequest.status.${request.status}`)}
          territoryLabel={t(`politicianRequest.territory.${request.territoryType}`)}
          submittedLabel={t("politicianRequest.submitted")}
          yoursLabel={t("politicianRequest.yours")}
        />
      </View>

      <StatusSection title={t("politicianRequest.sections.nextSteps")}>
        {request.status === "verified" ? (
          <>
            <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
              {t("politicianRequest.sections.dashboardNextStep")}
            </Text>
            <Pressable
              onPress={() => navigation.navigate("PoliticianDashboard")}
              className="mt-4 h-[48px] items-center justify-center rounded-[14px]"
              style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
            >
              <Text className="font-button text-white">
                {t("politicianRequest.sections.openDashboard")}
              </Text>
            </Pressable>
          </>
        ) : request.status === "rejected" ? (
          <PrimaryCta label={t("politicianRequest.sections.submitAgain")} onPress={onResubmit} />
        ) : request.status === "payment_pending" ? (
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("politicianRequest.paymentNote")}
          </Text>
        ) : (
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("politicianRequest.sections.awaitVerification")}
          </Text>
        )}
      </StatusSection>

      {showRefresh ? (
        <Pressable
          onPress={onRefresh}
          disabled={refreshing}
          className="mb-4 flex-row items-center justify-center rounded-full px-4 py-2 active:opacity-80"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name="refresh" size={18} color={APP_PRIMARY} />
          <Text className="ml-2 font-button text-sm" style={{ color: APP_PRIMARY }}>
            {t("politicianRequest.sections.refreshStatus")}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
