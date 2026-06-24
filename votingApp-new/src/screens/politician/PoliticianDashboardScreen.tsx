import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Text, useWindowDimensions, View } from "react-native";

import { AnalyticsSectionHeader } from "../../components/analytics/AnalyticsSectionHeader";
import { EmptyStateCard } from "../../components/analytics/EmptyStateCard";
import { StatCard } from "../../components/analytics/StatCard";
import { ApprovalIndexCard } from "../../components/charts/ApprovalIndexCard";
import { ScaleDistributionCard } from "../../components/charts/ScaleDistributionCard";
import { TrendBarChart } from "../../components/charts/TrendBarChart";
import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { StateCard } from "../../components/ui/StateCard";
import { APP_CARD_SHELL } from "../../constants/appTheme";
import { APP_PRIMARY } from "../../constants/appTheme";
import { useVerifiedPolitician } from "../../hooks/useVerifiedPolitician";
import type { HomeStackParamList } from "../../navigation/types";
import {
  usePoliticianDashboard,
  type PoliticianDashboardConsultation,
  type PoliticianDashboardPoll,
} from "../../services/politicianDashboardService";
import type { PremiumAnalyticsSection } from "../../types/premiumNavigation";
import { isScaleResponseType } from "../../types/surveyResponses";
import { trendRowsToMerged } from "../../utils/publicFigureCharts";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

function hasTrendActivity(trend: { freq?: number }[]): boolean {
  return trend.some((row) => (row.freq ?? 0) > 0);
}

function pickTopConsultation(items: PoliticianDashboardConsultation[]) {
  if (items.length === 0) return null;
  return [...items].sort((a, b) => b.votes.totalVotes - a.votes.totalVotes)[0];
}

function pickTopPoll(items: PoliticianDashboardPoll[]) {
  if (items.length === 0) return null;
  return [...items].sort((a, b) => b.votes.totalVotes - a.votes.totalVotes)[0];
}

function DashboardSection({
  title,
  summary,
  emptyTitle,
  emptyMessage,
  hasData,
  stats,
  chart,
  analyticsSection,
}: {
  title: string;
  summary: string;
  emptyTitle: string;
  emptyMessage: string;
  hasData: boolean;
  stats?: ReactNode;
  chart?: ReactNode;
  analyticsSection: PremiumAnalyticsSection;
}) {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();

  return (
    <View className="mb-6">
      <AnalyticsSectionHeader title={title} summary={summary} />
      <View style={APP_CARD_SHELL} className="p-4">
        {!hasData ? (
          <EmptyStateCard icon="insights" title={emptyTitle} message={emptyMessage} />
        ) : (
          <>
            {stats}
            {chart}
          </>
        )}
        <View className="mt-4">
          <PrimaryCta
            label={t("politicianDashboard.seeInsights")}
            onPress={() =>
              navigation.navigate("Premium", {
                section: analyticsSection,
                origin: "dashboard",
              })
            }
            icon="workspace-premium"
            variant="outline"
            className="h-[48px] w-full"
          />
        </View>
      </View>
    </View>
  );
}

function ConsultationPreview({ item }: { item: PoliticianDashboardConsultation }) {
  const { t } = useTranslation();
  const { yesVotes, noVotes } = item.votes;
  return (
    <View>
      <Text className="mb-2 font-heading text-[15px] text-neutral-900">{item.title}</Text>
      <ApprovalIndexCard
        likes={yesVotes}
        dislikes={noVotes}
        title={t("politicianDashboard.consultationVotesTitle")}
        likesLabel={t("questionDetail.yes")}
        dislikesLabel={t("questionDetail.no")}
        centerHint={t("politicianDashboard.yesShare")}
      />
    </View>
  );
}

function PollPreview({ item }: { item: PoliticianDashboardPoll }) {
  const { t } = useTranslation();
  const scale = isScaleResponseType(item.responseType);
  const { yesVotes, noVotes, totalVotes, avgRating, count1, count2, count3, count4, count5 } =
    item.votes;

  return (
    <View>
      <Text className="mb-2 font-heading text-[15px] text-neutral-900">
        {item.title || item.questionText}
      </Text>
      {scale ? (
        <ScaleDistributionCard
          title={t("politicianDashboard.pollVotesTitle")}
          avgRating={avgRating}
          totalVotes={totalVotes}
          counts={[count1 ?? 0, count2 ?? 0, count3 ?? 0, count4 ?? 0, count5 ?? 0]}
        />
      ) : (
        <ApprovalIndexCard
          likes={yesVotes}
          dislikes={noVotes}
          title={t("politicianDashboard.pollVotesTitle")}
          likesLabel={t("surveys.yes")}
          dislikesLabel={t("surveys.no")}
          centerHint={t("politicianDashboard.yesShare")}
        />
      )}
    </View>
  );
}

