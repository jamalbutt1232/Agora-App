import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import { CardSectionHeader } from "../../components/ui/CardSectionHeader";
import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import { IconBadge } from "../../components/ui/IconBadge";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import { voteOnSurvey } from "../../services/surveyService";

type R = RouteProp<HomeStackParamList, "SurveyDetail">;

function isSurveyActive(endDateIso: string): boolean {
  const t = new Date(endDateIso).getTime();
  return Number.isFinite(t) && t >= Date.now();
}

function StatusBanner({ message, tone }: { message: string; tone: "info" | "muted" }) {
  return (
    <View
      className="mx-1 mb-1 rounded-[10px] px-3 py-2.5"
      style={{
        backgroundColor:
          tone === "info" ? APP_SURFACE_LAVENDER : `${APP_PRIMARY}08`,
      }}
    >
      <Text
        className="text-center text-sm leading-5"
        style={{ color: tone === "info" ? APP_PRIMARY : APP_INK_MUTED }}
      >
        {message}
      </Text>
    </View>
  );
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
      appAlert(t("surveyDetail.voteOkTitle"), t("surveyDetail.voteOkBody"));
    },
    onError: (e: Error) => {
      const msg = e.message.toLowerCase();
      if (msg.includes("vote already exists")) {
        appAlert(t("common.errorTitle"), t("surveyDetail.alreadyVoted"));
        return;
      }
      if (msg.includes("quiz expired") || msg.includes("not active")) {
        appAlert(t("common.errorTitle"), t("surveyDetail.notLive"));
        return;
      }
      appAlert(t("common.errorTitle"), e.message);
    },
  });

  const total = likes + dislikes;
  const showNoVotesYet = active && total === 0 && !hasVoted;
  const canVote = active && !hasVoted && !voteMut.isPending;
  const yesShare = total === 0 ? 0 : likes / total;

  return (
    <DetailScreenLayout paddingBottom={36}>
      {/* Context + question hero */}
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <View
          className="flex-row items-start gap-3 px-4 py-4"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <IconBadge name="help-outline" size={24} diameter={44} />
          <Text
            className="flex-1 pt-1 text-sm leading-5"
            style={{ color: APP_INK_MUTED }}
          >
            {t("surveyDetail.subtitle")}
          </Text>
        </View>
        <View className="px-4 pb-4 pt-3">
          <Text className="text-[22px] font-heading leading-8 text-neutral-900">
            {params.surveyText}
          </Text>
          {params.details ? (
            <Text
              className="mt-2 text-base leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {params.details}
            </Text>
          ) : null}
          <View
            className="mt-3 h-[3px] rounded-full"
            style={{ width: 40, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
          />
        </View>
      </View>

      {/* Yes / No vote */}
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <CardSectionHeader title={t("surveyDetail.voteSectionTitle")} />
        {voteMut.isPending ? (
          <View className="items-center py-10">
            <ActivityIndicator size="large" color={APP_PRIMARY} />
          </View>
        ) : (
          <View className="flex-row justify-around px-3 py-6">
            <Pressable
              disabled={!canVote}
              onPress={() => voteMut.mutate(1)}
              className={`items-center active:opacity-85 ${!canVote ? "opacity-45" : ""}`}
              accessibilityRole="button"
              accessibilityLabel={t("surveyDetail.yes")}
            >
              <View
                className="h-[80px] w-[80px] items-center justify-center rounded-full"
                style={{
                  backgroundColor: canVote ? APP_PRIMARY : APP_SURFACE_LAVENDER,
                  borderWidth: canVote ? 0 : 2,
                  borderColor: `${APP_PRIMARY}30`,
                }}
              >
                <MaterialIcons
                  name="thumb-up"
                  size={36}
                  color={canVote ? "#fff" : APP_PRIMARY}
                />
              </View>
              <Text
                className="mt-2.5 text-lg font-heading"
                style={{ color: canVote ? APP_PRIMARY : APP_INK_MUTED }}
              >
                {t("surveyDetail.yes")}
              </Text>
            </Pressable>

            <Pressable
              disabled={!canVote}
              onPress={() => voteMut.mutate(0)}
              className={`items-center active:opacity-85 ${!canVote ? "opacity-45" : ""}`}
              accessibilityRole="button"
              accessibilityLabel={t("surveyDetail.no")}
            >
              <View
                className="h-[80px] w-[80px] items-center justify-center rounded-full"
                style={{
                  backgroundColor: canVote ? "#dc2626" : "#FEF2F2",
                  borderWidth: canVote ? 0 : 2,
                  borderColor: "rgba(220, 38, 38, 0.25)",
                }}
              >
                <MaterialIcons
                  name="thumb-down"
                  size={36}
                  color={canVote ? "#fff" : "#b91c1c"}
                />
              </View>
              <Text
                className="mt-2.5 text-lg font-heading"
                style={{ color: canVote ? "#b91c1c" : APP_INK_MUTED }}
              >
                {t("surveyDetail.no")}
              </Text>
            </Pressable>
          </View>
        )}

        {!active ? (
          <View className="px-3 pb-3">
            <StatusBanner message={t("surveyDetail.closedHint")} tone="muted" />
          </View>
        ) : null}
        {hasVoted ? (
          <View className={`px-3 ${!active ? "" : "pb-3"}`}>
            <StatusBanner
              message={t("surveyDetail.alreadyVotedHint")}
              tone="info"
            />
          </View>
        ) : null}
      </View>

      {/* Deadline */}
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <CardSectionHeader title={t("surveyDetail.endsPrefix")} />
        <View className="flex-row items-center justify-center gap-2 px-4 py-4">
          <MaterialIcons name="event" size={22} color={APP_PRIMARY} />
          <Text className="text-center text-lg font-heading text-neutral-900">
            {endLabel}
          </Text>
        </View>
      </View>

      {/* Results */}
      {showNoVotesYet ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("surveyDetail.votesTitle")} />
          <View className="items-center px-4 py-6">
            <IconBadge name="hourglass-empty" size={28} diameter={52} />
            <Text
              className="mt-3 text-center text-sm leading-5"
              style={{ color: APP_INK_MUTED }}
            >
              {t("surveyDetail.noVotesYet")}
            </Text>
          </View>
        </View>
      ) : total > 0 ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("surveyDetail.votesTitle")} />
          <View className="flex-row items-center justify-around py-5">
            <MaterialIcons name="how-to-vote" size={44} color={APP_PRIMARY} />
            <Text className="text-4xl font-heading text-neutral-900">
              {total}
            </Text>
          </View>

          <View
            className="mx-4 mb-4 h-3 flex-row overflow-hidden rounded-full"
            style={{ backgroundColor: `${APP_PRIMARY}12` }}
          >
            <View
              style={{
                flex: Math.max(yesShare, 0.001),
                backgroundColor: APP_PRIMARY,
              }}
            />
            <View
              style={{
                flex: Math.max(1 - yesShare, 0.001),
                backgroundColor: "#dc2626",
              }}
            />
          </View>

          <View className="flex-row justify-center gap-3 px-4 pb-4">
            <View
              className="flex-row items-center rounded-full px-3 py-1.5"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <MaterialIcons name="thumb-up" size={16} color={APP_PRIMARY} />
              <Text
                className="ml-1.5 font-button text-sm"
                style={{ color: APP_PRIMARY }}
              >
                {t("surveyDetail.yes")}: {likes}
              </Text>
            </View>
            <View
              className="flex-row items-center rounded-full px-3 py-1.5"
              style={{ backgroundColor: "#FEF2F2" }}
            >
              <MaterialIcons name="thumb-down" size={16} color="#b91c1c" />
              <Text className="ml-1.5 font-button text-sm text-red-800">
                {t("surveyDetail.no")}: {dislikes}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      <PrimaryCta
        label={t("common.back")}
        onPress={() => navigation.goBack()}
        icon="arrow-back"
      />
    </DetailScreenLayout>
  );
}