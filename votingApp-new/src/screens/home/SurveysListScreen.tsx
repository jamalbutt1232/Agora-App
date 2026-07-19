import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useLayoutEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";

import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { SkeletonList } from "../../components/skeleton";
import { FavouriteHeartButton } from "../../components/common/FavouriteHeartButton";
import { PoliticianSubmissionsPanel } from "../../components/politician/PoliticianSubmissionsPanel";
import { useSurveysQuery } from "../../hooks/useSurveys";
import { useVerifiedPolitician } from "../../hooks/useVerifiedPolitician";
import type { HomeStackParamList } from "../../navigation/types";
import { useMyBallotSubmissions } from "../../services/politicianSubmissionService";
import type { SurveyListRow } from "../../services/surveyService";
import {
  isScaleResponseType,
} from "../../types/surveyResponses";
import {
  surveyScaleStats,
  surveyUserHasVoted,
  surveyUserRating,
  surveyVoteCounts,
} from "../../services/surveyService";
import { ballotDetailsForDisplay } from "../../utils/ballotDisplay";
import { localizeBallotText } from "../../utils/ballotContentLocalize";
import { surveyListKey, surveyRowId } from "../../utils/listKeys";
import { surveyDisplayTitle } from "../../utils/surveyDisplay";

type Nav = NativeStackNavigationProp<HomeStackParamList, "SurveysList">;

