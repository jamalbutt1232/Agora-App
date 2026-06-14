import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Text, TextInput, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";

import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { AuthSelectField } from "../../components/auth/AuthSelectField";
import { DatePickerField } from "../../components/common/DatePickerField";
import { KeyboardAwareForm } from "../../components/common/KeyboardAwareForm";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_INK_MUTED,
} from "../../constants/appTheme";
import { useVerifiedPolitician } from "../../hooks/useVerifiedPolitician";
import type { HomeStackParamList } from "../../navigation/types";
import { submitPoliticianPoll } from "../../services/politicianSubmissionService";
import { appAlert } from "../../utils/appAlert";
import { resolveNetworkAlertMessage } from "../../utils/errorHandler";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

const RESPONSE_TYPES = [
  { value: "BINARY_NULLABLE", labelKey: "politicianSubmit.responseBinary" },
  { value: "LIKERT_5", labelKey: "politicianSubmit.responseLikert" },
  { value: "SATISFACTION_5", labelKey: "politicianSubmit.responseSatisfaction" },
] as const;

function LabeledField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="mb-3">
      <Text className="mb-1.5 text-sm font-medium text-neutral-500">{label}</Text>
      {children}
    </View>
  );
}

export function PoliticianSubmitPollScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();
  const { isVerifiedPolitician } = useVerifiedPolitician();
  const [questionText, setQuestionText] = useState("");
  const [sText, setSText] = useState("");
  const [details, setDetails] = useState("");
  const [endDate, setEndDate] = useState("");
  const [responseType, setResponseType] = useState<string>("BINARY_NULLABLE");
  const [submitting, setSubmitting] = useState(false);

  const minDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const canSubmit = useMemo(
    () =>
      isVerifiedPolitician &&
      questionText.trim().length > 0 &&
      details.trim().length > 0 &&
      endDate.trim().length > 0,
    [details, endDate, isVerifiedPolitician, questionText],
  );

  async function onSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await submitPoliticianPoll({
        questionText: questionText.trim(),
        sText: sText.trim() || questionText.trim(),
        endDate: endDate.trim(),
        details: details.trim(),
        responseType: responseType as "BINARY_NULLABLE" | "LIKERT_5" | "SATISFACTION_5",
      });
      await queryClient.invalidateQueries({ queryKey: ["myBallotSubmissions"] });
      appAlert(t("common.success"), t("politicianSubmit.pollSuccess"));
      navigation.goBack();
    } catch (e) {
      appAlert(
        t("common.errorTitle"),
        resolveNetworkAlertMessage(e) ?? t("common.tryLater"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!isVerifiedPolitician) {
    return (
      <View className="flex-1 items-center justify-center px-6" style={{ backgroundColor: APP_CANVAS }}>
        <Text className="text-center text-base" style={{ color: APP_INK_MUTED }}>
          {t("politicianSubmit.verifiedOnly")}
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAwareForm
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
    >
      <Text className="mb-4 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
        {t("politicianSubmit.pollIntro")}
      </Text>

      <View className="mb-4 p-4" style={APP_CARD_SHELL}>
        <LabeledField label={t("politicianSubmit.pollQuestionLabel")}>
          <AuthFieldShell>
            <TextInput
              value={questionText}
              onChangeText={setQuestionText}
              placeholder={t("politicianSubmit.pollQuestionPlaceholder")}
              className="px-4 py-3.5 text-base text-neutral-900"
              multiline
              placeholderTextColor="#9ca3af"
            />
          </AuthFieldShell>
        </LabeledField>

        <LabeledField label={t("politicianSubmit.subtitleLabel")}>
          <AuthFieldShell>
            <TextInput
              value={sText}
              onChangeText={setSText}
              placeholder={t("politicianSubmit.subtitlePlaceholder")}
              className="px-4 py-3.5 text-base text-neutral-900"
              placeholderTextColor="#9ca3af"
            />
          </AuthFieldShell>
        </LabeledField>

        <LabeledField label={t("politicianSubmit.detailsLabel")}>
          <AuthFieldShell>
            <TextInput
              value={details}
              onChangeText={setDetails}
              placeholder={t("politicianSubmit.detailsPlaceholder")}
              className="px-4 py-3.5 text-base text-neutral-900"
              multiline
              placeholderTextColor="#9ca3af"
            />
          </AuthFieldShell>
        </LabeledField>

        <DatePickerField
          label={t("politicianSubmit.endDateLabel")}
          value={endDate}
          onChange={setEndDate}
          minimumDate={minDate}
        />

        <LabeledField label={t("politicianSubmit.responseTypeLabel")}>
          <AuthSelectField
            options={RESPONSE_TYPES.map((opt) => ({
              value: opt.value,
              label: t(opt.labelKey),
            }))}
            value={responseType}
            onChange={setResponseType}
            modalTitle={t("politicianSubmit.responseTypeLabel")}
          />
        </LabeledField>
      </View>

      <PrimaryCta
        label={t("politicianSubmit.pollCta")}
        onPress={() => void onSubmit()}
        disabled={!canSubmit || submitting}
        loading={submitting}
      />
    </KeyboardAwareForm>
  );
}
