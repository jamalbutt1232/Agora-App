import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Text, TextInput, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";

import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { DatePickerField } from "../../components/common/DatePickerField";
import { ItalyCityPickerField } from "../../components/geo/ItalyCityPickerField";
import { KeyboardAwareForm } from "../../components/common/KeyboardAwareForm";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
} from "../../constants/appTheme";
import { useCitiesForProvinceQuery, useCityDetailQuery, useProvincesQuery } from "../../hooks/useGeoFromApi";
import { useVerifiedPolitician } from "../../hooks/useVerifiedPolitician";
import type { HomeStackParamList } from "../../navigation/types";
import { useAuthStore } from "../../store/authStore";
import { submitPoliticianConsultation } from "../../services/politicianSubmissionService";
import { appAlert } from "../../utils/appAlert";
import { resolveNetworkAlertMessage } from "../../utils/errorHandler";
import { normalizeSelectValue } from "../../utils/selectFieldUtils";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

function LabeledField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="mb-3">
      <Text className="mb-1.5 text-sm font-medium text-neutral-500">{label}</Text>
      {children}
    </View>
  );
}

export function PoliticianSubmitConsultationScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();
  const session = useAuthStore((s) => s.session);
  const { application, isVerifiedPolitician } = useVerifiedPolitician();
  const sessionCityId = normalizeSelectValue(session?.cId ?? "");
  const [qText, setQText] = useState("");
  const [details, setDetails] = useState("");
  const [endDate, setEndDate] = useState("");
  const [cityId, setCityId] = useState(sessionCityId);
  const [provinceId, setProvinceId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const lockCity = application?.territoryType === "municipality";
  const cityDetailQ = useCityDetailQuery(sessionCityId, lockCity && Boolean(sessionCityId));
  const provincesQ = useProvincesQuery();
  const citiesQ = useCitiesForProvinceQuery(provinceId);

  const minDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  useEffect(() => {
    if (lockCity && sessionCityId) {
      setCityId(sessionCityId);
      return;
    }
    const detail = cityDetailQ.data;
    const plist = provincesQ.data;
    if (!provinceId && detail?.provinceID) {
      setProvinceId(normalizeSelectValue(detail.provinceID));
    } else if (!provinceId && plist?.length) {
      setProvinceId(normalizeSelectValue(plist[0].provinceID));
    }
  }, [cityDetailQ.data, lockCity, provinceId, provincesQ.data, sessionCityId]);

  const canSubmit = useMemo(
    () =>
      isVerifiedPolitician &&
      qText.trim().length > 0 &&
      details.trim().length > 0 &&
      endDate.trim().length > 0 &&
      cityId.trim().length > 0,
    [cityId, details, endDate, isVerifiedPolitician, qText],
  );

  async function onSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await submitPoliticianConsultation({
        cityID: cityId.trim(),
        qText: qText.trim(),
        endDate: endDate.trim(),
        details: details.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ["myBallotSubmissions"] });
      appAlert(t("common.success"), t("politicianSubmit.consultationSuccess"));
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
        {t("politicianSubmit.consultationIntro")}
      </Text>

      <View className="mb-4 p-4" style={APP_CARD_SHELL}>
        <LabeledField label={t("politicianSubmit.questionLabel")}>
          <AuthFieldShell>
            <TextInput
              value={qText}
              onChangeText={setQText}
              placeholder={t("politicianSubmit.questionPlaceholder")}
              className="px-4 py-3.5 text-base text-neutral-900"
              multiline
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

        {lockCity ? (
          <LabeledField label={t("politicianSubmit.cityLabel")}>
            <AuthFieldShell focusable={false}>
              <Text className="px-4 py-3.5 text-base text-neutral-900">
                {cityDetailQ.data?.name ?? application?.territoryLabel ?? cityId}
              </Text>
            </AuthFieldShell>
          </LabeledField>
        ) : (
          <ItalyCityPickerField
            label={t("politicianSubmit.cityLabel")}
            cityOptions={citiesQ.data ?? []}
            cityId={cityId}
            onChangeCityId={setCityId}
            loading={citiesQ.isPending}
            provinceSelected={Boolean(provinceId)}
          />
        )}
      </View>

      <PrimaryCta
        label={t("politicianSubmit.consultationCta")}
        onPress={() => void onSubmit()}
        disabled={!canSubmit || submitting}
        loading={submitting}
      />
    </KeyboardAwareForm>
  );
}
