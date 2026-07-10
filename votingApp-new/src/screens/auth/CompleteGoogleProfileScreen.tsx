import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Linking,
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
const LABEL_COLOR = "#6B7280";
const BODY_COLOR = "#4B5563";
const GENDER_NONE = "__none__";
const FIELD_GAP = 18;
const H_PAD = 20;

const PRIVACY_URL = "https://admin.agoraapp.tech/privacy-policy";
const TERMS_URL = "https://admin.agoraapp.tech/terms-and-conditions";

type FieldErrors = Partial<Record<"age" | "consent", string>>;

/** Prefer translated string; never show a raw i18n key path on screen. */
function useSafeT() {
  const { t } = useTranslation();
  return useCallback(
    (key: string, fallback: string) => {
      const value = t(key);
      if (!value || value === key || value.startsWith("google.")) {
        return fallback;
      }
      return value;
    },
    [t],
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <Text
      className="mb-2 text-[14px] font-medium"
      style={{ color: LABEL_COLOR }}
    >
      {children}
    </Text>
  );
}

function ConsentRow({
  checked,
  onToggle,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <View className="flex-row items-start" style={{ gap: 12 }}>
      <Pressable
        onPress={onToggle}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
      >
        <MaterialIcons
          name={checked ? "check-box" : "check-box-outline-blank"}
          size={24}
          color={PRIMARY}
          style={{ marginTop: 1 }}
        />
      </Pressable>
      <Pressable onPress={onToggle} className="flex-1" accessibilityRole="button">
        <Text className="text-[14px] leading-5" style={{ color: BODY_COLOR }}>
          {children}
        </Text>
      </Pressable>
    </View>
  );
}

function LegalLink({ label, url }: { label: string; url: string }) {
  return (
    <Text
      onPress={() => {
        void Linking.openURL(url);
      }}
      accessibilityRole="link"
      style={{ color: PRIMARY, fontWeight: "600", textDecorationLine: "underline" }}
    >
      {label}
    </Text>
  );
}

