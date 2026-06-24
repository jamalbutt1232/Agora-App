import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { EmptyStateCard } from "../analytics/EmptyStateCard";
import { FilterChipRow } from "../analytics/FilterChipRow";
import { StatCard } from "../analytics/StatCard";
import { PrimaryCta } from "../ui/PrimaryCta";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import {
  usePremiumAnalyticsCatalog,
  usePremiumInsights,
  type AnalyticsSource,
  type BallotCatalogItem,
} from "../../services/politicianPremiumService";
import {
  sectionToAnalyticsSource,
  type PremiumAnalyticsSection,
} from "../../types/premiumNavigation";
import {
  asBucketArray,
  bucketsToBarItems,
  bucketsToLinePoints,
  bucketsToTerritoryItems,
  formatPeriodLabel,
  hasVisibleBuckets,
  hasVisibleTrendBuckets,
  safeBallotTitle,
  translateGenderLabel,
} from "../../utils/premiumAnalytics";
import { SimpleBarChart } from "./SimpleBarChart";
import { SimpleLineChart } from "./SimpleLineChart";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

type Props = {
  section: Extract<PremiumAnalyticsSection, "votes" | "consultations" | "polls">;
};

function BallotPicker({
  items,
  selectedId,
  onSelect,
  allLabel,
}: {
  items: BallotCatalogItem[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  allLabel: string;
}) {
  if (!items.length) return null;
  const chipOptions: { value: string; label: string }[] = [
    { value: "all", label: allLabel },
    ...items.map((item) => {
      const title = safeBallotTitle(item.title);
      return {
        value: String(item.ballotId),
        label: title.length > 28 ? `${title.slice(0, 28)}…` : title,
      };
    }),
  ];
  const selectedValue = selectedId == null ? "all" : String(selectedId);
  return (
    <FilterChipRow
      options={chipOptions}
      value={selectedValue}
      onChange={(value) => onSelect(value === "all" ? null : Number(value))}
    />
  );
}

function LoadingCard() {
  return (
    <View className="mx-5 items-center py-12">
      <ActivityIndicator color={APP_PRIMARY} size="large" />
    </View>
  );
}

export function PremiumSectionAnalytics({ section }: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const source = sectionToAnalyticsSource(section) as AnalyticsSource;
  const [ballotId, setBallotId] = useState<number | null>(null);
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  const [territoryLevel, setTerritoryLevel] = useState<"province" | "municipality">("province");

  const catalogQ = usePremiumAnalyticsCatalog(true);
  const insightsQ = usePremiumInsights({ source, ballotId, period, territoryLevel }, true);

  const insufficient = t("premium.insufficientData");
  const noVisible = t("premium.noVisibleData");
  const noTrend = t("premium.noTrendData");
  const anonymityHint = t("premium.anonymityHint");

  const ballotItems = useMemo(() => {
    const catalog = catalogQ.data;
    if (!catalog) return [];
    if (source === "consultation") return catalog.consultations ?? [];
    if (source === "poll") return catalog.polls ?? [];
    return [];
  }, [catalogQ.data, source]);

  const sectionEmpty = useMemo(() => {
    const catalog = catalogQ.data;
    if (!catalog) return false;
    if (source === "votes") {
      return (catalog.votes?.totalResponses ?? 0) === 0;
    }
    return ballotItems.length === 0;
  }, [ballotItems.length, catalogQ.data, source]);

  const insights = insightsQ.data;
  const genderRows = asBucketArray(insights?.gender).map((row) => ({
    ...row,
    gender: translateGenderLabel(String(row.gender ?? ""), t),
  }));

  const ageBars = bucketsToBarItems(insights?.age, "ageGroup", insufficient);
  const genderBars = bucketsToBarItems(genderRows, "gender", insufficient);
  const territoryBars = bucketsToTerritoryItems(insights?.territory, insufficient);
  const trendLine = bucketsToLinePoints(insights?.trends, insufficient, (p) =>
    formatPeriodLabel(p, t),
  );
  const ratingBars = bucketsToBarItems(insights?.ratingDistribution, "label", insufficient);

  const summary = insights?.summary;
  const yesNoLabel = `${summary?.yesVotes ?? 0} / ${summary?.noVotes ?? 0}`;

  const hasDemographics =
    hasVisibleBuckets(insights?.age) || hasVisibleBuckets(insights?.gender);
  const hasTerritory = hasVisibleBuckets(insights?.territory);
  const hasTrend = hasVisibleTrendBuckets(insights?.trends);
  const hasRating =
    source === "poll" && hasVisibleBuckets(insights?.ratingDistribution);

  const emptyKey =
    section === "votes"
      ? "premium.emptyVotesAnalytics"
      : section === "consultations"
        ? "premium.emptyConsultationsAnalytics"
        : "premium.emptyPollsAnalytics";

  const topBallot = useMemo(() => {
    if (!ballotItems.length) return null;
    return [...ballotItems].sort(
      (a, b) => (b.responseCount ?? 0) - (a.responseCount ?? 0),
    )[0];
  }, [ballotItems]);

  if (catalogQ.isPending) {
    return <LoadingCard />;
  }

  if (catalogQ.isError) {
    return (
      <View className="mx-5">
        <EmptyStateCard
          icon="error-outline"
          title={t("common.errorTitle")}
          message={t("premium.loadError")}
        />
        <View className="mt-4">
          <PrimaryCta label={t("premium.retry")} onPress={() => void catalogQ.refetch()} />
        </View>
      </View>
    );
  }

  if (sectionEmpty) {
    return (
      <View className="mx-5">
        <EmptyStateCard icon="insights" title={t(emptyKey)} message={t("premium.emptySectionHint")} />
      </View>
    );
  }

  return (
    <View className="mx-5">
      <View className="mb-4 p-4" style={APP_CARD_SHELL}>
        <View className="flex-row items-start gap-2">
          <MaterialIcons name="privacy-tip" size={20} color={APP_PRIMARY} />
          <Text className="flex-1 text-xs leading-5" style={{ color: APP_INK_MUTED }}>
            {t("premium.privacyNote")}
          </Text>
        </View>
      </View>

      {source !== "votes" ? (
        <View className="mb-4 p-4" style={APP_CARD_SHELL}>
          <Text className="text-sm font-medium text-neutral-700">{t("premium.filterBallotLabel")}</Text>
          <BallotPicker
            items={ballotItems}
            selectedId={ballotId}
            onSelect={setBallotId}
            allLabel={t("premium.filterAllBallots")}
          />
          {topBallot && ballotId == null ? (
            <Text className="mt-3 text-xs" style={{ color: APP_INK_MUTED }}>
              {t("premium.topPerformingItem", {
                title: safeBallotTitle(topBallot.title),
              })}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View className="mb-4 p-4" style={APP_CARD_SHELL}>
        <Text className="font-heading text-[15px]" style={{ color: APP_PRIMARY }}>
          {t("premium.filtersTitle")}
        </Text>
        <FilterChipRow
          options={[
            { value: "weekly", label: t("premium.weekly") },
            { value: "monthly", label: t("premium.monthly") },
          ]}
          value={period}
          onChange={setPeriod}
        />
        <FilterChipRow
          options={[
            { value: "province", label: t("premium.filterProvince") },
            { value: "municipality", label: t("premium.filterMunicipality") },
          ]}
          value={territoryLevel}
          onChange={setTerritoryLevel}
        />

        {insightsQ.isPending ? (
          <ActivityIndicator color={APP_PRIMARY} style={{ marginTop: 16 }} />
        ) : insightsQ.isError ? (
          <View className="mt-4">
            <Text className="text-sm text-red-600">{t("premium.loadError")}</Text>
            <View className="mt-3">
              <PrimaryCta label={t("premium.retry")} onPress={() => void insightsQ.refetch()} />
            </View>
          </View>
        ) : (
          <>
            <View className="mt-4 flex-row flex-wrap gap-2">
              <StatCard
                label={t("premium.statTotalResponses")}
                value={String(summary?.totalResponses ?? 0)}
              />
              <StatCard
                label={t("premium.statUniqueVoters")}
                value={String(summary?.uniqueVoters ?? 0)}
              />
              <StatCard
                label={t("premium.statAvgAge")}
                value={
                  summary?.avgAge != null ? String(summary.avgAge) : t("premium.statNotAvailable")
                }
              />
              {source === "votes" ? (
                <StatCard label={t("premium.statYesNo")} value={yesNoLabel} />
              ) : null}
              {source === "consultation" || source === "poll" ? (
                <StatCard
                  label={t("premium.statPublishedCount")}
                  value={String(ballotItems.length)}
                />
              ) : null}
            </View>

            <SimpleLineChart
              title={t("premium.trendsTitle")}
              points={trendLine}
              emptyLabel={noTrend}
            />

            {!hasDemographics && !hasTerritory && !hasRating && !hasTrend ? (
              <View className="mt-4">
                <EmptyStateCard
                  icon="bar-chart"
                  title={t("premium.noVisibleData")}
                  message={anonymityHint}
                />
              </View>
            ) : (
              <>
                <SimpleBarChart
                  title={t("premium.ageTitle")}
                  items={ageBars}
                  emptyLabel={noVisible}
                  hideWhenEmpty
                />
                <SimpleBarChart
                  title={t("premium.genderTitle")}
                  items={genderBars}
                  emptyLabel={noVisible}
                  hideWhenEmpty
                />
                <SimpleBarChart
                  title={t("premium.territoryTitle")}
                  items={territoryBars}
                  emptyLabel={noVisible}
                  maxBars={10}
                  hideWhenEmpty
                />
                {source === "poll" ? (
                  <SimpleBarChart
                    title={t("premium.ratingDistributionTitle")}
                    items={ratingBars}
                    emptyLabel={noVisible}
                    hideWhenEmpty
                  />
                ) : null}
              </>
            )}
          </>
        )}
      </View>

      {source === "votes" ? (
        <View className="mb-4 p-4" style={APP_CARD_SHELL}>
          <Text className="font-heading text-[16px]">{t("premium.mapTitle")}</Text>
          <Text className="mt-1 text-sm" style={{ color: APP_INK_MUTED }}>
            {t("premium.mapBody")}
          </Text>
          <Pressable
            onPress={() => navigation.navigate("PremiumMap")}
            className="mt-3 h-[44px] items-center justify-center rounded-[12px]"
            style={{ backgroundColor: APP_SURFACE_LAVENDER }}
          >
            <Text className="font-button" style={{ color: APP_PRIMARY }}>
              {t("premium.mapCta")}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
