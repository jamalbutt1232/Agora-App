import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";

type Props = {
  likes: number;
  dislikes: number;
  title?: string;
  likesLabel?: string;
  dislikesLabel?: string;
  centerHint?: string;
};

/**
 * Live approval index: % likes over total evaluations.
 */
export function ApprovalIndexCard({
  likes,
  dislikes,
  title,
  likesLabel,
  dislikesLabel,
  centerHint,
}: Props) {
  const { t } = useTranslation();
  const total = likes + dislikes;
  const likeShare = total === 0 ? 0 : likes / total;
  const dislikeShare = total === 0 ? 0 : dislikes / total;
  const approvalPct =
    total === 0 ? null : Math.round((likes / total) * 1000) / 10;
  const headerTitle = title ?? t("figureDetail.approvalIndexTitle");
  const yesLabel = likesLabel ?? t("figureDetail.likesShort");
  const noLabel = dislikesLabel ?? t("figureDetail.dislikesShort");
  const centerText = centerHint ?? t("figureDetail.approvalYesShare");

  return (
    <View className="overflow-hidden" style={APP_CARD_SHELL}>
      <View
        className="px-4 py-3"
        style={{ backgroundColor: APP_SURFACE_LAVENDER }}
      >
        <Text
          className="text-center text-base font-heading"
          style={{ color: APP_PRIMARY }}
        >
          {headerTitle}
        </Text>
      </View>

      <View className="px-4 py-4">
        {total === 0 ? (
          <Text
            className="text-center text-sm leading-5"
            style={{ color: APP_INK_MUTED }}
          >
            {t("figureDetail.approvalNoData")}
          </Text>
        ) : (
          <>
            <View className="flex-row items-stretch justify-between">
              <View className="flex-1 flex-row items-center">
                <View
                  className="h-11 w-1 rounded-full"
                  style={{ backgroundColor: APP_PRIMARY }}
                />
                <View className="ml-3">
                  <Text className="text-2xl font-heading text-neutral-900">
                    {likes}
                  </Text>
                  <Text className="text-xs" style={{ color: APP_INK_MUTED }}>
                    {yesLabel}
                  </Text>
                </View>
              </View>

              <View className="items-center justify-center px-2">
                <Text
                  className="text-3xl font-heading"
                  style={{ color: APP_PRIMARY }}
                >
                  {approvalPct}%
                </Text>
                <Text
                  className="max-w-[88px] text-center text-[11px] leading-4"
                  style={{ color: APP_INK_MUTED }}
                >
                  {centerText}
                </Text>
              </View>

              <View className="flex-1 flex-row items-center justify-end">
                <View className="items-end">
                  <Text className="text-2xl font-heading text-neutral-900">
                    {dislikes}
                  </Text>
                  <Text className="text-xs" style={{ color: APP_INK_MUTED }}>
                    {noLabel}
                  </Text>
                </View>
                <View
                  className="ml-3 h-11 w-1 rounded-full"
                  style={{ backgroundColor: "#b91c1c" }}
                />
              </View>
            </View>

            <View
              className="mt-4 h-3.5 w-full flex-row overflow-hidden rounded-full"
              style={{ backgroundColor: `${APP_PRIMARY}12` }}
            >
              <View
                style={{
                  flex: Math.max(likeShare, 0.001),
                  backgroundColor: APP_PRIMARY,
                }}
              />
              <View
                style={{
                  flex: Math.max(dislikeShare, 0.001),
                  backgroundColor: "#b91c1c",
                }}
              />
            </View>

            <Text
              className="mt-3 text-center text-xs leading-4"
              style={{ color: APP_INK_MUTED }}
            >
              {t("figureDetail.totalEvaluations", { count: total })}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}