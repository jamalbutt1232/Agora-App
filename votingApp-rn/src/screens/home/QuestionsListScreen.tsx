import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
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
import {
  useQuestionsByCityQuery,
  useQuestionsCityCountQuery,
} from "../../hooks/useQuestionsList";
import type { HomeStackParamList } from "../../navigation/types";
import {
  consultationCountForCity,
  type QuestionListRow,
} from "../../services/questionService";
import { useAuthStore } from "../../store/authStore";

type Nav = NativeStackNavigationProp<HomeStackParamList, "QuestionsList">;

export function QuestionsListScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const cityId = useAuthStore((s) => s.session?.cId ?? "");
  const listQ = useQuestionsByCityQuery();
  const countQ = useQuestionsCityCountQuery();

  function onRefresh() {
    void Promise.all([listQ.refetch(), countQ.refetch()]);
  }

  const indexCount = consultationCountForCity(countQ.data, cityId);

  if (!cityId.trim()) {
    return (
      <View className="flex-1 justify-center bg-white px-6">
        <Text className="text-center text-base leading-6 text-neutral-700">
          {t("questionList.noCityInSession")}
        </Text>
      </View>
    );
  }

  if (listQ.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (listQ.isError) {
    return (
      <View className="flex-1 justify-center bg-white px-6">
        <Text className="text-center text-base text-red-700">
          {listQ.error instanceof Error
            ? listQ.error.message
            : t("common.tryLater")}
        </Text>
        <Pressable
          onPress={() => void onRefresh()}
          className="mt-6 self-center rounded-lg bg-primary px-8 py-3 active:opacity-90"
        >
          <Text className="font-bold text-white">{t("common.retry")}</Text>
        </Pressable>
      </View>
    );
  }

  const list = listQ.data ?? [];

  function openQuestion(item: QuestionListRow) {
    const title =
      item.QuestionText.length > 42
        ? `${item.QuestionText.slice(0, 40)}…`
        : item.QuestionText;
    navigation.navigate("QuestionDetail", {
      questionId: item.questionPollID,
      title,
      questionText: item.QuestionText,
    });
  }

  const refreshing =
    (listQ.isFetching && !listQ.isPending) ||
    (countQ.isFetching && !countQ.isPending);

  return (
    <FlatList
      data={list}
      keyExtractor={(item) => String(item.questionPollID)}
      contentContainerStyle={
        list.length === 0 ? { flexGrow: 1 } : { paddingVertical: 8 }
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
      ListHeaderComponent={
        <View className="border-b border-neutral-100 bg-neutral-50 px-4 py-3">
          {countQ.isError ? (
            <Text className="text-center text-sm text-neutral-500">
              {t("questionList.countIndexUnavailable")}
            </Text>
          ) : indexCount != null ? (
            <Text className="text-center text-sm font-medium text-neutral-800">
              {t("questionList.countInCityIndex", { count: indexCount })}
            </Text>
          ) : countQ.isPending ? (
            <Text className="text-center text-sm text-neutral-500">
              {t("questionList.countIndexLoading")}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <Text className="p-8 text-center text-neutral-600">
          {t("questionList.empty")}
        </Text>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => openQuestion(item)}
          className="mx-3 mb-3 rounded-lg border border-neutral-200 bg-white p-4 active:bg-neutral-50"
          style={{ elevation: 1 }}
        >
          <Text className="text-base font-semibold text-neutral-900">
            {item.QuestionText}
          </Text>
          {item.details ? (
            <Text className="mt-2 text-sm text-neutral-600" numberOfLines={3}>
              {item.details}
            </Text>
          ) : null}
          {item.endDate ? (
            <Text className="mt-2 text-xs text-neutral-500">
              {t("questionList.ends", { date: item.endDate })}
            </Text>
          ) : null}
        </Pressable>
      )}
    />
  );
}
