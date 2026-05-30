import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { AvatarImage } from "../../components/common/AvatarImage";
import { SkeletonVoteCard } from "../../components/skeleton";
import { ApprovalIndexCard } from "../../components/charts/ApprovalIndexCard";
import { TrendLineChart } from "../../components/charts/TrendLineChart";
import { CardSectionHeader } from "../../components/ui/CardSectionHeader";
import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { StateCard } from "../../components/ui/StateCard";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER} from "../../constants/appTheme";
import { usePublicFiguresQuery } from "../../hooks/usePublicFigures";
import type { HomeStackParamList } from "../../navigation/types";
import {
  fetchLikesDislikesRanking,
  fetchPublicFigureDetail,
  fetchPublicFigureTrend,
  fetchPublicFigureVotes,
  voteOnPublicFigure} from "../../services/publicFigureService";
import { trendRowsToMerged, voteTallies } from "../../utils/publicFigureCharts";
import { publicFigureHasVoted } from "../../utils/publicFigureVoteState";

type R = RouteProp<HomeStackParamList, "PublicFigureDetail">;

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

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
  const figuresQ = usePublicFiguresQuery();
  const listRow = useMemo(
    () => figuresQ.data?.find((f) => f.figureID === figureId),
    [figuresQ.data, figureId],
  );
  const [hasVoted, setHasVoted] = useState(() => publicFigureHasVoted(listRow));

  useEffect(() => {
    if (publicFigureHasVoted(listRow)) {
      setHasVoted(true);
    }
  }, [listRow]);

  const detailQ = useQuery({
    queryKey: ["publicFigure", figureId],
    queryFn: () => fetchPublicFigureDetail(figureId),
    staleTime: 60_000,
  });
  const pictureUri = detailQ.data?.[0]?.picture ?? null;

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
      const left =
        typeof data["votes remaining"] === "number"
          ? t("figureDetail.votesRemaining", {
              count: data["votes remaining"],
            })
          : "";
      appAlert(
        t("figureDetail.voteOkTitle"),
        [data.message, left].filter(Boolean).join("\n"),
      );
      setHasVoted(true);
      void qc.invalidateQueries({ queryKey: ["publicFigures"] });
      void qc.invalidateQueries({ queryKey: ["pfVotes", figureId] });
      void qc.invalidateQueries({ queryKey: ["pfTrend", figureId] });
      void qc.invalidateQueries({ queryKey: ["pfRanking", figureId] });
    },
    onError: (e: Error) => {
      appAlert(t("common.errorTitle"), e.message);
    },
  });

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
    if (hasVoted) return;
    voteMut.mutate({ figureID: figureId, vote, goldenVote });
  }

  const voteDisabled = hasVoted || voteMut.isPending;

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
            initials={initialsFromName(displayName)}
            style={{
              backgroundColor: "#fff",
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
        <View className="gap-2.5 px-3 py-3">
          <Pressable
            onPress={() => castVote(1, 0)}
            disabled={voteDisabled}
            className="flex-row items-center justify-center rounded-[12px] border py-3 active:opacity-90"
            style={{
              borderColor: `${APP_PRIMARY}35`,
              backgroundColor: APP_SURFACE_LAVENDER,
              opacity: voteDisabled ? 0.5 : 1,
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
            disabled={voteDisabled}
            className="flex-row items-center justify-center rounded-[12px] border border-red-200 bg-red-50 py-3 active:opacity-90"
            style={{ opacity: voteDisabled ? 0.5 : 1 }}
          >
            <MaterialIcons name="thumb-down" size={22} color="#b91c1c" />
            <Text className="ml-2 text-[15px] font-heading text-red-800">
              {t("figureDetail.dislike")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => castVote(1, 1)}
            disabled={voteDisabled}
            className="flex-row items-center justify-center rounded-[12px] border border-amber-300 bg-amber-50 py-3 active:opacity-90"
            style={{ opacity: voteDisabled ? 0.5 : 1 }}
          >
            <MaterialIcons name="star" size={22} color="#d97706" />
            <Text className="ml-2 text-[15px] font-heading text-amber-900">
              {t("figureDetail.golden")}
            </Text>
          </Pressable>
        </View>
        {hasVoted ? (
          <View className="px-3 pb-3">
            <View
              className="rounded-[10px] px-3 py-2.5"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <Text
                className="text-center text-sm leading-5"
                style={{ color: APP_PRIMARY }}
              >
                {t("figureDetail.alreadyVotedHint")}
              </Text>
            </View>
          </View>
        ) : null}
        {voteMut.isPending ? (
          <View className="items-center pb-3">
            <ActivityIndicator color={APP_PRIMARY} />
          </View>
        ) : null}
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
              <ApprovalIndexCard likes={tallies.likes} dislikes={tallies.dislikes} />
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
              <TrendLineChart data={trendMerged} width={chartW} height={248} embedded />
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