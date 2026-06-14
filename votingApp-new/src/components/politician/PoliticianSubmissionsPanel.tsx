import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Text, View } from "react-native";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { PoliticianBallotSubmission } from "../../services/politicianSubmissionService";

type Props = {
  items: PoliticianBallotSubmission[];
  loading?: boolean;
  emptyLabel: string;
};

function statusLabel(status: string, t: (key: string) => string): string {
  const key = `politicianSubmit.status.${status}`;
  const translated = t(key);
  return translated === key ? status : translated;
}

export function PoliticianSubmissionsPanel({ items, loading, emptyLabel }: Props) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <View className="mx-4 mb-3 px-4 py-4" style={APP_CARD_SHELL}>
        <ActivityIndicator color={APP_PRIMARY} />
      </View>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <View className="mx-4 mb-3 overflow-hidden" style={APP_CARD_SHELL}>
      <View className="px-4 py-3" style={{ backgroundColor: APP_SURFACE_LAVENDER }}>
        <Text className="font-heading text-base" style={{ color: APP_PRIMARY }}>
          {t("politicianSubmit.mySubmissionsTitle")}
        </Text>
      </View>
      <View className="gap-2 px-4 py-4">
        {items.length === 0 ? (
          <Text className="text-sm" style={{ color: APP_INK_MUTED }}>
            {emptyLabel}
          </Text>
        ) : (
          items.map((item) => (
            <View
              key={item.id}
              className="rounded-[10px] px-3 py-2"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <Text className="text-sm font-medium text-neutral-900">{item.title || "—"}</Text>
              <Text className="mt-1 text-xs" style={{ color: APP_INK_MUTED }}>
                {t("politicianSubmit.statusLabel")}: {statusLabel(item.status, t)}
                {item.isLive ? ` · ${t("politicianSubmit.live")}` : ""}
              </Text>
              {item.adminFeedback ? (
                <View className="mt-2 flex-row gap-2">
                  <MaterialIcons name="feedback" size={16} color={APP_PRIMARY} />
                  <Text className="min-w-0 flex-1 text-xs leading-5 text-neutral-800">
                    {t("politicianSubmit.adminFeedback")}: {item.adminFeedback}
                  </Text>
                </View>
              ) : null}
            </View>
          ))
        )}
      </View>
    </View>
  );
}
