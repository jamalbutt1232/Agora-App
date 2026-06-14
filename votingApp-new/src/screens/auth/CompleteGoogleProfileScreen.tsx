import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { AuthSelectField } from "../../components/auth/AuthSelectField";
import { KeyboardAwareForm } from "../../components/common/KeyboardAwareForm";
import { ItalyCityPickerField } from "../../components/geo/ItalyCityPickerField";
import { SkeletonField } from "../../components/skeleton";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { colors } from "../../constants/colors";
import {
  useCitiesForProvinceQuery,
  useProvincesQuery,
} from "../../hooks/useGeoFromApi";
import { useCompleteGoogleProfile } from "../../hooks/useAuth";
import {
  getApiErrorMessage,
  resolveNetworkAlertMessage,
} from "../../utils/errorHandler";
import { validateClaimedAge } from "../../utils/dobSignup";
import {
  normalizeSelectValue,
  sameSelectValue,
} from "../../utils/selectFieldUtils";

const PRIMARY = colors.primary;
const CANVAS = "#F5F2FA";
const GENDER_NONE = "__none__";

type FieldErrors = Partial<Record<"age" | "consent", string>>;

export function CompleteGoogleProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const [gender, setGender] = useState<string>(GENDER_NONE);
  const [age, setAge] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [dataProcessingConsent, setDataProcessingConsent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [notificationsConsent, setNotificationsConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const completeMutation = useCompleteGoogleProfile();
  const provincesQ = useProvincesQuery();
  const citiesQ = useCitiesForProvinceQuery(provinceId);

  useEffect(() => {
    const list = provincesQ.data;
    if (!list?.length || provinceId) return;
    setProvinceId(normalizeSelectValue(list[0]!.provinceID));
  }, [provincesQ.data, provinceId]);

  const cityOptions = citiesQ.data ?? [];

  useEffect(() => {
    if (cityOptions.length === 0) {
      if (cityId !== "") setCityId("");
      return;
    }
    if (!cityOptions.some((c) => sameSelectValue(c.cityID, cityId))) {
      setCityId(normalizeSelectValue(cityOptions[0]!.cityID));
    }
  }, [cityOptions, cityId]);

  const genders = useMemo(
    () =>
      [
        { label: t("signup.genderMale"), value: "m" },
        { label: t("signup.genderFemale"), value: "f" },
      ] as const,
    [t],
  );

  const provinceOptions = useMemo(
    () =>
      (provincesQ.data ?? []).map((p) => ({
        label: p.name,
        value: normalizeSelectValue(p.provinceID),
      })),
    [provincesQ.data],
  );

  function runValidation(): boolean {
    const next: FieldErrors = {};
    const ageCode = validateClaimedAge(age);
    if (ageCode) {
      const ageKey =
        ageCode === "required"
          ? "signup.ageRequired"
          : ageCode === "invalid"
            ? "signup.ageInvalid"
            : ageCode === "min"
              ? "signup.ageMin"
              : "signup.ageMax";
      next.age = t(ageKey);
    }
    if (gender === GENDER_NONE) {
      appAlert(t("common.errorTitle"), t("google.genderRequired"));
      return false;
    }
    if (!privacyAccepted || !dataProcessingConsent || !termsAccepted) {
      next.consent = t("signup.consentRequired");
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit() {
    if (!runValidation()) return;
    if (!cityId || !provinceId) {
      appAlert(t("signup.cityInvalidTitle"), t("signup.cityInvalidBody"));
      return;
    }

    try {
      await completeMutation.mutateAsync({
        age: age.trim(),
        gender,
        provinceID: provinceId,
        cityID: cityId,
        privacyAccepted,
        dataProcessingConsent,
        termsAccepted,
        notificationsConsent,
      });
    } catch (unknownErr) {
      const networkMsg = resolveNetworkAlertMessage(unknownErr);
      if (networkMsg) {
        appAlert(t("common.connectionFailed"), networkMsg);
        return;
      }
      appAlert(t("common.errorTitle"), getApiErrorMessage(unknownErr));
    }
  }

  return (
    <KeyboardAwareForm
      style={{ backgroundColor: CANVAS }}
      scrollClassName="px-5"
      contentContainerStyle={{ paddingTop: insets.top + 16 }}
    >
        <Pressable
          onPress={() => navigation.goBack()}
          className="mb-4 h-10 w-10 items-center justify-center rounded-full bg-white"
          hitSlop={12}
        >
          <MaterialIcons name="arrow-back" size={22} color={PRIMARY} />
        </Pressable>

        <Text className="text-center font-heading text-[24px]" style={{ color: PRIMARY }}>
          {t("google.completeProfileTitle")}
        </Text>
        <Text className="mt-3 text-center text-[15px] leading-[22px] text-neutral-600">
          {t("google.completeProfileInstruction")}
        </Text>

        <View className="mt-6 gap-1">
          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {t("signup.gender")}
            </Text>
            <AuthSelectField
              options={[
                { label: t("google.selectGender"), value: GENDER_NONE },
                ...genders,
              ]}
              value={gender}
              onChange={(v) => setGender(normalizeSelectValue(v))}
              placeholder={t("google.selectGender")}
              modalTitle={t("signup.gender")}
              accessibilityLabel={t("signup.gender")}
            />
          </View>

          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {t("signup.age")}
            </Text>
            <AuthFieldShell hasError={Boolean(fieldErrors.age)}>
              <TextInput
                value={age}
                onChangeText={(text) => {
                  setAge(text.replace(/\D/g, "").slice(0, 3));
                  if (fieldErrors.age) {
                    setFieldErrors({});
                  }
                }}
                keyboardType="number-pad"
                className="px-4 py-3.5 text-base text-neutral-900"
                placeholder={t("signup.agePlaceholder")}
                placeholderTextColor="#9ca3af"
              />
            </AuthFieldShell>
            {fieldErrors.age ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.age}</Text>
            ) : null}
          </View>

          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {t("signup.province")}
            </Text>
            {provincesQ.isPending ? (
              <SkeletonField height={Platform.OS === "ios" ? 180 : 52} />
            ) : (
              <AuthSelectField
                options={provinceOptions}
                value={provinceId}
                onChange={(v) => {
                  setProvinceId(normalizeSelectValue(v));
                  setCityId("");
                }}
                modalTitle={t("signup.province")}
                accessibilityLabel={t("signup.province")}
                disabled={provinceOptions.length === 0}
              />
            )}
          </View>

          <ItalyCityPickerField
            label={t("signup.city")}
            cityOptions={cityOptions}
            cityId={cityId}
            onChangeCityId={(id) => setCityId(normalizeSelectValue(id))}
            variant="auth"
            loading={Boolean(provinceId && citiesQ.isFetching && !citiesQ.data?.length)}
          />

          <View className="gap-3 py-2">
            {(
              [
                [privacyAccepted, setPrivacyAccepted, t("signup.consentPrivacy")],
                [dataProcessingConsent, setDataProcessingConsent, t("signup.consentDataProcessing")],
                [termsAccepted, setTermsAccepted, t("signup.consentTerms")],
                [notificationsConsent, setNotificationsConsent, t("signup.consentNotifications")],
              ] as const
            ).map(([checked, setter, label]) => (
              <Pressable
                key={label}
                onPress={() => {
                  setter(!checked);
                  if (fieldErrors.consent) {
                    setFieldErrors((e) => ({ ...e, consent: undefined }));
                  }
                }}
                className="flex-row items-start gap-3"
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
              >
                <MaterialIcons
                  name={checked ? "check-box" : "check-box-outline-blank"}
                  size={22}
                  color={PRIMARY}
                />
                <Text className="flex-1 text-sm leading-5 text-neutral-700">{label}</Text>
              </Pressable>
            ))}
            {fieldErrors.consent ? (
              <Text className="text-sm text-red-600">{fieldErrors.consent}</Text>
            ) : null}
          </View>

          <PrimaryCta
            label={t("google.completeProfileSubmit")}
            onPress={onSubmit}
            loading={completeMutation.isPending}
            disabled={completeMutation.isPending || provincesQ.isPending}
            className="mt-6 h-[54px] w-full"
          />
        </View>
    </KeyboardAwareForm>
  );
}
