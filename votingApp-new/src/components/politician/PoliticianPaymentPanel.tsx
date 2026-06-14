import { MaterialIcons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { PrimaryCta } from "../ui/PrimaryCta";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { PoliticianPaymentStatus } from "../../services/politicianPaymentService";

type Props = {
  paymentStatus?: PoliticianPaymentStatus | null;
  loading?: boolean;
  paying?: boolean;
  onPay: () => void;
  labels: {
    pay: string;
    paying: string;
    paid: string;
    failed: string;
    pending: string;
    cancelled: string;
    unavailable: string;
    fee: string;
    awaitingAdmin: string;
  };
};

export function PoliticianPaymentPanel({
  paymentStatus,
  loading,
  paying,
  onPay,
  labels,
}: Props) {
  if (loading) {
    return (
      <View className="mt-3 items-center py-2">
        <ActivityIndicator color={APP_PRIMARY} />
      </View>
    );
  }

  if (!paymentStatus?.applicationSubmitted) {
    return null;
  }

  const paid = paymentStatus.paymentStatus === "paid";
  const failed = paymentStatus.paymentStatus === "failed";
  const canPay = paymentStatus.canPay && !paid;

  let statusMessage = labels.pending;
  let statusColor = "#92400E";
  let statusBg = "#FFFBEB";
  let statusIcon: keyof typeof MaterialIcons.glyphMap = "info-outline";

  if (paid) {
    statusMessage = labels.paid;
    statusColor = APP_PRIMARY;
    statusBg = APP_SURFACE_LAVENDER;
    statusIcon = "check-circle";
  } else if (failed) {
    statusMessage = labels.failed;
    statusColor = "#b91c1c";
    statusBg = "#FEF2F2";
    statusIcon = "error-outline";
  }

  const feeLabel = labels.fee
    .replace("{{amount}}", (paymentStatus.amount / 100).toFixed(2))
    .replace("{{currency}}", paymentStatus.currency.toUpperCase());

  return (
    <View className="mt-3" style={APP_CARD_SHELL}>
      <View
        className="flex-row items-start gap-2 rounded-[10px] px-3 py-2"
        style={{ backgroundColor: statusBg }}
      >
        <MaterialIcons name={statusIcon} size={18} color={statusColor} />
        <View className="min-w-0 flex-1">
          <Text className="text-sm font-semibold" style={{ color: statusColor }}>
            {statusMessage}
          </Text>
          {!paid ? (
            <Text className="mt-1 text-xs leading-5" style={{ color: APP_INK_MUTED }}>
              {feeLabel}
            </Text>
          ) : paymentStatus.applicationStatus === "pending_verification" ? (
            <Text className="mt-1 text-xs leading-5" style={{ color: APP_INK_MUTED }}>
              {labels.awaitingAdmin}
            </Text>
          ) : null}
        </View>
      </View>

      {canPay ? (
        <View className="mt-3">
          <PrimaryCta
            label={paying ? labels.paying : labels.pay}
            onPress={onPay}
            loading={paying}
            disabled={paying}
            icon="payment"
            className="h-[48px] w-full"
          />
        </View>
      ) : null}

      {!canPay && !paid && paymentStatus.message ? (
        <Text className="mt-2 text-xs leading-5" style={{ color: APP_INK_MUTED }}>
          {paymentStatus.message}
        </Text>
      ) : null}
    </View>
  );
}
