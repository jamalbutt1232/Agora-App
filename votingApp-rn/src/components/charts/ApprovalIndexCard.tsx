import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { colors } from "../../constants/colors";

type Props = {
  likes: number;
  dislikes: number;
};

/**
 * Live approval index: % yes (likes) over total active evaluations — parity with Flutter `pieChart.dart` intent.
 */
export function ApprovalIndexCard({ likes, dislikes }: Props) {
  const { t } = useTranslation();
  const total = likes + dislikes;
  const likeShare = total === 0 ? 0 : likes / total;
  const dislikeShare = total === 0 ? 0 : dislikes / total;
  const approvalPct =
    total === 0 ? null : Math.round((likes / total) * 1000) / 10;

  return (
    <View className="mx-4 mt-4 rounded-xl border border-neutral-200 bg-white p-4">
      <Text className="text-center text-base font-semibold text-neutral-900">
        {t("figureDetail.approvalIndexTitle")}
      </Text>
      {total === 0 ? (
        <Text className="mt-3 text-center text-sm text-neutral-500">
          {t("figureDetail.approvalNoData")}
        </Text>
      ) : (
        <>
          <View className="mt-4 flex-row items-stretch justify-between">
            <View className="flex-1 flex-row items-center">
              <View
                className="h-10 w-1 rounded-full"
                style={{ backgroundColor: colors.primary }}
              />
              <View className="ml-2">
                <Text className="text-2xl font-bold text-neutral-900">
                  {likes}
                </Text>
                <Text className="text-xs text-neutral-600">
                  {t("figureDetail.likesShort")}
                </Text>
              </View>
            </View>
            <View className="items-center justify-center px-2">
              <Text
                className="text-3xl font-bold"
                style={{ color: colors.primary }}
              >
                {approvalPct}%
              </Text>
              <Text className="text-center text-[11px] text-neutral-500">
                {t("figureDetail.approvalYesShare")}
              </Text>
            </View>
            <View className="flex-1 flex-row items-center justify-end">
              <View className="items-end">
                <Text className="text-2xl font-bold text-neutral-900">
                  {dislikes}
                </Text>
                <Text className="text-xs text-neutral-600">
                  {t("figureDetail.dislikesShort")}
                </Text>
              </View>
              <View
                className="ml-2 h-10 w-1 rounded-full"
                style={{ backgroundColor: "#b91c1c" }}
              />
            </View>
          </View>
          <View className="mt-4 h-3 w-full flex-row overflow-hidden rounded-full bg-neutral-100">
            <View
              style={{
                flex: Math.max(likeShare, 0.001),
                backgroundColor: colors.primary,
              }}
            />
            <View
              style={{
                flex: Math.max(dislikeShare, 0.001),
                backgroundColor: "#b91c1c",
              }}
            />
          </View>
          <Text className="mt-2 text-center text-xs text-neutral-500">
            {t("figureDetail.totalEvaluations", { count: total })}
          </Text>
        </>
      )}
    </View>
  );
}
