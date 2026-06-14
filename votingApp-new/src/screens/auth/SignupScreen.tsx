import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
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
  mapGoogleSignInError } from "../../components/auth/GoogleSignInButton";
import { useCitizenSignup, useGoogleSignIn } from "../../hooks/useAuth";
import { authRoutes } from "../../constants/routes";
import type { CitizenSignupInput } from "../../services/authService";
import type { AuthStackParamList } from "../../navigation/types";
import {
  formatCitizenSignupAlertMessage,
  resolveNetworkAlertMessage,
} from "../../utils/errorHandler";
import { dobIsoFromClaimedAge, validateClaimedAge } from "../../utils/dobSignup";
import {
  normalizeSelectValue,
} from "../../utils/selectFieldUtils";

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

const GENDER_NONE = "__none__";

/** Flutter `signup_screen.dart` email validator. */
const EMAIL_REGEX =
  /^[a-zA-Z0-9.a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9]+\.[a-zA-Z]+$/;

/** Flutter password strength pattern. */
const PASSWORD_STRONG_REGEX = /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9]).{8,}$/;

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

type FieldErrors = Partial<
  Record<
    "name" | "email" | "age" | "password" | "province" | "city" | "consent",
    string | undefined
  >
>;

export function SignupScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.38, 152);
  const headerHeight = 180 + insets.top;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<string>(GENDER_NONE);
  const [age, setAge] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState("");
  const [password, setPassword] = useState("");
  /** When true, password is obscured (Flutter `obscureText: _passwordVisible`). */
  const [passwordObscured, setPasswordObscured] = useState(true);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [dataProcessingConsent, setDataProcessingConsent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [notificationsConsent, setNotificationsConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const signupMutation = useCitizenSignup();
  const googleMutation = useGoogleSignIn();

  const provincesQ = useProvincesQuery();
  const citiesQ = useCitiesForProvinceQuery(provinceId);

  const cityOptions = citiesQ.data ?? [];

  const genders = useMemo(
    () =>
      [
        { label: t("signup.genderMale"), value: "m" },
        { label: t("signup.genderFemale"), value: "f" },
        { label: t("signup.genderSkip"), value: GENDER_NONE },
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

  function onProvinceChange(nextProvinceId: string) {
    setProvinceId(normalizeSelectValue(nextProvinceId));
    setCityId("");
    if (fieldErrors.province) {
      setFieldErrors((e) => ({ ...e, province: undefined }));
    }
    if (fieldErrors.city) {
      setFieldErrors((e) => ({ ...e, city: undefined }));
    }
  }

  function runValidation(): boolean {
    const next: FieldErrors = {};
    if (!name.trim()) {
      next.name = t("signup.fieldNameRequired");
    }
    const em = email.trim();
    if (!em) {
      next.email = t("signup.fieldEmailRequired");
    } else if (!EMAIL_REGEX.test(em)) {
      next.email = t("signup.fieldEmailInvalid");
    }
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
    const pw = password;
    if (!pw) {
      next.password = t("signup.fieldPasswordRequired");
    } else if (pw.length < 8) {
      next.password = t("signup.fieldPasswordShort");
    } else if (!PASSWORD_STRONG_REGEX.test(pw)) {
      next.password = t("signup.fieldPasswordWeak");
    }
    if (!provinceId.trim()) {
      next.province = t("signup.fieldProvinceRequired");
    }
    if (!cityId.trim()) {
      next.city = t("signup.fieldCityRequired");
    }
    if (!privacyAccepted || !dataProcessingConsent || !termsAccepted) {
      next.consent = t("signup.consentRequired");
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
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
      const payload: CitizenSignupInput = {
        uName: name.trim(),
        dob: dobIso,
        age: String(ageNum),
        cID: cityId,
        provinceID: provinceId,
        email: email.trim(),
        password,
        privacyAccepted,
        dataProcessingConsent,
        termsAccepted,
        notificationsConsent,
      };
      if (gender !== GENDER_NONE) {
        payload.gender = gender;
      }
      await signupMutation.mutateAsync(payload);
      appAlert(t("signup.successTitle"), t("signup.successBody"), [
        {
          text: t("common.ok"),
          onPress: () =>
            navigation.replace("VerifyCode", { email: email.trim() }),
        },
      ]);
    } catch (unknownErr) {
      const networkMsg = resolveNetworkAlertMessage(unknownErr);
      if (networkMsg) {
        appAlert(t("common.connectionFailed"), networkMsg);
        return;
      }
      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);
      appAlert(t("common.errorTitle"), formatCitizenSignupAlertMessage(raw));
    }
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
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">{t("signup.fullName")}</Text>
            <AuthFieldShell hasError={Boolean(fieldErrors.name)}>
              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (fieldErrors.name) {
                    setFieldErrors((e) => ({ ...e, name: undefined }));
                  }
                }}
                className="px-4 py-3.5 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </AuthFieldShell>
            {fieldErrors.name ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.name}</Text>
            ) : null}
          </View>

          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">{t("common.email")}</Text>
            <AuthFieldShell hasError={Boolean(fieldErrors.email)}>
              <TextInput
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (fieldErrors.email) {
                    setFieldErrors((e) => ({ ...e, email: undefined }));
                  }
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                className="px-4 py-3.5 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </AuthFieldShell>
            {fieldErrors.email ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.email}</Text>
            ) : null}
          </View>

          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">{t("signup.gender")}</Text>
            <AuthSelectField
              options={genders}
              value={gender}
              onChange={(v) => setGender(normalizeSelectValue(v))}
              modalTitle={t("signup.gender")}
              accessibilityLabel={t("signup.gender")}
            />
          </View>

          <View className="py-1.5">
            <Text
              className={`mb-1.5 text-[14px] font-medium ${fieldErrors.age ? "text-red-600" : "text-neutral-500"}`}
            >
              {t("signup.age")}
            </Text>
            <AuthFieldShell hasError={Boolean(fieldErrors.age)}>
              <TextInput
                value={age}
                onChangeText={(text) => {
                  const digits = text.replace(/\D/g, "").slice(0, 3);
                  setAge(digits);
                  if (fieldErrors.age) {
                    setFieldErrors((e) => ({ ...e, age: undefined }));
                  }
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
            {fieldErrors.age ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.age}</Text>
            ) : null}
          </View>

          <View className="py-1.5">
            <Text
              className={`mb-1.5 text-[14px] font-medium ${fieldErrors.province ? "text-red-600" : "text-neutral-500"}`}
            >
              {t("signup.province")}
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
                  <Text className="font-semibold" style={{ color: PRIMARY }}>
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
                disabled={provinceOptions.length === 0}
              />
            )}
            {fieldErrors.province ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.province}</Text>
            ) : null}
          </View>

          <ItalyCityPickerField
            label={t("signup.city")}
            cityOptions={cityOptions}
            cityId={cityId}
            onChangeCityId={(id) => {
              setCityId(normalizeSelectValue(id));
              if (fieldErrors.city) {
                setFieldErrors((e) => ({ ...e, city: undefined }));
              }
            }}
            variant="auth"
            provinceSelected={Boolean(provinceId.trim())}
            loading={Boolean(provinceId && citiesQ.isFetching && !citiesQ.data?.length)}
          />
          {fieldErrors.city ? (
            <Text className="-mt-1 mb-1 text-sm text-red-600">{fieldErrors.city}</Text>
          ) : null}

          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">{t("common.password")}</Text>
            <AuthFieldShell hasError={Boolean(fieldErrors.password)} row>
              <TextInput
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (fieldErrors.password) {
                    setFieldErrors((e) => ({ ...e, password: undefined }));
                  }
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
            {fieldErrors.password ? (
              <Text className="mt-1 text-sm text-red-600">
                {fieldErrors.password}
              </Text>
            ) : null}
          </View>

          <View className="gap-3 py-2">
            {(
              [
                [privacyAccepted, setPrivacyAccepted, t("signup.consentPrivacy"), true],
                [dataProcessingConsent, setDataProcessingConsent, t("signup.consentDataProcessing"), true],
                [termsAccepted, setTermsAccepted, t("signup.consentTerms"), false],
                [notificationsConsent, setNotificationsConsent, t("signup.consentNotifications"), false],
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
            label={t("common.register")}
            onPress={onSubmit}
            loading={signupMutation.isPending}
            disabled={googleMutation.isPending || signupMutation.isPending}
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
