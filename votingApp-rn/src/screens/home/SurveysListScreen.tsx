import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";

import { colors } from "../../constants/colors";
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
      (a, b) =>
        new Date(a.endDate).getTime() - new Date(b.endDate).getTime(),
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
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 justify-center bg-white px-6">
        <Text className="text-center text-base text-red-700">
          {error instanceof Error ? error.message : t("common.tryLater")}
        </Text>
        <Pressable
          onPress={() => void refetch()}
          className="mt-6 self-center rounded-lg bg-primary px-8 py-3 active:opacity-90"
        >
          <Text className="font-bold text-white">{t("common.retry")}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-white"
      data={sorted}
      keyExtractor={(item) => String(item.surveyID)}
      contentContainerStyle={
        sorted.length === 0 ? { flexGrow: 1, paddingBottom: 24 } : { paddingBottom: 24 }
      }
      refreshControl={
        <RefreshControl
          refreshing={isFetching && !isPending}
          onRefresh={() => void refetch()}
          tintColor={colors.primary}
        />
      }
      ListHeaderComponent={
        <Text className="mx-8 mt-8 text-center text-2xl leading-8 text-neutral-900">
          {t("surveyList.intro")}
        </Text>
      }
      ListEmptyComponent={
        <View className="mt-16 items-center px-8">
          <MaterialIcons name="hourglass-empty" size={36} color={colors.primary} />
          <Text className="mt-4 text-center text-base text-neutral-600">
            {t("surveyList.empty")}
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => openSurvey(item)}
          className="mx-3 my-2 rounded-xl p-3 active:opacity-95"
          style={{
            backgroundColor: colors.primary,
            elevation: 4,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.2,
            shadowRadius: 3,
          }}
        >
          <View className="flex-row items-center">
            <View className="min-w-0 flex-1 pr-2">
              <Text className="px-2 py-2 text-center text-lg font-bold text-white">
                {item.surveyText}
              </Text>
              {item.details ? (
                <Text className="px-2 pb-1 text-center text-lg text-white/95">
                  {item.details}
                </Text>
              ) : null}
              <Text className="px-2 pt-1 text-left text-sm text-white/90">
                {t("surveyList.closesLabel")}
              </Text>
              <Text className="px-2 pb-2 text-left text-sm font-medium text-white">
                {formatSurveyEnd(item.endDate, i18n.language)}
              </Text>
            </View>
            <MaterialIcons name="arrow-forward" size={30} color="#fff" />
          </View>
        </Pressable>
      )}
    />
  );
}
