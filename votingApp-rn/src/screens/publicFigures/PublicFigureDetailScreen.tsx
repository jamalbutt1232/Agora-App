import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { ApprovalIndexCard } from "../../components/charts/ApprovalIndexCard";
import { TrendLineChart } from "../../components/charts/TrendLineChart";
import { colors } from "../../constants/colors";
import type { HomeStackParamList } from "../../navigation/types";
import {
  fetchLikesDislikesRanking,
  fetchPublicFigureTrend,
  fetchPublicFigureVotes,
  voteOnPublicFigure,
} from "../../services/publicFigureService";
import { trendRowsToMerged, voteTallies } from "../../utils/publicFigureCharts";

type R = RouteProp<HomeStackParamList, "PublicFigureDetail">;

export function PublicFigureDetailScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const chartW = Math.max(200, width - 32);
  const { params } = useRoute<R>();
  const { figureId, name, designation } = params;
  const qc = useQueryClient();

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
      Alert.alert(
        t("figureDetail.voteOkTitle"),
        [data.message, left].filter(Boolean).join("\n"),
      );
      void qc.invalidateQueries({ queryKey: ["publicFigures"] });
      void qc.invalidateQueries({ queryKey: ["pfVotes", figureId] });
      void qc.invalidateQueries({ queryKey: ["pfTrend", figureId] });
      void qc.invalidateQueries({ queryKey: ["pfRanking", figureId] });
    },
    onError: (e: Error) => {
      Alert.alert(t("common.errorTitle"), e.message);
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
    voteMut.mutate({ figureID: figureId, vote, goldenVote });
  }

  const loading = votesQ.isPending || trendQ.isPending || rankQ.isPending;
  const err =
    votesQ.isError || trendQ.isError || rankQ.isError
      ? [votesQ.error, trendQ.error, rankQ.error].find(Boolean)
      : null;

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingBottom: 32 }}>
      {name ? (
        <Text className="px-4 pt-4 text-2xl font-bold text-neutral-900">{name}</Text>
      ) : null}
      {designation ? (
        <Text className="mt-1 px-4 text-base text-neutral-600">{designation}</Text>
      ) : null}

      <View className="mt-4 flex-row flex-wrap justify-center gap-3 px-4">
        <Pressable
          onPress={() => castVote(1, 0)}
          disabled={voteMut.isPending}
          className="flex-row items-center rounded-full border border-green-700 bg-green-50 px-5 py-3 active:opacity-80"
        >
          <MaterialIcons name="thumb-up" size={22} color={colors.primary} />
          <Text className="ml-2 font-bold text-green-800">{t("figureDetail.like")}</Text>
        </Pressable>
        <Pressable
          onPress={() => castVote(0, 0)}
          disabled={voteMut.isPending}
          className="flex-row items-center rounded-full border border-red-700 bg-red-50 px-5 py-3 active:opacity-80"
        >
          <MaterialIcons name="thumb-down" size={22} color="#b91c1c" />
          <Text className="ml-2 font-bold text-red-800">{t("figureDetail.dislike")}</Text>
        </Pressable>
        <Pressable
          onPress={() => castVote(1, 1)}
          disabled={voteMut.isPending}
          className="flex-row items-center rounded-full border border-amber-600 bg-amber-50 px-5 py-3 active:opacity-80"
        >
          <MaterialIcons name="star" size={22} color="#d97706" />
          <Text className="ml-2 font-bold text-amber-900">{t("figureDetail.golden")}</Text>
        </Pressable>
      </View>

      {voteMut.isPending ? (
        <View className="items-center py-3">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : null}

      {loading ? (
        <View className="mt-8 items-center">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : err ? (
        <Text className="mt-6 px-4 text-center text-red-700">
          {err instanceof Error ? err.message : t("common.tryLater")}
        </Text>
      ) : (
        <>
          <ApprovalIndexCard likes={tallies.likes} dislikes={tallies.dislikes} />

          {(likeRank != null || dislikeRank != null) && (
            <View className="mx-4 mt-6 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
              <Text className="text-base font-semibold text-neutral-900">
                {t("figureDetail.rankingTitle")}
              </Text>
              {likeRank != null ? (
                <Text className="mt-2 text-neutral-800">
                  {t("figureDetail.likeRank", { rank: likeRank })}
                </Text>
              ) : null}
              {dislikeRank != null ? (
                <Text className="mt-1 text-neutral-800">
                  {t("figureDetail.dislikeRank", { rank: dislikeRank })}
                </Text>
              ) : null}
            </View>
          )}

          <TrendLineChart data={trendMerged} width={chartW} height={240} />
        </>
      )}

      <Pressable
        onPress={() => navigation.goBack()}
        className="mx-8 mt-8 self-center rounded-lg bg-primary px-8 py-3 active:opacity-90"
      >
        <Text className="font-bold text-white">{t("common.back")}</Text>
      </Pressable>
    </ScrollView>
  );
}