function formatSurveyEnd(endDate: string, locale: string): string {
  const d = new Date(endDate);
  if (!Number.isFinite(d.getTime())) return endDate;
  try {
    return d.toLocaleString(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return endDate;
  }
}

/** Polls list — parity with Flutter `surveysList_screen.dart` (`SurveyList`). */
export function SurveysListScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { isVerifiedPolitician } = useVerifiedPolitician();
  const submissionsQ = useMyBallotSubmissions(isVerifiedPolitician);
  const { data, isPending, isError, error, refetch, isFetching } =
    useSurveysQuery();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: isVerifiedPolitician
        ? () => (
            <Pressable
              onPress={() => navigation.navigate("PoliticianSubmitPoll")}
              hitSlop={12}
              className="mr-2 h-10 w-10 items-center justify-center rounded-full active:opacity-85"
              style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
              accessibilityRole="button"
              accessibilityLabel={t("politicianSubmit.pollNav")}
            >
              <MaterialIcons name="add" size={24} color="#fff" />
            </Pressable>
          )
        : undefined,
    });
  }, [isVerifiedPolitician, navigation, t]);

  useFocusEffect(
    useCallback(() => {
      if (isVerifiedPolitician) {
        void submissionsQ.refetch();
      }
    }, [isVerifiedPolitician, submissionsQ]),
  );

  const sorted = useMemo(() => {
    if (!data) return [];
    return [...data].sort(
      (a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime(),
    );
  }, [data]);

  function openSurvey(item: SurveyListRow) {
    const surveyId = surveyRowId(item as Record<string, unknown>);
    if (surveyId == null) return;
    const rt = item.responseType ?? "BINARY_NULLABLE";
    const voted = surveyUserHasVoted(item);
    const counts = surveyVoteCounts(item);
    const scale = surveyScaleStats(item);
    navigation.navigate("SurveyDetail", {
      surveyId,
      surveyText: item.surveyText,
      questionText: item.questionText ?? item.surveyText,
      details: ballotDetailsForDisplay(item.details) ?? "",
      endDate: item.endDate,
      responseType: rt,
      topicNameKey: item.topicNameKey,
      previewYes: counts.yes,
      previewNo: counts.no,
      previewAvg: scale.hidden ? null : scale.avg,
      userHasVoted: voted,
      userAnswer: surveyUserRating(item),
      showResultsLink: true,
    });
  }

  function rowTitle(item: SurveyListRow, tFn: (k: string) => string): string {
    return surveyDisplayTitle(
      tFn,
      {
        surveyText: item.surveyText,
        questionText: item.questionText,
        topicNameKey: item.topicNameKey,
      },
      i18n.language,
    );
  }

  if (isPending) {
    return <SkeletonList count={6} showAvatar={false} lines={3} />;
  }

  if (isError) {
    return (
      <View
        className="flex-1 justify-center px-6"
        style={{ backgroundColor: APP_CANVAS }}
      >
        <View className="p-4" style={APP_CARD_SHELL}>
          <Text className="text-center text-base text-red-700">
            {error instanceof Error ? error.message : t("common.tryLater")}
          </Text>
          <Pressable
            onPress={() => void refetch()}
            className="mt-4 h-[48px] items-center justify-center self-center rounded-[14px] px-8 active:opacity-95"
            style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
          >
            <Text className="font-button text-white">{t("common.retry")}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: APP_CANVAS }}>
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 overflow-hidden rounded-b-[32px]"
        style={{
          top: 0,
          height: 56,
          backgroundColor: `${APP_PRIMARY}0C`,
        }}
      />
      <FlatList
        data={sorted}
        keyExtractor={(item, index) =>
          surveyListKey(item as Record<string, unknown>, index)
        }
        contentContainerStyle={
          sorted.length === 0
            ? { flexGrow: 1, paddingBottom: 24 }
            : { paddingTop: 8, paddingBottom: 24 }
        }
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isPending}
            onRefresh={() =>
              void Promise.all([
                refetch(),
                isVerifiedPolitician ? submissionsQ.refetch() : Promise.resolve(),
              ])
            }
            tintColor={APP_PRIMARY}
            colors={[APP_PRIMARY]}
          />
        }
        ListHeaderComponent={
          <>
            {isVerifiedPolitician ? (
              <PoliticianSubmissionsPanel
                items={submissionsQ.data?.polls ?? []}
                loading={submissionsQ.isPending}
                emptyLabel={t("politicianSubmit.noPollSubmissions")}
              />
            ) : null}
            <View className="mx-4 mb-3 mt-2 px-4 py-4" style={APP_CARD_SHELL}>
            <View className="mb-2 flex-row items-center justify-center gap-2">
              <MaterialIcons name="poll" size={22} color={APP_PRIMARY} />
              <Text
                className="text-center font-heading text-[15px] uppercase tracking-wide"
                style={{ color: APP_PRIMARY }}
              >
                {t("nav.surveys")}
              </Text>
            </View>
            <Text
              className="text-center text-[15px] leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {t("surveyList.intro")}
            </Text>
          </View>
          </>
        }
        ListEmptyComponent={
          <View className="mx-4 mt-4 p-6" style={APP_CARD_SHELL}>
            <MaterialIcons
              name="hourglass-empty"
              size={40}
              color={APP_PRIMARY}
              style={{ alignSelf: "center" }}
            />
            <Text
              className="mt-3 text-center text-base leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {t("surveyList.empty")}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const displayDetails = ballotDetailsForDisplay(item.details);
          return (
            <Pressable
              onPress={() => openSurvey(item)}
              className="mx-4 mb-3 overflow-hidden active:opacity-95"
              style={APP_CARD_SHELL}
            >
              <View
                className="flex-row items-center px-3 py-3"
                style={{ backgroundColor: APP_SURFACE_LAVENDER }}
              >
                <View
                  className="mr-3 h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: "#FFFFFF" }}
                >
                  <MaterialIcons name="poll" size={22} color={APP_PRIMARY} />
                </View>
                <Text className="flex-1 font-heading text-[16px] text-neutral-900">
                  {rowTitle(item, t)}
                </Text>
                <FavouriteHeartButton kind="poll" id={Number(item.surveyID)} />
                <MaterialIcons name="chevron-right" size={24} color={APP_PRIMARY} />
              </View>
              <View className="px-4 py-3">
                {(() => {
                  const body = localizeBallotText(
                    item.questionText ?? item.surveyText,
                    i18n.language,
                  );
                  const title = rowTitle(item, t);
                  const showBody =
                    body &&
                    body !== title &&
                    body.toLowerCase() !== "survey" &&
                    body.toLowerCase() !== "sondaggio";
                  return showBody ? (
                    <Text
                      className="text-[15px] leading-5"
                      style={{ color: APP_INK_MUTED }}
                      numberOfLines={2}
                    >
                      {body}
                    </Text>
                  ) : (
                    <Text
                      className="text-xs font-semibold uppercase tracking-wide"
                      style={{ color: APP_PRIMARY }}
                    >
                      {t("surveys.label")}
                    </Text>
                  );
                })()}
                {isScaleResponseType(item.responseType) ? (
                  <View className="mt-5 flex-row flex-wrap gap-4 items-center">
                    {surveyScaleStats(item).avg != null ? (
                      <Text
                        className="rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: APP_SURFACE_LAVENDER,
                          color: APP_PRIMARY,
                        }}
                      >
                        {t("surveyList.avgPerception", {
                          avg: surveyScaleStats(item).avg!.toFixed(1),
                        })}
                      </Text>
                    ) : null}
                    {surveyUserRating(item) != null ? (
                      <Text className="text-xs font-medium text-neutral-700">
                        {t("surveyList.yourRating", {
                          rating: surveyUserRating(item),
                        })}
                      </Text>
                    ) : null}
                  </View>
                ) : displayDetails ? (
                  <Text
                    className="mt-2 text-[15px] leading-5"
                    style={{ color: APP_INK_MUTED }}
                    numberOfLines={2}
                  >
                    {displayDetails}
                  </Text>
                ) : null}
                <View
                  className={`flex-row items-start mt-5 ${displayDetails ? "mt-3" : ""}`}
                >
                  <MaterialIcons
                    name="event"
                    size={16}
                    color={APP_PRIMARY}
                    style={{ marginTop: 2 }}
                  />
                  <View className="ml-2 flex-1">
                    <Text className="text-xs font-semibold uppercase" style={{ color: APP_PRIMARY }}>
                      {t("surveyList.closesLabel")}
                    </Text>
                    <Text className="mt-0.5 text-sm font-medium text-neutral-800">
                      {formatSurveyEnd(item.endDate, i18n.language)}
                    </Text>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
