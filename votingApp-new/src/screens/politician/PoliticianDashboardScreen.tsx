import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Text, useWindowDimensions, View } from "react-native";

import { ApprovalIndexCard } from "../../components/charts/ApprovalIndexCard";
import { ScaleDistributionCard } from "../../components/charts/ScaleDistributionCard";
import { TrendBarChart } from "../../components/charts/TrendBarChart";
import { CardSectionHeader } from "../../components/ui/CardSectionHeader";
import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { StateCard } from "../../components/ui/StateCard";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { useVerifiedPolitician } from "../../hooks/useVerifiedPolitician";
import type { HomeStackParamList } from "../../navigation/types";
import {
  usePoliticianDashboard,
  type PoliticianDashboardConsultation,
  type PoliticianDashboardPoll,
} from "../../services/politicianDashboardService";
import { trendRowsToMerged } from "../../utils/publicFigureCharts";
import { isScaleResponseType } from "../../types/surveyResponses";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

function InsightsButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="mt-3 px-1">
      <PrimaryCta
        label={t("politicianDashboard.seeInsights")}
        onPress={onPress}
        icon="workspace-premium"
        variant="outline"
        className="h-[48px] w-full"
      />
    </View>
  );
}

function ConsultationChart({ item }: { item: PoliticianDashboardConsultation }) {
  const { t } = useTranslation();
  const { yesVotes, noVotes } = item.votes;
  return (
    <View className="mb-4">
      <Text className="mb-2 px-1 font-heading text-[16px] text-neutral-900">
        {item.title}
      </Text>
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

function PollChart({ item }: { item: PoliticianDashboardPoll }) {
  const { t } = useTranslation();
  const scale = isScaleResponseType(item.responseType);
  const { yesVotes, noVotes, totalVotes, avgRating, count1, count2, count3, count4, count5 } =
    item.votes;

  return (
    <View className="mb-4">
      <Text className="mb-2 px-1 font-heading text-[16px] text-neutral-900">
        {item.title || item.questionText}
      </Text>
      {scale ? (
        <ScaleDistributionCard
          title={t("politicianDashboard.pollVotesTitle")}
          avgRating={avgRating}
          totalVotes={totalVotes}
          counts={[
            count1 ?? 0,
            count2 ?? 0,
            count3 ?? 0,
            count4 ?? 0,
            count5 ?? 0,
          ]}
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
  const navigation = useNavigation<Nav>();
  const { width } = useWindowDimensions();
  const chartW = Math.max(200, width - 40);
  const { isVerifiedPolitician, loading: politicianLoading } = useVerifiedPolitician();
  const dashboardQ = usePoliticianDashboard(isVerifiedPolitician);

  const trendMerged = useMemo(
    () => trendRowsToMerged(dashboardQ.data?.publicFigure?.trend ?? []),
    [dashboardQ.data?.publicFigure?.trend],
  );

  function openPremium() {
    navigation.navigate("Premium");
  }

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

  return (
    <DetailScreenLayout paddingBottom={36}>
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <View
          className="px-4 py-3"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <Text className="text-center font-heading text-base" style={{ color: APP_PRIMARY }}>
            {t("politicianDashboard.intro")}
          </Text>
        </View>
      </View>

      <CardSectionHeader title={t("politicianDashboard.publicFigureSection")} />
      {pf ? (
        <View className="mb-6">
          <Text className="mb-2 px-1 font-heading text-[17px] text-neutral-900">
            {pf.name}
          </Text>
          <ApprovalIndexCard likes={pf.likes} dislikes={pf.dislikes} />
          <View className="mt-4">
            <TrendBarChart data={trendMerged} width={chartW} height={360} embedded />
          </View>
          <InsightsButton onPress={openPremium} />
        </View>
      ) : (
        <View className="mb-6 px-1">
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("politicianDashboard.noPublicFigure")}
          </Text>
        </View>
      )}

      <CardSectionHeader title={t("politicianDashboard.consultationsSection")} />
      {consultations.length === 0 ? (
        <View className="mb-6 px-1">
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("politicianDashboard.noPublishedConsultations")}
          </Text>
        </View>
      ) : (
        consultations.map((item) => (
          <View key={item.id}>
            <ConsultationChart item={item} />
            <InsightsButton onPress={openPremium} />
          </View>
        ))
      )}

      <CardSectionHeader title={t("politicianDashboard.pollsSection")} />
      {polls.length === 0 ? (
        <View className="mb-6 px-1">
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("politicianDashboard.noPublishedPolls")}
          </Text>
        </View>
      ) : (
        polls.map((item) => (
          <View key={item.id}>
            <PollChart item={item} />
            <InsightsButton onPress={openPremium} />
          </View>
        ))
      )}

      <View className="mt-2 flex-row items-center justify-center gap-2 px-2">
        <MaterialIcons name="info-outline" size={18} color={APP_PRIMARY} />
        <Text className="flex-1 text-xs leading-5" style={{ color: APP_INK_MUTED }}>
          {t("politicianDashboard.premiumHint")}
        </Text>
      </View>
    </DetailScreenLayout>
  );
}
