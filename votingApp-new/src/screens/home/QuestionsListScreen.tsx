import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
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
import { Skeleton, SkeletonList } from "../../components/skeleton";
import {
  useQuestionsByCityQuery,
  useQuestionsCityCountQuery,
} from "../../hooks/useQuestionsList";
import type { HomeStackParamList } from "../../navigation/types";
import { ballotDetailsForDisplay } from "../../utils/ballotDisplay";
import {
  consultationCountForCity,
  questionUserHasVoted,
  type QuestionListRow,
} from "../../services/questionService";
import { useAuthStore } from "../../store/authStore";
import { appAlert } from "../../utils/appAlert";
import { questionListKey, questionRowId } from "../../utils/listKeys";

type Nav = NativeStackNavigationProp<HomeStackParamList, "QuestionsList">;

function ListCountBanner({
  countQ,
  indexCount,
}: {
  countQ: ReturnType<typeof useQuestionsCityCountQuery>;
  indexCount: number | null;
}) {
  const { t } = useTranslation();

  let message: string | null = null;
  if (countQ.isError) {
    message = t("questionList.countIndexUnavailable");
  } else if (indexCount != null) {
    message = t("questionList.countInCityIndex", { count: indexCount });
  } else if (countQ.isPending) {
    return (
      <View className="mx-4 mb-3 mt-2 px-4 py-3" style={APP_CARD_SHELL}>
        <View className="flex-row items-center gap-3">
          <Skeleton width={20} height={20} borderRadius={10} />
          <Skeleton width="70%" height={14} borderRadius={6} />
        </View>
      </View>
    );
  }

  if (!message) return null;

  return (
    <View className="mx-4 mb-3 mt-2 px-4 py-3" style={APP_CARD_SHELL}>
      <View className="flex-row items-center justify-center gap-2">
        <MaterialIcons name="how-to-vote" size={20} color={APP_PRIMARY} />
        <Text
          className="flex-1 text-center text-sm font-semibold leading-5"
          style={{ color: APP_INK_MUTED }}
        >
          {message}
        </Text>
      </View>
    </View>
  );
}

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
      <View
        className="flex-1 justify-center px-6"
        style={{ backgroundColor: APP_CANVAS }}
      >
        <View className="p-6" style={APP_CARD_SHELL}>
          <MaterialIcons
            name="location-off"
            size={40}
            color={APP_PRIMARY}
            style={{ alignSelf: "center" }}
          />
          <Text
            className="mt-3 text-center text-base leading-6"
            style={{ color: APP_INK_MUTED }}
          >
            {t("questionList.noCityInSession")}
          </Text>
        </View>
      </View>
    );
  }

  if (listQ.isPending) {
    return <SkeletonList count={6} showAvatar={false} lines={2} />;
  }

  if (listQ.isError) {
    return (
      <View
        className="flex-1 justify-center px-6"
        style={{ backgroundColor: APP_CANVAS }}
      >
        <View className="p-4" style={APP_CARD_SHELL}>
          <Text className="text-center text-base text-red-700">
            {listQ.error instanceof Error
              ? listQ.error.message
              : t("common.tryLater")}
          </Text>
          <Pressable
            onPress={() => void onRefresh()}
            className="mt-4 h-[48px] items-center justify-center self-center rounded-[14px] px-8 active:opacity-95"
            style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
          >
            <Text className="font-button text-white">{t("common.retry")}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const list = listQ.data ?? [];

  function openQuestion(item: QuestionListRow) {
    const qId =
      item.questionPollID ??
      questionRowId(item as Record<string, unknown>);
    if (qId == null) {
      appAlert(t("common.errorTitle"), t("common.tryLater"));
      return;
    }
    const text = item.QuestionText?.trim() || t("questionDetail.headerFallback");
    const title =
      text.length > 42 ? `${text.slice(0, 40)}…` : text;
    navigation.navigate("QuestionDetail", {
      questionId: qId,
      title,
      questionText: text,
      details: ballotDetailsForDisplay(item.details) ?? undefined,
      endDate: item.endDate,
      picture: item.picture ?? undefined,
      userHasVoted: questionUserHasVoted(item),
    });
  }

  const refreshing =
    (listQ.isFetching && !listQ.isPending) ||
    (countQ.isFetching && !countQ.isPending);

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
        data={list}
        keyExtractor={(item, index) =>
          questionListKey(item as Record<string, unknown>, index)
        }
        contentContainerStyle={
          list.length === 0
            ? { flexGrow: 1, paddingBottom: 24 }
            : { paddingTop: 8, paddingBottom: 24 }
        }
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={APP_PRIMARY}
            colors={[APP_PRIMARY]}
          />
        }
        ListHeaderComponent={
          <ListCountBanner countQ={countQ} indexCount={indexCount} />
        }
        ListEmptyComponent={
          <View className="mx-4 mt-4 p-6" style={APP_CARD_SHELL}>
            <MaterialIcons
              name="forum"
              size={40}
              color={APP_PRIMARY}
              style={{ alignSelf: "center" }}
            />
            <Text
              className="mt-3 text-center text-base leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {t("questionList.empty")}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const displayDetails = ballotDetailsForDisplay(item.details);
          return (
          <Pressable
            onPress={() => openQuestion(item)}
            className="mx-4 mb-3 px-3 py-3.5 active:opacity-90"
            style={APP_CARD_SHELL}
          >
            <View className="flex-row items-start">
              <View
                className="mr-3 mt-0.5 h-11 w-11 items-center justify-center rounded-full"
                style={{ backgroundColor: APP_SURFACE_LAVENDER }}
              >
                <MaterialIcons
                  name="how-to-vote"
                  size={22}
                  color={APP_PRIMARY}
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-heading text-[16px] leading-5 text-neutral-900">
                  {item.QuestionText}
                </Text>
                {displayDetails ? (
                  <Text
                    className="mt-2 text-sm leading-5"
                    style={{ color: APP_INK_MUTED }}
                    numberOfLines={3}
                  >
                    {displayDetails}
                  </Text>
                ) : null}
                {item.endDate ? (
                  <View
                    className="mt-2 flex-row items-center self-start rounded-full px-2.5 py-1"
                    style={{ backgroundColor: APP_SURFACE_LAVENDER }}
                  >
                    <MaterialIcons
                      name="event"
                      size={14}
                      color={APP_PRIMARY}
                    />
                    <Text
                      className="ml-1 text-xs font-semibold"
                      style={{ color: APP_PRIMARY }}
                    >
                      {t("questionList.ends", { date: item.endDate })}
                    </Text>
                  </View>
                ) : null}
              </View>
              <MaterialIcons
                name="chevron-right"
                size={24}
                color={APP_PRIMARY}
                style={{ marginTop: 4 }}
              />
            </View>
          </Pressable>
          );
        }}
      />
    </View>
  );
}
