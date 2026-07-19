import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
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
import { useQuestionsByCityQuery } from "../../hooks/useQuestionsList";
import type { HomeStackParamList } from "../../navigation/types";
import type { QuestionListRow } from "../../services/questionService";
import { questionUserHasVoted } from "../../services/questionService";
import { FavouriteHeartButton } from "../../components/common/FavouriteHeartButton";
import { ballotDetailsForDisplay } from "../../utils/ballotDisplay";
import { localizeBallotText } from "../../utils/ballotContentLocalize";
import { questionListKey, questionRowId } from "../../utils/listKeys";
import { useAuthStore } from "../../store/authStore";

type Nav = NativeStackNavigationProp<HomeStackParamList, "ConsultationSearch">;

function matchesQuery(item: QuestionListRow, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const hay = [
    item.QuestionText,
    item.details ?? "",
    String(item.questionPollID ?? ""),
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(needle);
}

export function ConsultationSearchScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<Nav>();
  const cityId = useAuthStore((s) => s.session?.cId ?? "");
  const [query, setQuery] = useState("");
  const listQ = useQuestionsByCityQuery();

  const filtered = useMemo(() => {
    const rows = listQ.data ?? [];
    return rows.filter((row) => matchesQuery(row, query));
  }, [listQ.data, query]);

  function openQuestion(item: QuestionListRow) {
    const qId = questionRowId(item as Record<string, unknown>);
    if (qId == null) return;
    const text =
      localizeBallotText(item.QuestionText, i18n.language) ||
      t("questionDetail.headerFallback");
    const title = text.length > 42 ? `${text.slice(0, 40)}…` : text;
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

  if (!cityId.trim()) {
    return (
      <View
        className="flex-1 justify-center px-6"
        style={{ backgroundColor: APP_CANVAS }}
      >
        <View className="p-6" style={APP_CARD_SHELL}>
          <Text className="text-center text-base leading-6" style={{ color: APP_INK_MUTED }}>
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
            onPress={() => void listQ.refetch()}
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
      <View className="mx-4 mt-3 mb-2 px-3 py-2" style={APP_CARD_SHELL}>
        <View className="flex-row items-center gap-2 px-1">
          <MaterialIcons name="search" size={22} color={APP_PRIMARY} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("consultationSearch.placeholder")}
            placeholderTextColor="#9ca3af"
            className="flex-1 py-2.5 text-base text-neutral-900"
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item, index) =>
          questionListKey(item as Record<string, unknown>, index)
        }
        contentContainerStyle={
          filtered.length === 0
            ? { flexGrow: 1, paddingBottom: 24 }
            : { paddingBottom: 24 }
        }
        refreshControl={
          <RefreshControl
            refreshing={listQ.isFetching && !listQ.isPending}
            onRefresh={() => void listQ.refetch()}
            tintColor={APP_PRIMARY}
            colors={[APP_PRIMARY]}
          />
        }
        ListEmptyComponent={
          <View className="mx-4 mt-4 p-6" style={APP_CARD_SHELL}>
            <MaterialIcons
              name="search-off"
              size={40}
              color={APP_PRIMARY}
              style={{ alignSelf: "center" }}
            />
            <Text
              className="mt-3 text-center text-base leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {query.trim()
                ? t("consultationSearch.noMatches")
                : t("questionList.empty")}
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
                <MaterialIcons name="how-to-vote" size={22} color={APP_PRIMARY} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-heading text-[16px] leading-5 text-neutral-900">
                  {localizeBallotText(item.QuestionText, i18n.language) ||
                    item.QuestionText}
                </Text>
                {displayDetails ? (
                  <Text
                    className="mt-2 text-sm leading-5"
                    style={{ color: APP_INK_MUTED }}
                    numberOfLines={2}
                  >
                    {localizeBallotText(displayDetails, i18n.language)}
                  </Text>
                ) : null}
              </View>
              <FavouriteHeartButton
                kind="consultation"
                id={Number(item.questionPollID)}
                className="mt-1"
              />
              <MaterialIcons name="chevron-right" size={24} color={APP_PRIMARY} style={{ marginLeft: 4 }} />
            </View>
          </Pressable>
          );
        }}
      />
    </View>
  );
}
