import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { AvatarImage } from "../../components/common/AvatarImage";
import { publicFigureIsOwnProfile } from "../../components/politician/PoliticianBadges";
import { SkeletonVoteCard } from "../../components/skeleton";
import { ApprovalIndexCard } from "../../components/charts/ApprovalIndexCard";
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
import { usePublicFiguresQuery } from "../../hooks/usePublicFigures";
import { useAuthStore } from "../../store/authStore";
import type { HomeStackParamList } from "../../navigation/types";
import {
  fetchLikesDislikesRanking,
  fetchPublicFigureDetail,
  fetchPublicFigureTrend,
  fetchPublicFigureVotes,
  voteOnPublicFigure,
} from "../../services/publicFigureService";
import { resolveFigureGender } from "../../utils/figureGender";
import { trendRowsToMerged, voteTallies } from "../../utils/publicFigureCharts";
import {
  publicFigureCurrentVote,
  publicFigureGoldenVote,
} from "../../utils/publicFigureVoteState";
import {
  isSamePoliticianVote,
  politicianDislikeDisabled,
  politicianGoldenDisabled,
  politicianLikeDisabled,
} from "../../utils/voteUiState";

type R = RouteProp<HomeStackParamList, "PublicFigureDetail">;

function RankRow({
  icon,
  iconColor,
  iconBg,
  label,
  rank,
  showBorder,
}: {
  icon: "thumb-up" | "thumb-down";
  iconColor: string;
  iconBg: string;
  label: string;
  rank: number;
  showBorder?: boolean;
}) {
  return (
    <View
      className="flex-row items-center justify-between py-3"
      style={
        showBorder
          ? { borderTopWidth: 1, borderTopColor: `${APP_PRIMARY}10` }
          : undefined
      }
    >
      <View className="flex-row items-center gap-3">
        <View
          className="h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: iconBg }}
        >
          <MaterialIcons name={icon} size={20} color={iconColor} />
        </View>
        <Text className="text-[15px] text-neutral-800">{label}</Text>
      </View>
      <View
        className="min-w-[44px] items-center rounded-full px-3 py-1.5"
        style={{ backgroundColor: APP_SURFACE_LAVENDER }}
      >
        <Text className="text-sm font-heading" style={{ color: APP_PRIMARY }}>
          #{rank}
        </Text>
      </View>
    </View>
  );
}

