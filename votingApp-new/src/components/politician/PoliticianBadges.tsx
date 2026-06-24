import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { APP_PRIMARY } from "../../constants/appTheme";
import type { PoliticianVerificationStatus } from "../../types/politician";
import { translateVerifiedBadge } from "../../utils/i18nLabels";

type Props = {
  status: PoliticianVerificationStatus;
  label: string;
  compact?: boolean;
};

const STATUS_COLORS: Record<
  PoliticianVerificationStatus,
  { bg: string; text: string; icon: keyof typeof MaterialIcons.glyphMap }
> = {
  payment_pending: { bg: "#FEF3C7", text: "#92400E", icon: "payment" },
  payment_received: { bg: "#DBEAFE", text: "#1E40AF", icon: "check-circle" },
  pending_verification: { bg: "#FEF3C7", text: "#92400E", icon: "hourglass-top" },
  verified: { bg: "#DCFCE7", text: "#166534", icon: "verified" },
  rejected: { bg: "#FEE2E2", text: "#991B1B", icon: "cancel" },
  changes_requested: { bg: "#F3E8FF", text: "#6B21A8", icon: "edit" },
};

export function PoliticianStatusBadge({ status, label, compact }: Props) {
  const colors = STATUS_COLORS[status] ?? STATUS_COLORS.payment_pending;
  return (
    <View
      className="flex-row items-center self-start rounded-full"
      style={{
        backgroundColor: colors.bg,
        paddingHorizontal: compact ? 8 : 10,
        paddingVertical: compact ? 3 : 4,
      }}
    >
      <MaterialIcons
        name={colors.icon}
        size={compact ? 14 : 16}
        color={colors.text}
      />
      <Text
        className="ml-1 font-button"
        style={{ color: colors.text, fontSize: compact ? 11 : 12 }}
      >
        {label}
      </Text>
    </View>
  );
}

export function VerifiedCheckBadge({ size = "md" }: { size?: "sm" | "md" }) {
  const { t } = useTranslation();
  const iconSize = size === "sm" ? 14 : 16;
  const fontSize = size === "sm" ? 10 : 11;
  return (
    <View
      className="flex-row items-center rounded-full"
      style={{
        backgroundColor: "#DCFCE7",
        paddingHorizontal: size === "sm" ? 6 : 8,
        paddingVertical: 2,
      }}
    >
      <MaterialIcons name="verified" size={iconSize} color="#166534" />
      <Text
        className="ml-0.5 font-button"
        style={{ color: "#166534", fontSize }}
      >
        {translateVerifiedBadge(t)}
      </Text>
    </View>
  );
}

export function publicFigureIsVerified(row: {
  isVerified?: boolean | number | null;
}): boolean {
  const v = row.isVerified;
  return v === true || v === 1 || v === "1";
}

export function publicFigureIsOwnProfile(row: {
  isOwnProfile?: boolean | number | null;
}): boolean {
  const v = row.isOwnProfile;
  return v === true || v === 1 || v === "1";
}
