import { MaterialIcons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import axios from "axios";

import { colors } from "../../constants/colors";
import {
  useCitiesForProvinceQuery,
  useProvincesQuery,
} from "../../hooks/useGeoFromApi";
import { ItalyCityPickerField } from "../../components/geo/ItalyCityPickerField";
import { useCitizenSignup } from "../../hooks/useAuth";
import type { CitizenSignupInput } from "../../services/authService";
import type { AuthStackParamList } from "../../navigation/types";
import {
  formatCitizenSignupAlertMessage,
  buildAuthNetworkFailureMessage,
  getAuthNetworkFailureHint,
} from "../../utils/errorHandler";
import { dobIsoFromClaimedAge, validateClaimedAge } from "../../utils/dobSignup";

/** Sign-up: province/city lists from `POST /auth/provinces` and `/auth/cities`. */
const LOGO = require("../../assets/logos/logo.png");

const GENDER_NONE = "__none__";

/** Flutter `signup_screen.dart` email validator. */
const EMAIL_REGEX =
  /^[a-zA-Z0-9.a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9]+\.[a-zA-Z]+$/;

/** Flutter password strength pattern. */
const PASSWORD_STRONG_REGEX = /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9]).{8,}$/;

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

type FieldErrors = Partial<
  Record<"name" | "email" | "age" | "password", string | undefined>
>;