export function PublicFigureDetailScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const chartW = Math.max(200, width - 40);
  const { params } = useRoute<R>();
  const { figureId, name, designation } = params;
  const displayName = name?.trim() || t("figureDetail.headerFallback");
  const qc = useQueryClient();
  const citizenUserId = useAuthStore((s) => s.session?.userId ?? "");
  const figuresQ = usePublicFiguresQuery();
  const listRow = useMemo(
    () => figuresQ.data?.find((f) => f.figureID === figureId),
    [figuresQ.data, figureId],
  );
  const [localVote, setLocalVote] = useState<0 | 1 | null>(null);
  const [localGolden, setLocalGolden] = useState<boolean | null>(null);
  const [localGoldenVoteUsed, setLocalGoldenVoteUsed] = useState<boolean | null>(
    null,
  );

  const detailQ = useQuery({
    queryKey: ["publicFigure", figureId, citizenUserId],
    queryFn: () => fetchPublicFigureDetail(figureId),
    staleTime: 60_000,
  });
  const voteRow = useMemo(
    () => detailQ.data?.[0] ?? listRow,
    [detailQ.data, listRow],
  );
  const currentVote =
    localVote ?? publicFigureCurrentVote(voteRow) ?? publicFigureCurrentVote(listRow);
  const isGolden =
    localGolden ??
    (publicFigureGoldenVote(voteRow) || publicFigureGoldenVote(listRow));

  const pictureUri =
    voteRow?.picture ?? detailQ.data?.[0]?.picture ?? listRow?.picture ?? null;

  const isOwnProfile = publicFigureIsOwnProfile(detailQ.data?.[0] ?? {});
  const [showGoldenHelp, setShowGoldenHelp] = useState(false);

  const votesQ = useQuery({
    queryKey: ["pfVotes", figureId],
    queryFn: () => fetchPublicFigureVotes(figureId),
  });
  const trendQ = useQuery({
    queryKey: ["pfTrend", figureId],
    queryFn: () => fetchPublicFigureTrend(figureId),
  });
  const rankQ = useQuery({
    queryKey: ["pfRanking", figureId],
    queryFn: () => fetchLikesDislikesRanking(figureId),
  });

  const voteMut = useMutation({
    mutationFn: voteOnPublicFigure,
    onSuccess: (data) => {
      if (data.currentVote === 0 || data.currentVote === 1) {
        setLocalVote(data.currentVote);
      }
      setLocalGolden(data.isGoldenVote === 1);
      if (typeof data.goldenVoteUsed === "boolean") {
        setLocalGoldenVoteUsed(data.goldenVoteUsed);
      }
      const isUpdate = data.action === "updated";
      const title = isUpdate
        ? t("figureDetail.voteUpdatedTitle")
        : t("figureDetail.voteOkTitle");
      const left =
        typeof data["votes remaining"] === "number"
          ? t("figureDetail.votesRemaining", {
              count: data["votes remaining"],
            })
          : "";
      appAlert(title, [data.message, left].filter(Boolean).join("\n"));
      void qc.invalidateQueries({ queryKey: ["publicFigures"] });
      void qc.invalidateQueries({ queryKey: ["publicFigure", figureId] });
      void qc.invalidateQueries({ queryKey: ["pfVotes", figureId] });
      void qc.invalidateQueries({ queryKey: ["pfTrend", figureId] });
      void qc.invalidateQueries({ queryKey: ["pfRanking", figureId] });
      void qc.invalidateQueries({ queryKey: ["rankings"] });
    },
    onError: (e: Error) => {
      const msg = e.message.toLowerCase();
      if (msg.includes("cannot vote on your own public profile")) {
        appAlert(t("common.errorTitle"), t("figureDetail.selfVoteBlocked"));
        return;
      }
      if (msg.includes("golden vote already")) {
        appAlert(t("common.errorTitle"), e.message);
        return;
      }
      if (msg.includes("user out of daily votes")) {
        appAlert(t("common.errorTitle"), e.message);
        return;
      }
      appAlert(t("common.errorTitle"), e.message);
    },
  });

  const goldenVoteUsed =
    localGoldenVoteUsed ??
    voteRow?.goldenVoteUsed ??
    listRow?.goldenVoteUsed ??
    false;
  const voteBusy = voteMut.isPending;
  const likeDisabled = politicianLikeDisabled(currentVote, isGolden, voteBusy);
  const dislikeDisabled = politicianDislikeDisabled(
    currentVote,
    isGolden,
    voteBusy,
  );
  const goldenDisabled = politicianGoldenDisabled(
    isGolden,
    goldenVoteUsed,
    voteBusy,
  );

  const likeRanks = rankQ.data?.[0] ?? [];
  const dislikeRanks = rankQ.data?.[1] ?? [];
  const likeRank = likeRanks[0]?.ranking;
  const dislikeRank = dislikeRanks[0]?.ranking;

  const tallies = useMemo(
    () => voteTallies(votesQ.data ?? []),
    [votesQ.data],
  );
  const trendMerged = useMemo(
    () => trendRowsToMerged(trendQ.data ?? []),
    [trendQ.data],
  );

  function castVote(vote: 0 | 1, goldenVote: 0 | 1) {
    if (voteBusy) return;
    if (isSamePoliticianVote(vote, goldenVote, currentVote, isGolden)) {
      return;
    }
    if (goldenVote === 1 && goldenDisabled) {
      appAlert(
        t("common.errorTitle"),
        t("figureDetail.goldenUnavailableHint"),
      );
      return;
    }
    setLocalVote(vote);
    setLocalGolden(goldenVote === 1);
    if (goldenVote === 0) {
      setLocalGolden(false);
      if (isGolden) {
        setLocalGoldenVoteUsed(false);
      }
    }
    voteMut.mutate({ figureID: figureId, vote, goldenVote });
  }

  const likeSelected = currentVote === 1 && !isGolden;
  const dislikeSelected = currentVote === 0 && !isGolden;
  const goldenSelected = isGolden === true;

  const chartsLoading =
    votesQ.isPending || trendQ.isPending || rankQ.isPending;

  function sectionError(q: { isError: boolean; error: unknown }): string | null {
    if (!q.isError) return null;
    return q.error instanceof Error ? q.error.message : t("common.tryLater");
  }

  const votesErr = sectionError(votesQ);
  const trendErr = sectionError(trendQ);
  const rankErr = sectionError(rankQ);

  return (
    <DetailScreenLayout paddingBottom={36}>
      {/* Profile hero */}
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <View
          className="items-center px-4 pb-4 pt-5"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <AvatarImage
            uri={pictureUri}
            size={72}
            gender={resolveFigureGender({
              gender: voteRow?.gender,
              name: displayName,
              designation: designation ?? voteRow?.designation,
            })}
            style={{
              borderWidth: 2,
              borderColor: `${APP_PRIMARY}22`,
            }}
          />
        </View>
        <View className="items-center px-4 pb-4 pt-3">
          <Text className="text-center text-2xl font-heading text-neutral-900">
            {displayName}
          </Text>
          {designation ? (
            <Text
              className="mt-1 text-center text-base leading-5"
              style={{ color: APP_INK_MUTED }}
            >
              {designation}
            </Text>
          ) : null}
          <View
            className="mt-3 h-[3px] rounded-full"
            style={{ width: 40, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
          />
        </View>
      </View>

      {/* Vote actions */}
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <CardSectionHeader title={t("figureDetail.voteSectionTitle")} />
        {isOwnProfile ? (
          <View className="px-3 py-4">
            <View
              className="rounded-[10px] px-3 py-3"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <Text
                className="text-center text-sm leading-5"
                style={{ color: APP_INK_MUTED }}
              >
                {t("figureDetail.selfVoteBlocked")}
              </Text>
            </View>
          </View>
        ) : (
        <>
        <View className="gap-2.5 px-3 py-3">
         
          <Pressable
            onPress={() => castVote(1, 0)}
            disabled={likeDisabled}
            className="flex-row items-center justify-center rounded-[12px] border py-3 active:opacity-90"
            style={{
              borderColor: likeSelected ? APP_PRIMARY : `${APP_PRIMARY}35`,
              backgroundColor: likeSelected ? `${APP_PRIMARY}18` : APP_SURFACE_LAVENDER,
              borderWidth: likeSelected ? 2 : 1,
              opacity: likeDisabled ? 0.6 : 1,
            }}
          >
            <MaterialIcons name="thumb-up" size={22} color={APP_PRIMARY} />
            <Text
              className="ml-2 text-[15px] font-heading"
              style={{ color: APP_PRIMARY }}
            >
              {t("figureDetail.like")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => castVote(0, 0)}
            disabled={dislikeDisabled}
            className="flex-row items-center justify-center rounded-[12px] border py-3 active:opacity-90"
            style={{
              borderColor: dislikeSelected ? "#b91c1c" : "#fecaca",
              backgroundColor: dislikeSelected ? "#FEE2E2" : "#FEF2F2",
              borderWidth: dislikeSelected ? 2 : 1,
              opacity: dislikeDisabled ? 0.6 : 1,
            }}
          >
            <MaterialIcons name="thumb-down" size={22} color="#b91c1c" />
            <Text className="ml-2 text-[15px] font-heading text-red-800">
              {t("figureDetail.dislike")}
            </Text>
          </Pressable>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => castVote(1, 1)}
              disabled={goldenDisabled}
              className="min-w-0 flex-1 flex-row items-center justify-center rounded-[12px] border py-3 active:opacity-90"
              style={{
                borderColor: goldenSelected ? "#d97706" : "#fcd34d",
                backgroundColor: goldenSelected ? "#FEF3C7" : "#FFFBEB",
                borderWidth: goldenSelected ? 2 : 1,
                opacity: goldenDisabled ? 0.5 : 1,
              }}
            >
              <MaterialIcons name="star" size={22} color="#d97706" />
              <Text className="ml-2 text-[15px] font-heading text-amber-900">
                {t("figureDetail.golden")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setShowGoldenHelp((v) => !v)}
              hitSlop={8}
              className="h-12 w-12 items-center justify-center rounded-[12px] border"
              style={{
                borderColor: "#fcd34d",
                backgroundColor: "#FFFBEB",
              }}
              accessibilityRole="button"
              accessibilityLabel={t("figureDetail.goldenHelpA11y")}
            >
              <MaterialIcons name="help-outline" size={22} color="#d97706" />
            </Pressable>
          </View>
           <Text
            className="px-0.5 text-center text-sm leading-4 font-bold mt-2 font-heading"
            style={{ color: APP_INK_MUTED }}
            accessibilityRole="text"
          >
            {t("figureDetail.voteExpiresNotice")}
          </Text>
        </View>
        {showGoldenHelp ? (
          <View className="px-3 pb-3">
            <View
              className="rounded-[10px] px-3 py-2.5"
              style={{
                backgroundColor: "#FFFBEB",
                borderWidth: 1,
                borderColor: "#fcd34d",
              }}
            >
              <Text className="text-center text-sm leading-5 text-amber-950">
                {t("figureDetail.goldenHelp")}
              </Text>
            </View>
          </View>
        ) : null}
        {currentVote != null ? (
          <View className="px-3 pb-3">
            <View
              className="rounded-[10px] px-3 py-2.5"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <Text
                className="text-center text-sm leading-5"
                style={{ color: APP_PRIMARY }}
              >
                {t("figureDetail.changeVoteHint")}
              </Text>
            </View>
          </View>
        ) : null}
        {goldenVoteUsed && !goldenSelected ? (
          <View className="px-3 pb-3">
            <Text
              className="text-center text-xs leading-5"
              style={{ color: APP_INK_MUTED }}
            >
              {t("figureDetail.goldenUnavailableHint")}
            </Text>
          </View>
        ) : null}
        {voteMut.isPending ? (
          <View className="items-center pb-3">
            <ActivityIndicator color={APP_PRIMARY} />
          </View>
        ) : null}
        </>
        )}
      </View>

      {chartsLoading ? (
        <SkeletonVoteCard sections={2} />
      ) : (
        <>
          <View className="mb-4">
            {votesErr ? (
              <StateCard
                icon="error-outline"
                className="mx-0"
                title={t("figureDetail.approvalIndexTitle")}
                message={votesErr}
              />
            ) : (
              <>
                <ApprovalIndexCard likes={tallies.likes} dislikes={tallies.dislikes} />
                {tallies.goldenVotes > 0 ? (
                  <View className="mt-2 px-1">
                    <Text
                      className="text-center text-sm"
                      style={{ color: APP_INK_MUTED }}
                    >
                      {t("figureDetail.goldenVotesCount", {
                        count: tallies.goldenVotes,
                      })}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </View>

          {rankErr ? (
            <View className="mb-4">
              <StateCard
                icon="error-outline"
                className="mx-0"
                title={t("figureDetail.rankingTitle")}
                message={rankErr}
              />
            </View>
          ) : likeRank != null || dislikeRank != null ? (
            <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
              <CardSectionHeader title={t("figureDetail.rankingTitle")} />
              <View className="px-4 pb-1">
                {likeRank != null ? (
                  <RankRow
                    icon="thumb-up"
                    iconColor={APP_PRIMARY}
                    iconBg={APP_SURFACE_LAVENDER}
                    label={t("figureDetail.likesShort")}
                    rank={likeRank}
                  />
                ) : null}
                {dislikeRank != null ? (
                  <RankRow
                    icon="thumb-down"
                    iconColor="#b91c1c"
                    iconBg="#FEF2F2"
                    label={t("figureDetail.dislikesShort")}
                    rank={dislikeRank}
                    showBorder={likeRank != null}
                  />
                ) : null}
              </View>
            </View>
          ) : null}

          <View className="mb-4">
            {trendErr ? (
              <StateCard
                icon="error-outline"
                className="mx-0"
                title={t("figureDetail.trendChartTitle")}
                message={trendErr}
              />
            ) : (
              <TrendBarChart
                data={trendMerged}
                width={chartW}
                height={360}
                embedded
              />
            )}
          </View>
        </>
      )}

      <PrimaryCta
        label={t("common.back")}
        onPress={() => navigation.goBack()}
        icon="arrow-back"
      />
    </DetailScreenLayout>
  );
}