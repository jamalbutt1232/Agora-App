import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo } from "react";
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
import { useSurveysQuery } from "../../hooks/useSurveys";
import type { HomeStackParamList } from "../../navigation/types";
import type { SurveyListRow } from "../../services/surveyService";
import {
  surveyUserHasVoted,
  surveyVoteCounts,
} from "../../services/surveyService";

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
  const { data, isPending, isError, error, refetch, isFetching } =
    useSurveysQuery();

  const sorted = useMemo(() => {
    if (!data) return [];
    return [...data].sort(
      (a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime(),
    );
  }, [data]);

  function openSurvey(item: SurveyListRow) {
    const counts = surveyVoteCounts(item);
    const voted = surveyUserHasVoted(item);
    const previewYes = voted ? counts.yes : 0;
    const previewNo = voted ? counts.no : 0;
    navigation.navigate("SurveyDetail", {
      surveyId: Number(item.surveyID),
      surveyText: item.surveyText,
      details: item.details ?? "",
      endDate: item.endDate,
      previewYes,
      previewNo,
      userHasVoted: voted,
    });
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
        keyExtractor={(item) => String(item.surveyID)}
        contentContainerStyle={
          sorted.length === 0
            ? { flexGrow: 1, paddingBottom: 24 }
            : { paddingTop: 8, paddingBottom: 24 }
        }
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isPending}
            onRefresh={() => void refetch()}
            tintColor={APP_PRIMARY}
            colors={[APP_PRIMARY]}
          />
        }
        ListHeaderComponent={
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
        renderItem={({ item }) => (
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
                  {item.surveyText}
                </Text>
                <MaterialIcons name="chevron-right" size={24} color={APP_PRIMARY} />
              </View>
              <View className="px-4 py-3">
                {item.details ? (
                  <Text
                    className="text-[15px] leading-5"
                    style={{ color: APP_INK_MUTED }}
                    numberOfLines={3}
                  >
                    {item.details}
                  </Text>
                ) : null}
                <View
                  className={`flex-row items-start ${item.details ? "mt-3" : ""}`}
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
        )}
      />
    </View>
  );
}