export function SignupScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const logoWidth = Math.min(screenWidth / 1.5, 400);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<string>(GENDER_NONE);
  const [age, setAge] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState("");
  const [password, setPassword] = useState("");
  /** When true, password is obscured (Flutter `obscureText: _passwordVisible`). */
  const [passwordObscured, setPasswordObscured] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const signupMutation = useCitizenSignup();

  const provincesQ = useProvincesQuery();
  const citiesQ = useCitiesForProvinceQuery(provinceId);

  useEffect(() => {
    const list = provincesQ.data;
    if (!list?.length || provinceId) return;
    setProvinceId(list[0]!.provinceID);
  }, [provincesQ.data, provinceId]);

  const cityOptions = citiesQ.data ?? [];

  useEffect(() => {
    if (cityOptions.length === 0) {
      if (cityId !== "") setCityId("");
      return;
    }
    if (!cityOptions.some((c) => c.cityID === cityId)) {
      setCityId(cityOptions[0]!.cityID);
    }
  }, [cityOptions, cityId]);

  const genders = useMemo(
    () =>
      [
        { label: t("signup.genderMale"), value: "m" },
        { label: t("signup.genderFemale"), value: "f" },
        { label: t("signup.genderSkip"), value: GENDER_NONE },
      ] as const,
    [t],
  );

  function onProvinceChange(nextProvinceId: string) {
    setProvinceId(nextProvinceId);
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
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit() {
    if (!runValidation()) return;
    if (!cityId) {
      Alert.alert(t("signup.cityInvalidTitle"), t("signup.cityInvalidBody"));
      return;
    }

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
      };
      if (gender !== GENDER_NONE) {
        payload.gender = gender;
      }
      await signupMutation.mutateAsync(payload);
      Alert.alert(t("signup.successTitle"), t("signup.successBody"), [
        {
          text: t("common.ok"),
          onPress: () =>
            navigation.replace("VerifyCode", { email: email.trim() }),
        },
      ]);
    } catch (unknownErr) {
      if (axios.isAxiosError(unknownErr) && !unknownErr.response) {
        const codeErr =
          unknownErr.code ??
          (unknownErr.cause instanceof Error
            ? unknownErr.cause.message
            : undefined);
        const detail = [unknownErr.message, codeErr]
          .filter(Boolean)
          .join(" — ");
        Alert.alert(
          t("common.connectionFailed"),
          buildAuthNetworkFailureMessage(detail, getAuthNetworkFailureHint()),
        );
        return;
      }
      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);
      Alert.alert(t("common.errorTitle"), formatCitizenSignupAlertMessage(raw));
    }
  }

  function borderedInputClass(field?: string) {
    return field ? "border-red-600" : "border-black";
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-white"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: insets.bottom + 32,
        }}
        className="bg-white"
      >
        <View className="relative px-2 pb-2 pt-[50px]">
          <View
            className="self-center overflow-hidden"
            style={{ width: logoWidth }}
          >
            <Image
              source={LOGO}
              className="h-[140px] w-full"
              resizeMode="cover"
              accessibilityLabel="AGORApp"
            />
          </View>
          <Pressable
            onPress={() => navigation.goBack()}
            className="absolute left-[15px] top-[40px] z-10 p-1 active:opacity-70"
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Indietro"
          >
            <MaterialIcons
              name="arrow-back-ios"
              size={30}
              color="#404040"
            />
          </Pressable>
        </View>

        <Text className="p-1 text-center text-[25px] font-bold text-[#616161]">
          {t("signup.title")}
        </Text>
        <Text className="p-1 text-center text-lg font-normal leading-6 text-[#616161]">
          {t("signup.instruction")}
        </Text>

        <View className="px-[17px] py-2">
          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("signup.fullName")}</Text>
            <View className={`border bg-white ${borderedInputClass(fieldErrors.name)}`}>
              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (fieldErrors.name) {
                    setFieldErrors((e) => ({ ...e, name: undefined }));
                  }
                }}
                className="px-3 py-3 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </View>
            {fieldErrors.name ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.name}</Text>
            ) : null}
          </View>

          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("common.email")}</Text>
            <View className={`border bg-white ${borderedInputClass(fieldErrors.email)}`}>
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
                className="px-3 py-3 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </View>
            {fieldErrors.email ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.email}</Text>
            ) : null}
          </View>

          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("signup.gender")}</Text>
            <View className="border border-black bg-white">
              <Picker
                selectedValue={gender}
                onValueChange={(v) => setGender(String(v))}
                style={Platform.OS === "ios" ? { height: 160 } : { height: 52 }}
              >
                {genders.map((g) => (
                  <Picker.Item key={g.value} label={g.label} value={g.value} />
                ))}
              </Picker>
            </View>
          </View>

          <View className="p-2">
            <Text
              className={`mb-1 text-base ${fieldErrors.age ? "font-medium text-red-600" : "text-neutral-500"}`}
            >
              {t("signup.age")}
            </Text>
            <View
              className={`border bg-white ${fieldErrors.age ? "border-red-600" : "border-black"}`}
            >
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
                className="px-3 py-3 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
                placeholder={t("signup.agePlaceholder")}
                accessibilityLabel={t("signup.age")}
              />
            </View>
            {fieldErrors.age ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.age}</Text>
            ) : null}
          </View>

          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("signup.province")}</Text>
            {provincesQ.isPending ? (
              <View className="items-center border border-black bg-white py-8">
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : provincesQ.isError ? (
              <View className="border border-black bg-white px-3 py-4">
                <Text className="text-base text-red-700">
                  {provincesQ.error instanceof Error
                    ? provincesQ.error.message
                    : t("common.tryLater")}
                </Text>
                <Pressable
                  onPress={() => void provincesQ.refetch()}
                  className="mt-3 self-start"
                >
                  <Text className="font-semibold text-primary">{t("common.retry")}</Text>
                </Pressable>
              </View>
            ) : (
              <View className="border border-black bg-white">
                <Picker
                  selectedValue={provinceId}
                  onValueChange={(v) => onProvinceChange(String(v))}
                  style={Platform.OS === "ios" ? { height: 180 } : { height: 52 }}
                >
                  {(provincesQ.data ?? []).map((p) => (
                    <Picker.Item
                      key={p.provinceID}
                      label={p.name}
                      value={p.provinceID}
                    />
                  ))}
                </Picker>
              </View>
            )}
          </View>

          <ItalyCityPickerField
            label={t("signup.city")}
            cityOptions={cityOptions}
            cityId={cityId}
            onChangeCityId={setCityId}
          />
          {provinceId && citiesQ.isFetching && !citiesQ.data?.length ? (
            <View className="items-center py-2">
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null}

          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("common.password")}</Text>
            <View
              className={`flex-row items-center border bg-white ${borderedInputClass(fieldErrors.password)}`}
            >
              <TextInput
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (fieldErrors.password) {
                    setFieldErrors((e) => ({ ...e, password: undefined }));
                  }
                }}
                secureTextEntry={passwordObscured}
                className="min-h-[48px] flex-1 px-3 py-3 pr-1 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
              <Pressable
                onPress={() => setPasswordObscured((v) => !v)}
                className="px-2 py-2"
                hitSlop={8}
              >
                <MaterialIcons
                  name={passwordObscured ? "visibility" : "visibility-off"}
                  size={24}
                  color={colors.primary}
                />
              </Pressable>
            </View>
            {fieldErrors.password ? (
              <Text className="mt-1 text-sm text-red-600">
                {fieldErrors.password}
              </Text>
            ) : null}
          </View>

          {signupMutation.isPending ? (
            <View className="items-center py-6">
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <View className="items-center p-2">
              <Pressable
                onPress={onSubmit}
                className="rounded-full bg-primary px-10 py-4 shadow-lg shadow-black/25 active:opacity-90"
                style={{ elevation: 6 }}
              >
                <Text className="text-center text-lg font-bold text-white">
                  {t("common.register")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
