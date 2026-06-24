import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { EmptyStateCard } from "../analytics/EmptyStateCard";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { usePremiumAnalyticsCatalog } from "../../services/politicianPremiumService";

type Props = {
  onExport: (format: "csv" | "pdf") => void;
  exporting: boolean;
};

type ExportRow = {
  key: string;
  titleKey: string;
  hasData: boolean;
};

export function PremiumExportsPanel({ onExport, exporting }: Props) {
  const { t } = useTranslation();
  const catalogQ = usePremiumAnalyticsCatalog(true);

  const rows: ExportRow[] = [
    {
      key: "votes",
      titleKey: "premium.exportVotesTitle",
      hasData: (catalogQ.data?.votes.totalResponses ?? 0) > 0,
    },
    {
      key: "consultations",
      titleKey: "premium.exportConsultationsTitle",
      hasData: (catalogQ.data?.consultations.length ?? 0) > 0,
    },
    {
      key: "polls",
      titleKey: "premium.exportPollsTitle",
      hasData: (catalogQ.data?.polls.length ?? 0) > 0,
    },
  ];

  const anyData = rows.some((row) => row.hasData);

  if (catalogQ.isPending) {
    return (
      <View className="mx-5 items-center py-10">
        <ActivityIndicator color={APP_PRIMARY} size="large" />
      </View>
    );
  }

  if (!anyData) {
    return (
      <View className="mx-5">
        <EmptyStateCard
          icon="file-download"
          title={t("premium.exportsEmptyTitle")}
          message={t("premium.exportsEmptyBody")}
        />
      </View>
    );
  }

  return (
    <View className="mx-5">
      <View className="mb-4 p-4" style={APP_CARD_SHELL}>
        <View className="flex-row items-start gap-2">
          <MaterialIcons name="privacy-tip" size={20} color={APP_PRIMARY} />
          <Text className="flex-1 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("premium.exportsPrivacyWarning")}
          </Text>
        </View>
      </View>

      {rows.map((row) => (
        <View key={row.key} className="mb-4 p-4" style={APP_CARD_SHELL}>
          <Text className="font-heading text-[16px]" style={{ color: APP_PRIMARY }}>
            {t(row.titleKey)}
          </Text>
          {!row.hasData ? (
            <Text className="mt-2 text-sm" style={{ color: APP_INK_MUTED }}>
              {t("premium.exportNoData")}
            </Text>
          ) : (
            <View className="mt-3 flex-row gap-3">
              <Pressable
                disabled={exporting || !row.hasData}
                onPress={() => onExport("csv")}
                className="h-[44px] flex-1 items-center justify-center rounded-[12px]"
                style={{
                  backgroundColor: APP_SURFACE_LAVENDER,
                  opacity: exporting || !row.hasData ? 0.6 : 1,
                }}
              >
                <Text className="font-button text-sm" style={{ color: APP_PRIMARY }}>
                  {t("premium.exportCsv")}
                </Text>
              </Pressable>
              <Pressable
                disabled={exporting || !row.hasData}
                onPress={() => onExport("pdf")}
                className="h-[44px] flex-1 items-center justify-center rounded-[12px]"
                style={{
                  backgroundColor: APP_SURFACE_LAVENDER,
                  opacity: exporting || !row.hasData ? 0.6 : 1,
                }}
              >
                <Text className="font-button text-sm" style={{ color: APP_PRIMARY }}>
                  {t("premium.exportPdf")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
