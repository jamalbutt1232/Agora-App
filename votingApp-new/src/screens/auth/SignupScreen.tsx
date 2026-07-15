import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  Platform,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { AuthSelectField } from "../../components/auth/AuthSelectField";
import { KeyboardAwareForm } from "../../components/common/KeyboardAwareForm";
import { SkeletonField } from "../../components/skeleton";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { colors } from "../../constants/colors";
import {
  useCitiesForProvinceQuery,
  useProvincesQuery,
} from "../../hooks/useGeoFromApi";
import { ItalyCityPickerField } from "../../components/geo/ItalyCityPickerField";
import {
  GoogleSignInButton,
  mapGoogleSignInError,
} from "../../components/auth/GoogleSignInButton";
import { useCitizenSignup, useGoogleSignIn } from "../../hooks/useAuth";
import { authRoutes } from "../../constants/routes";
import {
  CitizenSignupEmailSendError,
  type CitizenSignupInput,
} from "../../services/authService";
import type { AuthStackParamList } from "../../navigation/types";
import {
  formatCitizenSignupAlertMessage,
  resolveNetworkAlertMessage,
} from "../../utils/errorHandler";
import { dobIsoFromClaimedAge } from "../../utils/dobSignup";
import { normalizeSelectValue } from "../../utils/selectFieldUtils";
import {
  CITIZEN_GENDER_SKIP,
  CITIZEN_GENDER_UNSET,
  getCitizenSignupErrorCodes,
  isCitizenSignupFormComplete,
  normalizeCitizenEmail,
  type CitizenSignupErrorCode,
  type CitizenSignupFieldErrors,
  type CitizenSignupFieldKey,
  type CitizenSignupFormValues,
} from "../../utils/citizenSignupValidation";

/** Sign-up: province/city lists from `POST /auth/provinces` and `/auth/cities`. */
const LOGO_ICON = require("../../assets/logos/logo-icon.png");
const PRIMARY = colors.primary;
const CANVAS = "#F5F2FA";

const BRAND_ORBS: {
  color: string;
  size: number;
  style: { top?: string; left?: string; right?: string };
}[] = [
  { color: "#FF9F43", size: 72, style: { top: "4%", left: "-14%" } },
  { color: "#2ECC71", size: 64, style: { top: "2%", right: "-16%" } },
  { color: PRIMARY, size: 56, style: { top: "18%", right: "-12%" } },
];

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

function signupErrorMessage(
  t: (key: string) => string,
  code: CitizenSignupErrorCode,
): string {
  return t(`signup.${code}`);
}