export function CompleteGoogleProfileScreen() {
  const { t } = useTranslation();
  const tx = useSafeT();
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

  const copy = useMemo(
    () => ({
      title: tx("google.completeProfileTitle", "Complete Your Profile"),
      instruction: tx(
        "google.completeProfileInstruction",
        "Please provide a few details to personalize your experience.",
      ),
      genderLabel: tx("google.genderLabel", "Gender"),
      selectGender: tx("google.selectGender", "Select your gender"),
      ageLabel: tx("google.ageLabel", "Age"),
      agePlaceholder: tx("google.agePlaceholder", "Enter your age"),
      provinceLabel: tx("google.provinceLabel", "Province"),
      provincePlaceholder: tx(
        "google.provincePlaceholder",
        "Select your province",
      ),
      cityLabel: tx("google.cityLabel", "City"),
      cityPlaceholder: tx("google.cityPlaceholder", "Select your city"),
      submit: tx("google.completeProfileSubmit", "Complete Profile"),
      genderRequired: tx("google.genderRequired", "Please select your gender."),
      locationsError: tx(
        "google.locationsError",
        "Could not load locations. Please try again.",
      ),
      retryLocations: tx("google.retryLocations", "Retry"),
      consentPrivacyPrefix: tx("google.consentPrivacyPrefix", "I accept the "),
      consentPrivacyLink: tx("google.consentPrivacyLink", "Privacy Policy"),
      consentTermsPrefix: tx("google.consentTermsPrefix", "I accept the "),
      consentTermsLink: tx("google.consentTermsLink", "Terms of Service"),
      consentData: t("signup.consentDataProcessing"),
      consentNotifications: t("signup.consentNotifications"),
      consentRequired: t("signup.consentRequired"),
    }),
    [t, tx],
  );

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

  const requiredConsentsOk =
    privacyAccepted && dataProcessingConsent && termsAccepted;
  const formReady =
    gender !== GENDER_NONE &&
    age.trim().length > 0 &&
    Boolean(provinceId) &&
    Boolean(cityId) &&
    requiredConsentsOk &&
    !provincesQ.isPending &&
    !provincesQ.isError;

  function clearConsentError() {
    if (fieldErrors.consent) {
      setFieldErrors((e) => ({ ...e, consent: undefined }));
    }
  }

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
      appAlert(t("common.errorTitle"), copy.genderRequired);
      return false;
    }
    if (!requiredConsentsOk) {
      next.consent = copy.consentRequired;
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit() {
    if (completeMutation.isPending) return;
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
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: Math.max(insets.bottom, 20) + 32,
        paddingHorizontal: H_PAD,
      }}
      extraBottomPadding={100}
      stackHeaderOffset={false}
    >
      <View className="mb-1 flex-row items-center">
        <Pressable
          onPress={() => navigation.goBack()}
          className="h-11 w-11 items-center justify-center rounded-full bg-white"
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t("common.back")}
          style={{
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
            elevation: 2,
          }}
        >
          <MaterialIcons name="arrow-back" size={22} color={PRIMARY} />
        </Pressable>
      </View>

      <View className="mb-7 mt-3 items-center px-3">
        <Text
          className="text-center font-heading text-[28px] leading-9"
          style={{ color: PRIMARY }}
        >
          {copy.title}
        </Text>
        <Text
          className="mt-3 max-w-[300px] text-center text-[15px] leading-6"
          style={{ color: BODY_COLOR }}
        >
          {copy.instruction}
        </Text>
      </View>

      <View style={{ gap: FIELD_GAP }}>
        <View>
          <FieldLabel>{copy.genderLabel}</FieldLabel>
          <AuthSelectField
            options={[...genders]}
            value={gender === GENDER_NONE ? "" : gender}
            onChange={(v) => {
              const next = normalizeSelectValue(v);
              setGender(next || GENDER_NONE);
            }}
            placeholder={copy.selectGender}
            modalTitle={copy.genderLabel}
            accessibilityLabel={copy.genderLabel}
          />
        </View>

        <View>
          <FieldLabel>{copy.ageLabel}</FieldLabel>
          <AuthFieldShell hasError={Boolean(fieldErrors.age)}>
            <TextInput
              value={age}
              onChangeText={(text) => {
                setAge(text.replace(/\D/g, "").slice(0, 3));
                if (fieldErrors.age) {
                  setFieldErrors((e) => ({ ...e, age: undefined }));
                }
              }}
              keyboardType="number-pad"
              className="min-h-[52px] px-4 py-3.5 text-base text-neutral-900"
              placeholder={copy.agePlaceholder}
              placeholderTextColor="#9ca3af"
              accessibilityLabel={copy.ageLabel}
              returnKeyType="done"
            />
          </AuthFieldShell>
          {fieldErrors.age ? (
            <Text className="mt-1.5 text-sm text-red-600">{fieldErrors.age}</Text>
          ) : null}
        </View>

        <View>
          <FieldLabel>{copy.provinceLabel}</FieldLabel>
          {provincesQ.isPending ? (
            <SkeletonField height={52} />
          ) : provincesQ.isError ? (
            <View className="rounded-[14px] border border-red-200 bg-white px-4 py-4">
              <Text className="text-sm leading-5" style={{ color: BODY_COLOR }}>
                {copy.locationsError}
              </Text>
              <Pressable
                onPress={() => void provincesQ.refetch()}
                className="mt-3 self-start"
                accessibilityRole="button"
              >
                <Text
                  className="font-medium text-[15px]"
                  style={{ color: PRIMARY }}
                >
                  {copy.retryLocations}
                </Text>
              </Pressable>
            </View>
          ) : (
            <AuthSelectField
              options={provinceOptions}
              value={provinceId}
              onChange={(v) => {
                setProvinceId(normalizeSelectValue(v));
                setCityId("");
              }}
              placeholder={copy.provincePlaceholder}
              modalTitle={copy.provinceLabel}
              accessibilityLabel={copy.provinceLabel}
              disabled={provinceOptions.length === 0}
            />
          )}
        </View>

        <ItalyCityPickerField
          label={copy.cityLabel}
          cityOptions={cityOptions}
          cityId={cityId}
          onChangeCityId={(id) => setCityId(normalizeSelectValue(id))}
          variant="auth"
          loading={Boolean(
            provinceId && citiesQ.isFetching && !citiesQ.data?.length,
          )}
          placeholder={copy.cityPlaceholder}
        />

        <View className="mt-1" style={{ gap: 16 }}>
          <ConsentRow
            checked={privacyAccepted}
            onToggle={() => {
              setPrivacyAccepted((v) => !v);
              clearConsentError();
            }}
          >
            {copy.consentPrivacyPrefix}
            <LegalLink label={copy.consentPrivacyLink} url={PRIVACY_URL} />
          </ConsentRow>

          <ConsentRow
            checked={dataProcessingConsent}
            onToggle={() => {
              setDataProcessingConsent((v) => !v);
              clearConsentError();
            }}
          >
            {copy.consentData}
          </ConsentRow>

          <ConsentRow
            checked={termsAccepted}
            onToggle={() => {
              setTermsAccepted((v) => !v);
              clearConsentError();
            }}
          >
            {copy.consentTermsPrefix}
            <LegalLink label={copy.consentTermsLink} url={TERMS_URL} />
          </ConsentRow>

          <ConsentRow
            checked={notificationsConsent}
            onToggle={() => setNotificationsConsent((v) => !v)}
          >
            {copy.consentNotifications}
          </ConsentRow>

          {fieldErrors.consent ? (
            <Text className="text-sm text-red-600">{fieldErrors.consent}</Text>
          ) : null}
        </View>

        <View className="mt-5 mb-1">
          <PrimaryCta
            label={copy.submit}
            onPress={onSubmit}
            loading={completeMutation.isPending}
            disabled={
              completeMutation.isPending ||
              !formReady ||
              provincesQ.isPending
            }
            className="h-[54px] w-full"
          />
        </View>
      </View>
    </KeyboardAwareForm>
  );
}
