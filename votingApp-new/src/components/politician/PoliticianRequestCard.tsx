import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
} from "../../constants/appTheme";
import type { StoredPoliticianRequest } from "../../types/politician";
import { PoliticianStatusBadge } from "./PoliticianBadges";

type Props = {
  request: StoredPoliticianRequest;
  statusLabel: string;
  territoryLabel: string;
  submittedLabel: string;
  yoursLabel?: string;
  message?: string;
  paymentNote?: string;
};

export function PoliticianRequestCard({
  request,
  statusLabel,
  territoryLabel,
  submittedLabel,
  yoursLabel,
  message,
  paymentNote,
}: Props) {
  const submitted = request.submittedAt
    ? new Date(request.submittedAt).toLocaleDateString()
    : "—";

  return (
    <View className="mb-3 p-4" style={APP_CARD_SHELL}>
      <View className="mb-2 flex-row flex-wrap items-center justify-between gap-2">
        <Text className="flex-1 font-heading text-[17px] text-neutral-900">
          {request.fullName}
        </Text>
        <PoliticianStatusBadge status={request.status} label={statusLabel} />
      </View>
      {request.isMine && yoursLabel ? (
        <View
          className="mb-2 self-start rounded-full px-2 py-0.5"
          style={{ backgroundColor: `${APP_PRIMARY}14` }}
        >
          <Text className="text-xs font-button" style={{ color: APP_PRIMARY }}>
            {yoursLabel}
          </Text>
        </View>
      ) : null}
      <Text className="text-sm" style={{ color: APP_INK_MUTED }}>
        {request.role} · {request.organization}
      </Text>
      <Text className="mt-1 text-sm" style={{ color: APP_INK_MUTED }}>
        {territoryLabel}: {request.territoryLabel}
      </Text>
      <Text className="mt-1 text-sm" style={{ color: APP_INK_MUTED }}>
        {submittedLabel}: {submitted}
      </Text>
      {request.status === "payment_pending" ? (
        <View className="mt-3 flex-row items-start gap-2 rounded-[10px] bg-amber-50 px-3 py-2">
          <MaterialIcons name="info-outline" size={18} color="#92400E" />
          <Text className="flex-1 text-xs leading-5 text-amber-900">
            {paymentNote}
          </Text>
        </View>
      ) : null}
      {message ? (
        <Text className="mt-3 text-sm leading-5" style={{ color: APP_PRIMARY }}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}
