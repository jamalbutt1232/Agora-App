import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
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
import { fetchQuestionVotes, voteOnQuestion } from "../../services/questionService";

type R = RouteProp<HomeStackParamList, "QuestionDetail">;

export function QuestionDetailScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { params } = useRoute<R>();
  const { questionId, questionText } = params;
  const qc = useQueryClient();

  const votesQ = useQuery({
    queryKey: ["questionVotes", questionId],
    queryFn: () => fetchQuestionVotes(questionId),
  });

  const voteMut = useMutation({
    mutationFn: voteOnQuestion,
    onSuccess: () => {
      Alert.alert(t("questionDetail.voteOkTitle"), t("questionDetail.voteOkBody"));
      void qc.invalidateQueries({ queryKey: ["questions"] });
      void qc.invalidateQueries({ queryKey: ["questionVotes", questionId] });
    },
    onError: (e: Error) => {
      Alert.alert(t("common.errorTitle"), e.message);
    },
  });

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingBottom: 32 }}>
      {questionText ? (
        <Text className="px-4 pt-4 text-lg leading-7 text-neutral-900">{questionText}</Text>
      ) : null}

      <View className="mt-6 flex-row justify-center gap-4 px-4">
        <Pressable
          onPress={() =>
            voteMut.mutate({ questionID: questionId, vote: 1 })
          }
          disabled={voteMut.isPending}
          className="rounded-full bg-green-600 px-8 py-3 active:opacity-90"
        >
          <Text className="text-center font-bold text-white">{t("questionDetail.yes")}</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            voteMut.mutate({ questionID: questionId, vote: 0 })
          }
          disabled={voteMut.isPending}
          className="rounded-full bg-red-600 px-8 py-3 active:opacity-90"
        >
          <Text className="text-center font-bold text-white">{t("questionDetail.no")}</Text>
        </Pressable>
      </View>

      {voteMut.isPending ? (
        <View className="mt-4 items-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : null}

      <View className="mx-4 mt-8">
        <Text className="text-base font-semibold text-neutral-900">
          {t("questionDetail.resultsTitle")}
        </Text>
        {votesQ.isPending ? (
          <ActivityIndicator className="mt-4" color={colors.primary} />
        ) : votesQ.isError ? (
          <Text className="mt-2 text-red-700">
            {votesQ.error instanceof Error
              ? votesQ.error.message
              : t("common.tryLater")}
          </Text>
        ) : (
          (votesQ.data ?? []).map((row, i) => (
            <Text key={i} className="mt-1 text-neutral-800">
              {t("questionDetail.resultRow", {
                answer: String(row.answer),
                count: row.frequency,
              })}
            </Text>
          ))
        )}
        {!votesQ.isPending && votesQ.data?.length === 0 ? (
          <Text className="mt-1 text-neutral-500">{t("questionDetail.noVotes")}</Text>
        ) : null}
      </View>

      <Pressable
        onPress={() => navigation.goBack()}
        className="mx-8 mt-10 self-center rounded-lg bg-primary px-8 py-3 active:opacity-90"
      >
        <Text className="font-bold text-white">{t("common.back")}</Text>
      </Pressable>
    </ScrollView>
  );
}
