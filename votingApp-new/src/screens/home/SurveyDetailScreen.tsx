import { appAlert } from "../../utils/appAlert";
import { localizeBallotText } from "../../utils/ballotContentLocalize";
import { ballotDetailsForDisplay } from "../../utils/ballotDisplay";
import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Text, View } from "react-native";

import { BinaryChoice } from "../../components/surveys/BinaryChoice";
import { LikertScale5 } from "../../components/surveys/LikertScale5";
import { RatingScale5 } from "../../components/surveys/RatingScale5";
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
import { useSurveysQuery } from "../../hooks/useSurveys";
import type { HomeStackParamList } from "../../navigation/types";
import {
  submitSurveyResponse,
  surveyBinaryStats,
  surveyScaleStats,
} from "../../services/surveyService";
import type { BinaryAnswer, Rating1to5 } from "../../types/surveyResponses";
import {
  isBinaryResponseType,
  isScaleResponseType,
} from "../../types/surveyResponses";
import { surveyRowId } from "../../utils/listKeys";
import { surveyDisplayTitle } from "../../utils/surveyDisplay";
import {
  isSameBinaryVote,
  isSameRatingVote,
} from "../../utils/voteUiState";

type R = RouteProp<HomeStackParamList, "SurveyDetail">;

function isSurveyActive(endDateIso: string): boolean {
  const t = new Date(endDateIso).getTime();
  return Number.isFinite(t) && t >= Date.now();
}

