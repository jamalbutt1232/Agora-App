import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { colors } from "../../constants/colors";
import type { HomeStackParamList } from "../../navigation/types";
import { voteOnSurvey } from "../../services/surveyService";

type R = RouteProp<HomeStackParamList, "SurveyDetail">;

function isSurveyActive(endDateIso: string): boolean {
  const t = new Date(endDateIso).getTime();
  return Number.isFinite(t) && t >= Date.now();
}

export function SurveyDetailScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const { params } = useRoute<R>();
  const qc = useQueryClient();

  const [likes, setLikes] = useState(params.previewYes);
  const [dislikes, setDislikes] = useState(params.previewNo);
  const [hasVoted, setHasVoted] = useState(params.userHasVoted);

  const active = useMemo(
    () => isSurveyActive(params.endDate),
    [params.endDate],
  );

  const endLabel = useMemo(() => {
    const d = new Date(params.endDate);
    if (!Number.isFinite(d.getTime())) return params.endDate;
    return d.toLocaleString(i18n.language, {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [params.endDate, i18n.language]);

  const voteMut = useMutation({
    mutationFn: (vote: 0 | 1) =>
      voteOnSurvey({ surveyId: params.surveyId, vote }),
    onSuccess: (_, vote) => {
      void qc.invalidateQueries({ queryKey: ["surveys"] });
      if (vote === 1) setLikes((x) => x + 1);
      else setDislikes((x) => x + 1);
      setHasVoted(true);
      Alert.alert(t("surveyDetail.voteOkTitle"), t("surveyDetail.voteOkBody"));
    },
    onError: (e: Error) => {
      const msg = e.message.toLowerCase();
      if (msg.includes("vote already exists")) {
        Alert.alert(t("common.errorTitle"), t("surveyDetail.alreadyVoted"));
        return;
      }
      if (msg.includes("quiz expired") || msg.includes("not active")) {
        Alert.alert(t("common.errorTitle"), t("surveyDetail.notLive"));
        return;
      }
      Alert.alert(t("common.errorTitle"), e.message);
    },
  });

  const total = likes + dislikes;
  const showNoVotesYet = active && total === 0 && !hasVoted;
  const canVote = active && !hasVoted && !voteMut.isPending;

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingBottom: 40 }}>
      <View className="mx-6 mt-6 flex-row items-start">
        <MaterialIcons name="help-outline" size={40} color={colors.primary} />
        <Text className="ml-2 mt-1 shrink text-[15px] leading-5 text-neutral-700">
          {t("surveyDetail.subtitle")}
        </Text>
      </View>

      <Text className="mx-6 mt-8 text-[22px] leading-7 text-neutral-900">
        {params.surveyText}
      </Text>

      {params.details ? (
        <Text className="mx-6 mt-4 text-base leading-6 text-neutral-600">
          {params.details}
        </Text>
      ) : null}

      <View className="mx-6 mt-8">
        {voteMut.isPending ? (
          <View className="items-center py-6">
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <View className="flex-row justify-around px-2">
            <Pressable
              disabled={!canVote}
              onPress={() => voteMut.mutate(1)}
              className={`items-center active:opacity-80 ${!canVote ? "opacity-40" : ""}`}
              accessibilityRole="button"
              accessibilityLabel={t("surveyDetail.yes")}
            >
              <View
                className="h-20 w-20 items-center justify-center rounded-full"
                style={{ backgroundColor: colors.primary }}
              >
                <MaterialIcons name="thumb-up" size={36} color="#fff" />
              </View>
              <Text className="mt-2 text-[22px] font-bold text-neutral-900">
                {t("surveyDetail.yes")}
              </Text>
            </Pressable>
            <Pressable
              disabled={!canVote}
              onPress={() => voteMut.mutate(0)}
              className={`items-center active:opacity-80 ${!canVote ? "opacity-40" : ""}`}
              accessibilityRole="button"
              accessibilityLabel={t("surveyDetail.no")}
            >
              <View className="h-20 w-20 items-center justify-center rounded-full bg-red-600">
                <MaterialIcons name="thumb-down" size={36} color="#fff" />
              </View>
              <Text className="mt-2 text-[22px] font-bold text-neutral-900">
                {t("surveyDetail.no")}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {!active ? (
        <Text className="mx-6 mt-4 text-center text-sm text-neutral-500">
          {t("surveyDetail.closedHint")}
        </Text>
      ) : null}
      {hasVoted ? (
        <Text className="mx-6 mt-2 text-center text-sm text-neutral-500">
          {t("surveyDetail.alreadyVotedHint")}
        </Text>
      ) : null}

      <Text className="mx-6 mt-10 text-center text-[15px] text-neutral-700">
        {t("surveyDetail.endsPrefix")}
      </Text>
      <Text className="mx-6 mt-2 text-center text-xl font-bold text-neutral-900">
        {endLabel}
      </Text>

      {showNoVotesYet ? (
        <View className="mx-6 mt-10 items-center rounded-lg border border-neutral-200 bg-neutral-50 py-6">
          <MaterialIcons name="hourglass-empty" size={32} color={colors.primary} />
          <Text className="mt-2 text-center text-sm text-neutral-600">
            {t("surveyDetail.noVotesYet")}
          </Text>
        </View>
      ) : total > 0 ? (
        <View className="mx-6 mt-10 rounded-lg border border-neutral-200 bg-white p-4">
          <Text className="text-center text-lg font-bold text-neutral-900">
            {t("surveyDetail.votesTitle")}
          </Text>
          <View className="mt-4 flex-row items-center justify-around">
            <MaterialIcons name="how-to-vote" size={48} color={colors.primary} />
            <Text className="text-3xl font-semibold text-neutral-900">{total}</Text>
          </View>
          <Text className="mt-3 text-center text-sm text-neutral-600">
            {t("surveyDetail.yesNoCounts", { yes: likes, no: dislikes })}
          </Text>
        </View>
      ) : null}

      <Pressable
        onPress={() => navigation.goBack()}
        className="mx-10 mt-10 self-center rounded-lg bg-primary px-8 py-3 active:opacity-90"
      >
        <Text className="font-bold text-white">{t("common.back")}</Text>
      </Pressable>
    </ScrollView>
  );
}
