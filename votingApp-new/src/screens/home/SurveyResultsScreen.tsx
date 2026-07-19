import { useQuery } from "@tanstack/react-query";
import { useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { CardSectionHeader } from "../../components/ui/CardSectionHeader";
import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import {
  fetchSurveyResults,
  type SurveyResultsBucket,
} from "../../services/surveyService";
import { surveyDisplayTitle } from "../../utils/surveyDisplay";
import { isScaleResponseType } from "../../types/surveyResponses";

type R = RouteProp<HomeStackParamList, "SurveyResults">;
type TabKey = "municipality" | "region" | "national";

function bucketHasData(b: SurveyResultsBucket | null | undefined): boolean {
  if (!b || b.hidden) return false;
  return (b.response_count ?? 0) > 0;
}

function bucketVoteCount(b: SurveyResultsBucket | null | undefined): number {
  if (!b) return 0;
  return Number(b.response_count) || 0;
}

function ScaleResults({ bucket }: { bucket: SurveyResultsBucket }) {
  const { t } = useTranslation();
  const avg = bucket.avg_rating;
  const dist = [1, 2, 3, 4, 5].map((i) => {
    const key = `count_${i}` as keyof SurveyResultsBucket;
    return Number(bucket[key]) || 0;
  });
  const max = Math.max(1, ...dist);

  return (
    <View className="px-4 py-4">
      {avg != null ? (
        <View className="mb-4 items-center">
          <Text className="text-4xl font-heading" style={{ color: APP_PRIMARY }}>
            {Number(avg).toFixed(1)}
          </Text>
          <Text className="text-sm" style={{ color: APP_INK_MUTED }}>
            {t("surveys.avgLabel")} · n={bucket.response_count ?? 0}
          </Text>
        </View>
      ) : null}
      <Text className="mb-2 text-sm font-semibold" style={{ color: APP_INK_MUTED }}>
        {t("surveys.distributionTitle")}
      </Text>
      {dist.map((count, idx) => (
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
    </View>
  );
}

function BinaryResults({ bucket }: { bucket: SurveyResultsBucket }) {
  const { t } = useTranslation();
  return (
    <View className="px-4 py-4">
      <Text className="text-center text-lg font-heading">
        {t("surveyResults.yesPct", { pct: bucket.pct_yes ?? 0 })}
      </Text>
      <Text className="mt-2 text-center text-lg font-heading text-red-800">
        {t("surveyResults.noPct", { pct: bucket.pct_no ?? 0 })}
      </Text>
      <Text className="mt-3 text-center text-sm" style={{ color: APP_INK_MUTED }}>
        {t("surveyResults.dontKnowCount", { count: bucket.count_unknown ?? 0 })}
      </Text>
      <Text className="mt-1 text-center text-xs" style={{ color: APP_INK_MUTED }}>
        n={bucket.response_count ?? 0}
      </Text>
    </View>
  );
}

export function SurveyResultsScreen() {
  const { t, i18n } = useTranslation();
  const { params } = useRoute<R>();
  const [tab, setTab] = useState<TabKey>("national");

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["surveyResults", params.surveyId],
    queryFn: () => fetchSurveyResults(params.surveyId),
  });

  const tabs = useMemo(
    (): { key: TabKey; label: string }[] => [
      { key: "municipality", label: t("surveyResults.tabMunicipality") },
      { key: "region", label: t("surveyResults.tabRegion") },
      { key: "national", label: t("surveyResults.tabNational") },
    ],
    [t],
  );

  const bucket =
    tab === "municipality"
      ? data?.municipality
      : tab === "region"
        ? data?.region
        : data?.national;

  const isScale = isScaleResponseType(
    data?.responseType ?? params.responseType,
  );

  if (isPending) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color={APP_PRIMARY} />
      </View>
    );
  }

  if (isError || !data) {
    return (
      <DetailScreenLayout>
        <Text className="text-center text-red-700">
          {error instanceof Error ? error.message : t("common.tryLater")}
        </Text>
      </DetailScreenLayout>
    );
  }

  if (!data.resultsVisible) {
    return (
      <DetailScreenLayout>
        <View style={APP_CARD_SHELL} className="p-4">
          <Text className="text-center" style={{ color: APP_INK_MUTED }}>
            {t("surveyResults.hidden")}
          </Text>
        </View>
      </DetailScreenLayout>
    );
  }

  const anyVisible =
    bucketHasData(data.municipality) ||
    bucketHasData(data.region) ||
    bucketHasData(data.national);

  const questionTitle = surveyDisplayTitle(
    t,
    {
      surveyText: params.surveyText,
      questionText: params.questionText,
      topicNameKey: params.topicNameKey,
    },
    i18n.language,
  );

  const tabVoteCount = bucketVoteCount(bucket);

  return (
    <DetailScreenLayout paddingBottom={32}>
      <Text className="mb-3 text-lg font-heading text-neutral-900">
        {questionTitle}
      </Text>

      <View className="mb-4 flex-row rounded-[12px] p-1" style={APP_CARD_SHELL}>
        {tabs.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => setTab(item.key)}
            className="flex-1 rounded-[10px] py-2.5"
            style={{
              backgroundColor: tab === item.key ? APP_PRIMARY : "transparent",
            }}
          >
            <Text
              className="text-center text-xs font-semibold"
              style={{
                color: tab === item.key ? "#fff" : APP_INK_MUTED,
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="overflow-hidden" style={APP_CARD_SHELL}>
        <CardSectionHeader
          title={
            tabVoteCount > 0
              ? t("surveyResults.resultsTitleWithCount", { count: tabVoteCount })
              : t("surveyResults.resultsTitle")
          }
        />
        {!anyVisible ? (
          <Text className="px-4 py-6 text-center text-sm" style={{ color: APP_INK_MUTED }}>
            {t("surveyResults.noVotesYet")}
          </Text>
        ) : !bucketHasData(bucket) ? (
          <Text className="px-4 py-6 text-center text-sm" style={{ color: APP_INK_MUTED }}>
            {t("surveyResults.noVotesInTab")}
          </Text>
        ) : isScale ? (
          <ScaleResults bucket={bucket!} />
        ) : (
          <BinaryResults bucket={bucket!} />
        )}
      </View>
    </DetailScreenLayout>
  );
}