function StatusBanner({
  message,
  tone,
}: {
  message: string;
  tone: "info" | "muted";
}) {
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

function topicTitle(
  t: (key: string) => string,
  nameKey: string | null | undefined,
  fallback: string,
  language?: string,
): string {
  return surveyDisplayTitle(
    t,
    {
      surveyText: fallback,
      topicNameKey: nameKey,
    },
    language,
  );
}

type Nav = NativeStackNavigationProp<HomeStackParamList, "SurveyDetail">;

export function SurveyDetailScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const qc = useQueryClient();
  const surveysQ = useSurveysQuery();

  const liveSurvey = useMemo(
    () =>
      surveysQ.data?.find((row) => {
        const id = surveyRowId(row as Record<string, unknown>) ?? row.surveyID;
        return id === params.surveyId;
      }),
    [surveysQ.data, params.surveyId],
  );

  const displayDetails = ballotDetailsForDisplay(params.details);
  const responseType = params.responseType ?? "BINARY_NULLABLE";
  const isScale = isScaleResponseType(responseType);
  const isLikert = responseType === "LIKERT_5";
  const isBinary = isBinaryResponseType(responseType);

  const initialRating =
    params.userAnswer != null &&
    params.userAnswer >= 1 &&
    params.userAnswer <= 5
      ? (params.userAnswer as Rating1to5)
      : null;
  const initialBinary: BinaryAnswer =
    params.userAnswer === 1 ? 1 : params.userAnswer === 0 ? 0 : null;

  const [rating, setRating] = useState<Rating1to5 | null>(initialRating);
  const [binary, setBinary] = useState<BinaryAnswer>(initialBinary);
  const [committedRating, setCommittedRating] = useState<Rating1to5 | null>(
    initialRating,
  );
  const [committedBinary, setCommittedBinary] =
    useState<BinaryAnswer>(initialBinary);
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
    mutationFn: async (payload: {
      rating?: Rating1to5;
      vote?: BinaryAnswer;
    }) => {
      if (isScale) {
        const nextRating = payload.rating ?? rating;
        if (nextRating == null) throw new Error(t("surveys.selectRating"));
        return submitSurveyResponse({
          surveyId: params.surveyId,
          responseType,
          rating: nextRating,
        });
      }
      return submitSurveyResponse({
        surveyId: params.surveyId,
        responseType: "BINARY_NULLABLE",
        vote: payload.vote ?? binary,
      });
    },
    onSuccess: async (_data, variables) => {
      setHasVoted(true);
      if (variables.rating != null) {
        setCommittedRating(variables.rating);
        setRating(variables.rating);
      }
      if ("vote" in variables) {
        setCommittedBinary(variables.vote ?? null);
        setBinary(variables.vote ?? null);
      }
      await qc.refetchQueries({ queryKey: ["surveys"] });
      appAlert(t("surveyDetail.voteOkTitle"), t("surveyDetail.voteOkBody"));
    },
    onError: (e: Error) => {
      const msg = e.message.toLowerCase();
      if (msg.includes("quiz expired") || msg.includes("not active")) {
        appAlert(t("common.errorTitle"), t("surveyDetail.notLive"));
        return;
      }
      appAlert(t("common.errorTitle"), e.message);
    },
  });

  const canVote = active && !voteMut.isPending;
  const voteBusy = voteMut.isPending;

  function selectRating(next: Rating1to5) {
    if (!canVote) return;
    if (isSameRatingVote(next, committedRating)) return;
    setRating(next);
    voteMut.mutate({ rating: next });
  }

  function selectBinary(next: BinaryAnswer) {
    if (!canVote) return;
    if (isSameBinaryVote(next, committedBinary)) return;
    setBinary(next);
    voteMut.mutate({ vote: next });
  }
  const question = surveyDisplayTitle(
    t,
    {
      surveyText: params.surveyText,
      questionText: params.questionText,
      topicNameKey: params.topicNameKey,
    },
    i18n.language,
  );
  const heroSubtitle = isScale
    ? t("surveys.thematicSubtitle")
    : t("surveyDetail.subtitle");

  const displayAvg = useMemo(() => {
    if (liveSurvey) {
      const scale = surveyScaleStats(liveSurvey);
      if (!scale.hidden && scale.avg != null) {
        return scale.avg;
      }
    }
    const seed = params.previewAvg ?? null;
    return seed != null && Number.isFinite(Number(seed)) ? Number(seed) : null;
  }, [liveSurvey, params.previewAvg]);

  const binaryStats = useMemo(
    () =>
      surveyBinaryStats({
        surveyID: params.surveyId,
        surveyText: params.surveyText,
        endDate: params.endDate,
        count_true: params.previewYes,
        count_false: params.previewNo,
        user_has_voted: hasVoted,
      } as never),
    [params, hasVoted],
  );

  const binaryTotal = binaryStats.yes + binaryStats.no;

  return (
    <DetailScreenLayout paddingBottom={36}>
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <View
          className="flex-row items-start gap-3 px-4 py-4"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <IconBadge
            name={isScale ? "insights" : "help-outline"}
            size={24}
            diameter={44}
          />
          <Text
            className="flex-1 pt-1 text-sm leading-5"
            style={{ color: APP_INK_MUTED }}
          >
            {heroSubtitle}
          </Text>
        </View>
        <View className="px-4 pb-4 pt-3">
          {params.topicNameKey ? (
            <Text
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: APP_PRIMARY }}
            >
              {topicTitle(t, params.topicNameKey, params.surveyText, i18n.language)}
            </Text>
          ) : null}
          <Text className="mt-1 text-[22px] font-heading leading-8 text-neutral-900">
            {question}
          </Text>
          {displayDetails ? (
            <Text
              className="mt-2 text-base leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {localizeBallotText(displayDetails, i18n.language)}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <CardSectionHeader title={t("surveyDetail.voteSectionTitle")} />
        {voteMut.isPending ? (
          <View className="items-center py-10">
            <ActivityIndicator size="large" color={APP_PRIMARY} />
          </View>
        ) : (
          <View className="px-4 py-5">
            {isScale ? (
              isLikert ? (
                <LikertScale5
                  value={rating}
                  onChange={selectRating}
                  disabled={!active}
                  lockedValue={committedRating}
                  busy={voteBusy}
                />
              ) : (
                <RatingScale5
                  value={rating}
                  onChange={selectRating}
                  disabled={!active}
                  lockedValue={committedRating}
                  busy={voteBusy}
                />
              )
            ) : (
              <BinaryChoice
                value={binary}
                onChange={selectBinary}
                disabled={!active}
                lockedValue={committedBinary}
                busy={voteBusy}
              />
            )}
          </View>
        )}
        {!active ? (
          <View className="px-3 pb-3">
            <StatusBanner message={t("surveyDetail.closedHint")} tone="muted" />
          </View>
        ) : null}
        {hasVoted ? (
          <View className="px-3 pb-3">
            <StatusBanner
              message={t("surveyDetail.alreadyVotedHint")}
              tone="info"
            />
          </View>
        ) : null}
      </View>

      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <CardSectionHeader title={t("surveyDetail.endsPrefix")} />
        <View className="flex-row items-center justify-center gap-2 px-4 py-4">
          <MaterialIcons name="event" size={22} color={APP_PRIMARY} />
          <Text className="text-center text-lg font-heading text-neutral-900">
            {endLabel}
          </Text>
        </View>
      </View>

      {isScale && displayAvg != null ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("surveys.avgLabel")} />
          <View className="items-center py-5">
            <Text className="text-4xl font-heading" style={{ color: APP_PRIMARY }}>
              {displayAvg.toFixed(1)}
            </Text>
            <Text className="mt-1 text-sm" style={{ color: APP_INK_MUTED }}>
              / 5
            </Text>
          </View>
        </View>
      ) : null}

      {isBinary && !binaryStats.hidden && binaryTotal > 0 ? (
        <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
          <CardSectionHeader title={t("surveyDetail.votesTitle")} />
          <View className="flex-row justify-center gap-4 px-4 py-4">
            <Text className="font-button" style={{ color: APP_PRIMARY }}>
              {t("surveyDetail.yes")}: {binaryStats.yes}
            </Text>
            <Text className="font-button text-red-800">
              {t("surveyDetail.no")}: {binaryStats.no}
            </Text>
          </View>
        </View>
      ) : null}

      {(params.showResultsLink !== false &&
        (hasVoted || (isScale && displayAvg != null) || binaryTotal > 0)) ? (
        <View className="mb-4">
          <PrimaryCta
            label={t("surveyResults.viewBreakdown")}
            onPress={() =>
              navigation.navigate("SurveyResults", {
                surveyId: params.surveyId,
                surveyText: params.surveyText,
                questionText: params.questionText,
                topicNameKey: params.topicNameKey,
                responseType,
              })
            }
            icon="bar-chart"
          />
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