export function SignupScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.38, 152);
  const headerHeight = 180 + insets.top;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<string>(CITIZEN_GENDER_UNSET);
  const [age, setAge] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState("");
  const [password, setPassword] = useState("");
  const [passwordObscured, setPasswordObscured] = useState(true);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [dataProcessingConsent, setDataProcessingConsent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [notificationsConsent, setNotificationsConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<CitizenSignupFieldErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<CitizenSignupFieldKey, boolean>>
  >({});

  const signupMutation = useCitizenSignup();
  const googleMutation = useGoogleSignIn();

  const provincesQ = useProvincesQuery();
  const citiesQ = useCitiesForProvinceQuery(provinceId);

  const formValues: CitizenSignupFormValues = useMemo(
    () => ({
      name,
      email,
      age,
      password,
      provinceId,
      cityId,
      gender,
      privacyAccepted,
      dataProcessingConsent,
      termsAccepted,
    }),
    [
      name,
      email,
      age,
      password,
      provinceId,
      cityId,
      gender,
      privacyAccepted,
      dataProcessingConsent,
      termsAccepted,
    ],
  );

  const formComplete = isCitizenSignupFormComplete(formValues);
  const registerDisabled =
    !formComplete || signupMutation.isPending || googleMutation.isPending;

  const genders = useMemo(
    () =>
      [
        { label: t("signup.genderMale"), value: "m" },
        { label: t("signup.genderFemale"), value: "f" },
        { label: t("signup.genderSkip"), value: CITIZEN_GENDER_SKIP },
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

  function markTouched(key: CitizenSignupFieldKey) {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }

  function clearError(key: CitizenSignupFieldKey) {
    if (fieldErrors[key]) {
      setFieldErrors((e) => ({ ...e, [key]: undefined }));
    }
  }

  function validateField(
    key: CitizenSignupFieldKey,
    values: CitizenSignupFormValues = formValues,
  ) {
    const codes = getCitizenSignupErrorCodes(values);
    const code = codes[key];
    setFieldErrors((prev) => ({
      ...prev,
      [key]: code ? signupErrorMessage(t, code) : undefined,
    }));
  }

  function runValidation(): boolean {
    const codes = getCitizenSignupErrorCodes(formValues);
    const next: CitizenSignupFieldErrors = {};
    (Object.keys(codes) as CitizenSignupFieldKey[]).forEach((key) => {
      const code = codes[key];
      if (code) next[key] = signupErrorMessage(t, code);
    });
    setFieldErrors(next);
    setTouched({
      name: true,
      email: true,
      age: true,
      password: true,
      province: true,
      city: true,
      gender: true,
      consent: true,
    });
    return Object.keys(next).length === 0;
  }

  function onProvinceChange(nextProvinceId: string) {
    setProvinceId(normalizeSelectValue(nextProvinceId));
    setCityId("");
    markTouched("province");
    clearError("province");
    clearError("city");
  }

  async function onGoogleSignIn() {
    try {
      const result = await googleMutation.mutateAsync({ remember: true });
      if (result.needsProfile) {
        navigation.navigate(authRoutes.completeGoogleProfile);
      }
    } catch (unknownErr) {
      const networkMsg = resolveNetworkAlertMessage(unknownErr);
      if (networkMsg) {
        appAlert(t("common.connectionFailed"), networkMsg);
        return;
      }
      appAlert(t("common.errorTitle"), mapGoogleSignInError(unknownErr));
    }
  }

  async function onSubmit() {
    if (!runValidation()) return;

    try {
      const ageNum = parseInt(age.trim(), 10);
      const dobIso = dobIsoFromClaimedAge(ageNum);
      const normalizedEmail = normalizeCitizenEmail(email);
      const payload: CitizenSignupInput = {
        uName: name.trim(),
        dob: dobIso,
        age: String(ageNum),
        cID: cityId,
        provinceID: provinceId,
        email: normalizedEmail,
        password,
        privacyAccepted,
        dataProcessingConsent,
        termsAccepted,
        notificationsConsent,
      };
      if (gender !== CITIZEN_GENDER_SKIP && gender !== CITIZEN_GENDER_UNSET) {
        payload.gender = gender;
      }
      await signupMutation.mutateAsync(payload);
      navigation.replace("VerifyCode", { email: normalizedEmail });
    } catch (unknownErr) {
      const networkMsg = resolveNetworkAlertMessage(unknownErr);
      if (networkMsg) {
        appAlert(t("common.connectionFailed"), networkMsg);
        return;
      }
      if (
        unknownErr instanceof CitizenSignupEmailSendError &&
        unknownErr.canResend
      ) {
        appAlert(
          t("signup.emailSendFailedTitle"),
          t("signup.emailSendFailedBody"),
          [
            {
              text: t("signup.continueToVerify"),
              onPress: () =>
                navigation.replace("VerifyCode", {
                  email: normalizeCitizenEmail(email),
                }),
            },
            { text: t("common.ok") },
          ],
        );
        return;
      }
      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);
      appAlert(t("common.errorTitle"), formatCitizenSignupAlertMessage(raw));
    }
  }

  function requiredLabel(label: string) {
    return `${label} *`;
  }

  return (
    <KeyboardAwareForm
      style={{ backgroundColor: CANVAS }}
      scrollStyle={{ backgroundColor: CANVAS }}
      contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}
      extraBottomPadding={88}
      stackHeaderOffset
    >
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
        style={{
          top: 0,
          height: headerHeight,
          backgroundColor: `${PRIMARY}16`,
        }}
      >
        {BRAND_ORBS.map((orb, idx) => (
          <View
            key={idx}
            style={{
              position: "absolute",
              width: orb.size,
              height: orb.size,
              borderRadius: orb.size / 2,
              backgroundColor: orb.color,
              opacity: 0.15,
              ...orb.style,
            }}
          />
        ))}
      </View>

      <View style={{ paddingTop: insets.top + 8 }} className="px-5">
        <Pressable
          onPress={() => navigation.goBack()}
          className="mb-3 h-10 w-10 items-center justify-center rounded-full active:opacity-80"
          style={{
            backgroundColor: "rgba(255,255,255,0.9)",
            borderWidth: 1,
            borderColor: `${PRIMARY}18`,
          }}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t("common.backA11y")}
        >
          <MaterialIcons name="arrow-back" size={22} color={PRIMARY} />
        </Pressable>

        <View className="items-center pb-3">
          <View
            className="items-center justify-center"
            style={{ width: logoSize + 28, height: logoSize + 28 }}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                width: logoSize + 24,
                height: logoSize + 24,
                borderRadius: (logoSize + 24) / 2,
                borderWidth: 1,
                borderColor: `${PRIMARY}16`,
              }}
            />
            <Image
              source={LOGO_ICON}
              style={{
                width: logoSize,
                height: logoSize,
                backgroundColor: "transparent",
              }}
              resizeMode="contain"
              accessibilityLabel="AGORApp"
            />
          </View>
          <Text
            className="mt-2 text-center font-heading text-[24px]"
            style={{ color: PRIMARY }}
          >
            {t("signup.title")}
          </Text>
          <View
            className="mt-2 h-[3px] rounded-full"
            style={{ width: 40, backgroundColor: PRIMARY, opacity: 0.35 }}
          />
          <Text
            className="mt-3 px-2 text-center text-[15px] leading-[22px]"
            style={{ color: "#5A5A5A" }}
          >
            {t("signup.instruction")}
          </Text>
        </View>

        <View className="gap-0.5">
          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {requiredLabel(t("signup.fullName"))}
            </Text>
            <AuthFieldShell hasError={Boolean(fieldErrors.name)}>
              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  clearError("name");
                }}
                onBlur={() => {
                  markTouched("name");
                  validateField("name");
                }}
                className="px-4 py-3.5 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </AuthFieldShell>
            {touched.name && fieldErrors.name ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.name}</Text>
            ) : null}
          </View>

          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {requiredLabel(t("common.email"))}
            </Text>
            <AuthFieldShell hasError={Boolean(fieldErrors.email)}>
              <TextInput
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  clearError("email");
                }}
                onBlur={() => {
                  const normalized = normalizeCitizenEmail(email);
                  setEmail(normalized);
                  markTouched("email");
                  validateField("email", { ...formValues, email: normalized });
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                className="px-4 py-3.5 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </AuthFieldShell>
            {touched.email && fieldErrors.email ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.email}</Text>
            ) : null}
          </View>

          <View className="py-1.5">
            <Text
              className={`mb-1.5 text-[14px] font-medium ${
                fieldErrors.gender ? "text-red-600" : "text-neutral-500"
              }`}
            >
              {requiredLabel(t("signup.gender"))}
            </Text>
            <AuthSelectField
              options={genders}
              value={gender}
              onChange={(v) => {
                setGender(normalizeSelectValue(v));
                markTouched("gender");
                clearError("gender");
              }}
              placeholder={t("signup.selectGender")}
              modalTitle={t("signup.gender")}
              accessibilityLabel={t("signup.gender")}
            />
            {touched.gender && fieldErrors.gender ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.gender}</Text>
            ) : null}
          </View>

          <View className="py-1.5">
            <Text
              className={`mb-1.5 text-[14px] font-medium ${
                fieldErrors.age ? "text-red-600" : "text-neutral-500"
              }`}
            >
              {requiredLabel(t("signup.age"))}
            </Text>
            <AuthFieldShell hasError={Boolean(fieldErrors.age)}>
              <TextInput
                value={age}
                onChangeText={(text) => {
                  const digits = text.replace(/\D/g, "").slice(0, 3);
                  setAge(digits);
                  clearError("age");
                }}
                onBlur={() => {
                  markTouched("age");
                  validateField("age");
                }}
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={3}
                className="px-4 py-3.5 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
                placeholder={t("signup.agePlaceholder")}
                accessibilityLabel={t("signup.age")}
              />
            </AuthFieldShell>
            {touched.age && fieldErrors.age ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.age}</Text>
            ) : null}
          </View>

          <View className="py-1.5">
            <Text
              className={`mb-1.5 text-[14px] font-medium ${
                fieldErrors.province ? "text-red-600" : "text-neutral-500"
              }`}
            >
              {requiredLabel(t("signup.province"))}
            </Text>
            {provincesQ.isPending ? (
              <SkeletonField height={Platform.OS === "ios" ? 180 : 52} />
            ) : provincesQ.isError ? (
              <AuthFieldShell focusable={false} className="px-4 py-4">
                <Text className="text-base text-red-700">
                  {provincesQ.error instanceof Error
                    ? provincesQ.error.message
                    : t("common.tryLater")}
                </Text>
                <Pressable
                  onPress={() => void provincesQ.refetch()}
                  className="mt-3 self-start"
                >
                  <Text className="font-medium" style={{ color: PRIMARY }}>
                    {t("common.retry")}
                  </Text>
                </Pressable>
              </AuthFieldShell>
            ) : (
              <AuthSelectField
                options={provinceOptions}
                value={provinceId}
                onChange={onProvinceChange}
                placeholder={t("signup.selectProvince")}
                modalTitle={t("signup.province")}
                accessibilityLabel={t("signup.province")}
              />
            )}
            {touched.province && fieldErrors.province ? (
              <Text className="mt-1 text-sm text-red-600">
                {fieldErrors.province}
              </Text>
            ) : null}
          </View>

          <ItalyCityPickerField
            label={requiredLabel(t("signup.city"))}
            variant="auth"
            cityOptions={citiesQ.data ?? []}
            cityId={cityId}
            onChangeCityId={(id) => {
              setCityId(normalizeSelectValue(id));
              markTouched("city");
              clearError("city");
            }}
            loading={Boolean(provinceId) && citiesQ.isPending}
            provinceSelected={Boolean(provinceId)}
            placeholder={t("signup.selectCity")}
          />
          {touched.city && fieldErrors.city ? (
            <Text className="mt-1 text-sm text-red-600">{fieldErrors.city}</Text>
          ) : null}

          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {requiredLabel(t("common.password"))}
            </Text>
            <AuthFieldShell
              hasError={Boolean(fieldErrors.password)}
              className="flex-row items-center pr-1"
            >
              <TextInput
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  clearError("password");
                }}
                onBlur={() => {
                  markTouched("password");
                  validateField("password");
                }}
                secureTextEntry={passwordObscured}
                className="min-h-[50px] flex-1 px-4 py-3.5 pr-1 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
              <Pressable
                onPress={() => setPasswordObscured((v) => !v)}
                className="px-3 py-2"
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={
                  passwordObscured
                    ? t("common.showPassword")
                    : t("common.hidePassword")
                }
              >
                <MaterialIcons
                  name={passwordObscured ? "visibility" : "visibility-off"}
                  size={22}
                  color={PRIMARY}
                />
              </Pressable>
            </AuthFieldShell>
            {touched.password && fieldErrors.password ? (
              <Text className="mt-1 text-sm text-red-600">
                {fieldErrors.password}
              </Text>
            ) : null}
          </View>

          <View className="gap-3 py-2">
            {(
              [
                [
                  privacyAccepted,
                  setPrivacyAccepted,
                  t("signup.consentPrivacy"),
                  true,
                ],
                [
                  dataProcessingConsent,
                  setDataProcessingConsent,
                  t("signup.consentDataProcessing"),
                  true,
                ],
                [termsAccepted, setTermsAccepted, t("signup.consentTerms"), true],
                [
                  notificationsConsent,
                  setNotificationsConsent,
                  t("signup.consentNotifications"),
                  false,
                ],
              ] as const
            ).map(([checked, setter, label, required]) => (
              <Pressable
                key={label}
                onPress={() => {
                  setter(!checked);
                  markTouched("consent");
                  clearError("consent");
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
                <Text className="flex-1 text-sm leading-5 text-neutral-700">
                  {required ? requiredLabel(label) : label}
                </Text>
              </Pressable>
            ))}
            {touched.consent && fieldErrors.consent ? (
              <Text className="text-sm text-red-600">{fieldErrors.consent}</Text>
            ) : null}
          </View>

          <PrimaryCta
            label={t("common.register")}
            onPress={onSubmit}
            loading={signupMutation.isPending}
            disabled={registerDisabled}
            className="mt-3 h-[54px] w-full"
          />

          <GoogleSignInButton
            onPress={onGoogleSignIn}
            loading={googleMutation.isPending}
            disabled={signupMutation.isPending}
          />
          <View style={{ height: insets.bottom + 32 }} />
        </View>
      </View>
    </KeyboardAwareForm>
  );
}
