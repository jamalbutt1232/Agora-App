import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";

type Props = {
  title?: string;
  avgRating?: number | null;
  counts: [number, number, number, number, number];
  totalVotes: number;
};

export function ScaleDistributionCard({
  title,
  avgRating,
  counts,
  totalVotes,
}: Props) {
  const { t } = useTranslation();
  const max = Math.max(1, ...counts);

  return (
    <View className="overflow-hidden" style={APP_CARD_SHELL}>
      {title ? (
        <View
          className="px-4 py-3"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <Text
            className="text-center text-base font-heading"
            style={{ color: APP_PRIMARY }}
          >
            {title}
          </Text>
        </View>
      ) : null}
      <View className="px-4 py-4">
        {totalVotes === 0 ? (
          <Text
            className="text-center text-sm leading-5"
            style={{ color: APP_INK_MUTED }}
          >
            {t("figureDetail.approvalNoData")}
          </Text>
        ) : (
          <>
            {avgRating != null ? (
              <View className="mb-4 items-center">
                <Text className="text-3xl font-heading" style={{ color: APP_PRIMARY }}>
                  {avgRating.toFixed(1)}
                </Text>
                <Text className="text-sm" style={{ color: APP_INK_MUTED }}>
                  {t("surveys.avgLabel")} · n={totalVotes}
                </Text>
              </View>
            ) : null}
            {counts.map((count, idx) => (
              <View key={idx} className="mb-2 flex-row items-center gap-2">
                <Text className="w-6 text-sm font-semibold">{idx + 1}</Text>
                <View
                  className="h-3 flex-1 rounded-full"
                  style={{ backgroundColor: `${APP_PRIMARY}18` }}
                >
                  <View
                    className="h-3 rounded-full"
                    style={{
                      width: `${(count / max) * 100}%`,
                      backgroundColor: APP_PRIMARY,
                      minWidth: count > 0 ? 4 : 0,
                    }}
                  />
                </View>
                <Text className="w-8 text-right text-xs" style={{ color: APP_INK_MUTED }}>
                  {count}
                </Text>
              </View>
            ))}
          </>
        )}
      </View>
    </View>
  );
}
