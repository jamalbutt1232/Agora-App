import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { useQuestionsByCityQuery } from "../../hooks/useQuestionsList";
import type { HomeStackParamList } from "../../navigation/types";
import {
  questionUserHasVoted,
  voteOnQuestion,
  type QuestionListRow,
} from "../../services/questionService";
import { appAlert } from "../../utils/appAlert";
import { questionRowId } from "../../utils/listKeys";
import { localizeBallotText } from "../../utils/ballotContentLocalize";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

function unansweredQuestions(list: QuestionListRow[]): QuestionListRow[] {
  return list.filter((item) => {
    const id = questionRowId(item as Record<string, unknown>);
    return id != null && !questionUserHasVoted(item);
  });
}

export function ConsultationQuestionnaireScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<Nav>();
  const qc = useQueryClient();
  const listQ = useQuestionsByCityQuery();
  const [answers, setAnswers] = useState<Record<number, 0 | 1>>({});
  const [submitting, setSubmitting] = useState(false);

  const questions = useMemo(
    () => unansweredQuestions(listQ.data ?? []),
    [listQ.data],
  );

  const answeredCount = useMemo(
    () => questions.filter((q) => {
      const id = questionRowId(q as Record<string, unknown>);
      return id != null && answers[id] != null;
    }).length,
    [answers, questions],
  );

  const voteMut = useMutation({ mutationFn: voteOnQuestion });

  async function onSubmitAll() {
    const pending = questions.filter((q) => {
      const id = questionRowId(q as Record<string, unknown>);
      return id != null && answers[id] != null;
    });
    if (pending.length === 0) {
      appAlert(t("common.errorTitle"), t("consultationPack.selectAtLeastOne"));
      return;
    }
    setSubmitting(true);
    try {
      for (const q of pending) {
        const id = questionRowId(q as Record<string, unknown>)!;
        await voteMut.mutateAsync({ questionID: id, vote: answers[id]! });
      }
      await qc.invalidateQueries({ queryKey: ["questions"] });
      await qc.invalidateQueries({ queryKey: ["questions", "byCity"] });
      appAlert(t("common.success"), t("consultationPack.submitSuccess"));
      navigation.goBack();
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("common.tryLater");
      appAlert(t("common.errorTitle"), msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (listQ.isPending) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color={APP_PRIMARY} />
      </View>
    );
  }

  if (questions.length === 0) {
    return (
      <DetailScreenLayout>
        <View className="p-6" style={APP_CARD_SHELL}>
          <Text className="text-center text-base" style={{ color: APP_INK_MUTED }}>
            {t("consultationPack.empty")}
          </Text>
          <View className="mt-4">
            <PrimaryCta label={t("common.back")} onPress={() => navigation.goBack()} />
          </View>
        </View>
      </DetailScreenLayout>
    );
  }

  return (
    <DetailScreenLayout paddingBottom={48}>
      <Text className="mb-1 font-heading text-[20px]" style={{ color: APP_PRIMARY }}>
        {t("consultationPack.title")}
      </Text>
      <Text className="mb-4 text-[15px] leading-6" style={{ color: APP_INK_MUTED }}>
        {t("consultationPack.intro")}
      </Text>
      <View
        className="mb-4 self-start rounded-full px-3 py-1.5"
        style={{ backgroundColor: APP_SURFACE_LAVENDER }}
      >
        <Text className="font-button text-sm" style={{ color: APP_PRIMARY }}>
          {t("questionList.progress", {
            current: answeredCount,
            total: questions.length,
          })}
        </Text>
      </View>

      {questions.map((item, index) => {
        const id = questionRowId(item as Record<string, unknown>);
        if (id == null) return null;
        const selected = answers[id];
        return (
          <View key={id} className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
            <View
              className="px-4 py-3"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <Text className="text-xs font-semibold" style={{ color: APP_PRIMARY }}>
                {t("questionList.progress", {
                  current: index + 1,
                  total: questions.length,
                })}
              </Text>
            </View>
            <View className="px-4 py-3">
              <Text className="font-heading text-[16px] leading-6 text-neutral-900">
                {localizeBallotText(item.QuestionText, i18n.language) ||
                  item.QuestionText}
              </Text>
              <View className="mt-4 flex-row justify-around">
                <Pressable
                  onPress={() => setAnswers((prev) => ({ ...prev, [id]: 1 }))}
                  className="items-center active:opacity-90"
                >
                  <View
                    className="h-14 w-14 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: selected === 1 ? APP_PRIMARY : APP_SURFACE_LAVENDER,
                      borderWidth: 2,
                      borderColor: APP_PRIMARY,
                    }}
                  >
                    <MaterialIcons
                      name="thumb-up"
                      size={26}
                      color={selected === 1 ? "#fff" : APP_PRIMARY}
                    />
                  </View>
                  <Text className="mt-1 text-sm font-heading" style={{ color: APP_PRIMARY }}>
                    {t("questionDetail.yes")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setAnswers((prev) => ({ ...prev, [id]: 0 }))}
                  className="items-center active:opacity-90"
                >
                  <View
                    className="h-14 w-14 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: selected === 0 ? "#b91c1c" : "#FEF2F2",
                      borderWidth: 2,
                      borderColor: "#b91c1c",
                    }}
                  >
                    <MaterialIcons
                      name="thumb-down"
                      size={26}
                      color={selected === 0 ? "#fff" : "#b91c1c"}
                    />
                  </View>
                  <Text className="mt-1 text-sm font-heading text-red-800">
                    {t("questionDetail.no")}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        );
      })}

      <PrimaryCta
        label={t("consultationPack.submitAll")}
        onPress={() => void onSubmitAll()}
        loading={submitting}
        disabled={submitting || answeredCount === 0}
      />
      <View className="mt-3">
        <PrimaryCta
          label={t("common.back")}
          onPress={() => navigation.goBack()}
          variant="outline"
          disabled={submitting}
        />
      </View>
    </DetailScreenLayout>
  );
}
