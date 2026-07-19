import { appAlert } from "../../utils/appAlert";
import { localizeBallotText } from "../../utils/ballotContentLocalize";
import { ballotDetailsForDisplay } from "../../utils/ballotDisplay";
import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import { SkeletonLine } from "../../components/skeleton";
import { CardSectionHeader } from "../../components/ui/CardSectionHeader";
import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import { IconBadge } from "../../components/ui/IconBadge";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import { useQuestionsByCityQuery } from "../../hooks/useQuestionsList";
import {
  fetchQuestionVotes,
  questionUserAnswer,
  voteOnQuestion,
  type QuestionVoteFrequencyRow,
} from "../../services/questionService";
import { isRemoteImageUri } from "../../utils/imageUri";
import { questionRowId } from "../../utils/listKeys";
import {
  consultationOptionDisabled,
  isSameConsultationVote,
} from "../../utils/voteUiState";

type R = RouteProp<HomeStackParamList, "QuestionDetail">;

function isConsultationActive(endDateIso: string | undefined): boolean {
  if (!endDateIso?.trim()) return true;
  const t = new Date(endDateIso).getTime();
  return Number.isFinite(t) && t >= Date.now();
}

function voteTallies(rows: QuestionVoteFrequencyRow[]) {
  let yes = 0;
  let no = 0;
  for (const row of rows) {
    const n = Number(row.frequency) || 0;
    const a = row.answer;
    if (a === 1 || a === true || a === "1") yes += n;
    else no += n;
  }
  return { yes, no, total: yes + no };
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

export function QuestionDetailScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const { params } = useRoute<R>();
  const qc = useQueryClient();
  const displayDetails = ballotDetailsForDisplay(params.details);

  const questionText =
    localizeBallotText(params.questionText, i18n.language) ||
    t("questionDetail.headerFallback");
  const displayDetailsLocalized = localizeBallotText(
    displayDetails,
    i18n.language,
  );
  const listQ = useQuestionsByCityQuery();
  const listRow = useMemo(
    () =>
      listQ.data?.find((row) => {
        const id =
          row.questionPollID ??
          questionRowId(row as Record<string, unknown>);
        return id === params.questionId;
      }),
    [listQ.data, params.questionId],
  );
  const [localAnswer, setLocalAnswer] = useState<0 | 1 | null>(null);
  const currentAnswer = localAnswer ?? questionUserAnswer(listRow);
  const hasVoted = currentAnswer != null;

  const active = useMemo(
    () => isConsultationActive(params.endDate),
    [params.endDate],
  );

  const endLabel = useMemo(() => {
    if (!params.endDate?.trim()) return null;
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

  const showPicture = isRemoteImageUri(params.picture);

  const votesQ = useQuery({
    queryKey: ["questionVotes", params.questionId],
    queryFn: () => fetchQuestionVotes(params.questionId),
  });

  const tallies = useMemo(
    () => voteTallies(votesQ.data ?? []),
    [votesQ.data],
  );

  const voteMut = useMutation({
    mutationFn: voteOnQuestion,
    onSuccess: (data) => {
      const isUpdate = data.action === "updated";
      appAlert(
        isUpdate
          ? t("questionDetail.voteUpdatedTitle")
          : t("questionDetail.voteOkTitle"),
        isUpdate
          ? t("questionDetail.voteUpdatedBody")
          : t("questionDetail.voteOkBody"),
      );
      void qc.invalidateQueries({ queryKey: ["questions"] });
      void qc.invalidateQueries({ queryKey: ["questions", "byCity"] });
      void qc.invalidateQueries({
        queryKey: ["questionVotes", params.questionId],
      });
    },
    onError: (e: Error) => {
      const msg = e.message.toLowerCase();
      if (msg.includes("quiz expired") || msg.includes("not active")) {
        appAlert(t("common.errorTitle"), t("questionDetail.notLive"));
        return;
      }
      appAlert(t("common.errorTitle"), e.message);
    },
  });

  function castVote(vote: 0 | 1) {
    if (!active || voteMut.isPending) return;
    if (isSameConsultationVote(vote, currentAnswer)) return;
    setLocalAnswer(vote);
    voteMut.mutate({
      questionID: params.questionId,
      vote,
    });
  }

  const voteBusy = voteMut.isPending;
  const yesDisabled = consultationOptionDisabled(1, currentAnswer, active, voteBusy);
  const noDisabled = consultationOptionDisabled(0, currentAnswer, active, voteBusy);
  const yesSelected = currentAnswer === 1;
  const noSelected = currentAnswer === 0;
  const yesShare =
    tallies.total === 0 ? 0 : tallies.yes / tallies.total;
  const showNoVotesYet =
    active && tallies.total === 0 && !hasVoted && !votesQ.isPending;

  return (
    <DetailScreenLayout paddingBottom={36}>
      {/* Hero */}
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        {showPicture ? (
          <Image
            source={{ uri: params.picture!.trim() }}
            className="h-[140px] w-full"
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        ) : null}
        <View
          className="flex-row items-start gap-3 px-4 py-4"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <IconBadge name="forum" size={24} diameter={44} />
          <Text
            className="flex-1 pt-1 text-sm leading-5"
            style={{ color: APP_INK_MUTED }}
          >
            {t("questionDetail.subtitle")}
          </Text>
        </View>
        <View className="px-4 pb-4 pt-3">
          <Text className="text-[22px] font-heading leading-8 text-neutral-900">
            {questionText}
          </Text>
          {displayDetailsLocalized ? (
            <Text
              className="mt-2 text-base leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {displayDetailsLocalized}
            </Text>
          ) : null}
          <View
            className="mt-3 h-[3px] rounded-full"
            style={{ width: 40, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
          />
        </View>
      </View>

      {/* Vote */}
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <CardSectionHeader title={t("questionDetail.voteSectionTitle")} />
        {voteMut.isPending ? (
          <View className="items-center py-10">
            <ActivityIndicator size="large" color={APP_PRIMARY} />
          </View>
        ) : (
          <View className="flex-row justify-around px-3 py-6">
            <Pressable
              disabled={yesDisabled}
              onPress={() => castVote(1)}
              className={`items-center active:opacity-85 ${yesDisabled ? "opacity-60" : ""}`}
              accessibilityRole="button"
              accessibilityLabel={t("questionDetail.yes")}
            >
              <View
                className="h-[80px] w-[80px] items-center justify-center rounded-full"
                style={{
                  backgroundColor:
                    yesSelected || (!hasVoted && active)
                      ? yesSelected
                        ? APP_PRIMARY
                        : APP_SURFACE_LAVENDER
                      : APP_SURFACE_LAVENDER,
                  borderWidth: yesSelected ? 3 : 2,
                  borderColor: yesSelected ? APP_PRIMARY : `${APP_PRIMARY}30`,
                }}
              >
                <MaterialIcons
                  name="thumb-up"
                  size={36}
                  color={yesSelected ? "#fff" : APP_PRIMARY}
                />
              </View>
              <Text
                className="mt-2.5 text-lg font-heading"
                style={{ color: yesSelected ? APP_PRIMARY : APP_INK_MUTED }}
              >
                {t("questionDetail.yes")}
              </Text>
            </Pressable>

            <Pressable
              disabled={noDisabled}
              onPress={() => castVote(0)}
              className={`items-center active:opacity-85 ${noDisabled ? "opacity-60" : ""}`}
              accessibilityRole="button"
              accessibilityLabel={t("questionDetail.no")}
            >
              <View
                className="h-[80px] w-[80px] items-center justify-center rounded-full"
                style={{
                  backgroundColor: noSelected ? "#dc2626" : "#FEF2F2",
                  borderWidth: noSelected ? 3 : 2,
                  borderColor: noSelected ? "#b91c1c" : "rgba(220, 38, 38, 0.25)",
                }}
              >
                <MaterialIcons
                  name="thumb-down"
                  size={36}
                  color={noSelected ? "#fff" : "#b91c1c"}
                />
              </View>
              <Text
                className="mt-2.5 text-lg font-heading"
                style={{ color: noSelected ? "#b91c1c" : APP_INK_MUTED }}
              >
                {t("questionDetail.no")}
              </Text>
            </Pressable>
          </View>
        )}

        {!active ? (
          <View className="px-3 pb-3">
            <StatusBanner message={t("questionDetail.closedHint")} tone="muted" />
          </View>
        ) : null}
        {hasVoted && active ? (
          <View className={`px-3 ${!active ? "" : "pb-3"}`}>
            <StatusBanner
              message={t("questionDetail.changeVoteHint")}
              tone="info"
            />
          </View>
        ) : null}
      </View>

      {/* Deadline */}
      {endLabel ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("questionDetail.endsPrefix")} />
          <View className="flex-row items-center justify-center gap-2 px-4 py-4">
            <MaterialIcons name="event" size={22} color={APP_PRIMARY} />
            <Text className="text-center text-lg font-heading text-neutral-900">
              {endLabel}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Results */}
      {votesQ.isPending ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("questionDetail.resultsTitle")} />
          <View className="gap-2.5 px-4 py-4">
            <SkeletonLine width="90%" height={14} />
            <SkeletonLine width="75%" height={14} />
            <SkeletonLine width="65%" height={14} />
          </View>
        </View>
      ) : votesQ.isError ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("questionDetail.resultsTitle")} />
          <Text className="px-4 py-3 text-center text-sm text-red-700">
            {votesQ.error instanceof Error
              ? votesQ.error.message
              : t("common.tryLater")}
          </Text>
        </View>
      ) : showNoVotesYet ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("questionDetail.resultsTitle")} />
          <View className="items-center px-4 py-6">
            <IconBadge name="hourglass-empty" size={28} diameter={52} />
            <Text
              className="mt-3 text-center text-sm leading-5"
              style={{ color: APP_INK_MUTED }}
            >
              {t("questionDetail.noVotesYet")}
            </Text>
          </View>
        </View>
      ) : tallies.total > 0 ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("questionDetail.resultsTitle")} />
          <View className="flex-row items-center justify-around py-5">
            <MaterialIcons name="how-to-vote" size={44} color={APP_PRIMARY} />
            <Text className="text-4xl font-heading text-neutral-900">
              {tallies.total}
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
                {t("questionDetail.yes")}: {tallies.yes}
              </Text>
            </View>
            <View
              className="flex-row items-center rounded-full px-3 py-1.5"
              style={{ backgroundColor: "#FEF2F2" }}
            >
              <MaterialIcons name="thumb-down" size={16} color="#b91c1c" />
              <Text className="ml-1.5 font-button text-sm text-red-800">
                {t("questionDetail.no")}: {tallies.no}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("questionDetail.resultsTitle")} />
          <View className="items-center px-4 py-6">
            <Text
              className="text-center text-sm leading-5"
              style={{ color: APP_INK_MUTED }}
            >
              {t("questionDetail.noVotes")}
            </Text>
          </View>
        </View>
      )}

      <PrimaryCta
        label={t("common.back")}
        onPress={() => navigation.goBack()}
        icon="arrow-back"
      />
    </DetailScreenLayout>
  );
}