export function PoliticianDashboardScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const chartW = Math.max(200, width - 72);
  const { isVerifiedPolitician, loading: politicianLoading } = useVerifiedPolitician();
  const dashboardQ = usePoliticianDashboard(isVerifiedPolitician);

  const trendMerged = useMemo(
    () => trendRowsToMerged(dashboardQ.data?.publicFigure?.trend ?? []),
    [dashboardQ.data?.publicFigure?.trend],
  );

  if (politicianLoading || dashboardQ.isPending) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color={APP_PRIMARY} />
      </View>
    );
  }

  if (!isVerifiedPolitician) {
    return (
      <DetailScreenLayout paddingBottom={36}>
        <StateCard
          icon="lock"
          title={t("politicianDashboard.verifiedOnlyTitle")}
          message={t("politicianDashboard.verifiedOnlyBody")}
        />
      </DetailScreenLayout>
    );
  }

  if (dashboardQ.isError) {
    return (
      <DetailScreenLayout paddingBottom={36}>
        <StateCard
          icon="error-outline"
          title={t("common.errorTitle")}
          message={
            dashboardQ.error instanceof Error
              ? dashboardQ.error.message
              : t("common.tryLater")
          }
        />
        <View className="mt-4">
          <PrimaryCta label={t("common.retry")} onPress={() => void dashboardQ.refetch()} />
        </View>
      </DetailScreenLayout>
    );
  }

  const pf = dashboardQ.data?.publicFigure;
  const consultations = dashboardQ.data?.consultations ?? [];
  const polls = dashboardQ.data?.polls ?? [];
  const topConsultation = pickTopConsultation(consultations);
  const topPoll = pickTopPoll(polls);

  const pfHasVotes = pf ? pf.likes + pf.dislikes > 0 : false;
  const pfHasTrend = pf ? hasTrendActivity(pf.trend) : false;

  const consultationVotes = consultations.reduce((sum, item) => sum + item.votes.totalVotes, 0);
  const pollVotes = polls.reduce((sum, item) => sum + item.votes.totalVotes, 0);

  return (
    <DetailScreenLayout paddingBottom={36}>
      <DashboardSection
        title={t("politicianDashboard.publicFigureSection")}
        summary={t("politicianDashboard.votesSectionSummary")}
        emptyTitle={t("politicianDashboard.emptyVotesTitle")}
        emptyMessage={t("politicianDashboard.emptyVotesBody")}
        hasData={Boolean(pf && (pfHasVotes || pfHasTrend))}
        analyticsSection="votes"
        stats={
          pf ? (
            <View className="mb-3 flex-row flex-wrap gap-2">
              <StatCard label={t("figureDetail.likesShort")} value={String(pf.likes)} />
              <StatCard label={t("figureDetail.dislikesShort")} value={String(pf.dislikes)} />
              <StatCard
                label={t("politicianDashboard.goldenVotesLabel")}
                value={String(pf.goldenVotes)}
              />
            </View>
          ) : null
        }
        chart={
          pf && pfHasTrend ? (
            <View className="mt-2">
              {pf.name ? (
                <Text className="mb-2 font-heading text-[15px] text-neutral-900">{pf.name}</Text>
              ) : null}
              <TrendBarChart data={trendMerged} width={chartW} height={300} embedded />
            </View>
          ) : pf && pfHasVotes ? (
            <View className="mt-2">
              <ApprovalIndexCard likes={pf.likes} dislikes={pf.dislikes} />
            </View>
          ) : null
        }
      />

      <DashboardSection
        title={t("politicianDashboard.consultationsSection")}
        summary={t("politicianDashboard.consultationsSectionSummary")}
        emptyTitle={t("politicianDashboard.emptyConsultationsTitle")}
        emptyMessage={t("politicianDashboard.emptyConsultationsBody")}
        hasData={consultations.length > 0}
        analyticsSection="consultations"
        stats={
          consultations.length > 0 ? (
          <View className="mb-3 flex-row flex-wrap gap-2">
            <StatCard
              label={t("politicianDashboard.publishedCountLabel")}
              value={String(consultations.length)}
            />
            <StatCard
              label={t("politicianDashboard.totalResponsesLabel")}
              value={String(consultationVotes)}
            />
          </View>
          ) : null
        }
        chart={
          topConsultation && consultationVotes > 0 ? (
            <ConsultationPreview item={topConsultation} />
          ) : consultations.length > 0 ? (
            <EmptyStateCard
              icon="how-to-vote"
              title={t("politicianDashboard.noVotesYetTitle")}
              message={t("politicianDashboard.noVotesYetBody")}
            />
          ) : null
        }
      />

      <DashboardSection
        title={t("politicianDashboard.pollsSection")}
        summary={t("politicianDashboard.pollsSectionSummary")}
        emptyTitle={t("politicianDashboard.emptyPollsTitle")}
        emptyMessage={t("politicianDashboard.emptyPollsBody")}
        hasData={polls.length > 0}
        analyticsSection="polls"
        stats={
          polls.length > 0 ? (
          <View className="mb-3 flex-row flex-wrap gap-2">
            <StatCard
              label={t("politicianDashboard.publishedCountLabel")}
              value={String(polls.length)}
            />
            <StatCard
              label={t("politicianDashboard.totalResponsesLabel")}
              value={String(pollVotes)}
            />
          </View>
          ) : null
        }
        chart={
          topPoll && pollVotes > 0 ? (
            <PollPreview item={topPoll} />
          ) : polls.length > 0 ? (
            <EmptyStateCard
              icon="poll"
              title={t("politicianDashboard.noVotesYetTitle")}
              message={t("politicianDashboard.noVotesYetBody")}
            />
          ) : null
        }
      />
    </DetailScreenLayout>
  );
}
