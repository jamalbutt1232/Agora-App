import { MaterialIcons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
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

import { ItalyCityPickerField } from "../../components/geo/ItalyCityPickerField";
import { colors } from "../../constants/colors";
import {
  useCitiesForProvinceQuery,
  useCityDetailQuery,
  useProvincesQuery,
} from "../../hooks/useGeoFromApi";
import { useCitizenUpdateProfile } from "../../hooks/useProfile";
import { useAuthStore } from "../../store/authStore";
import { validateClaimedAge } from "../../utils/dobSignup";

const LOGO = require("../../assets/logos/logo.png");

type FieldErrors = Partial<
  Record<"name" | "age" | "city", string | undefined>
>;

export function EditProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const logoWidth = Math.min(screenWidth / 1.5, 400);

  const session = useAuthStore((s) => s.session);
  const updateProfile = useCitizenUpdateProfile();

  const provincesQ = useProvincesQuery();
  const cityDetailQ = useCityDetailQuery(
    session?.cId ?? "",
    Boolean(session?.cId?.trim()),
  );
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState(session?.cId ?? "");
  const [name, setName] = useState(session?.uName ?? "");
  const [gender, setGender] = useState(session?.gender === "f" ? "f" : "m");
  const [age, setAge] = useState(session?.age ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const citiesQ = useCitiesForProvinceQuery(provinceId);
  const cityOptions = citiesQ.data ?? [];

  useEffect(() => {
    const plist = provincesQ.data;
    if (!plist?.length) return;
    if (provinceId !== "") return;
    if (session?.cId?.trim() && cityDetailQ.isPending) return;
    const fromCity = cityDetailQ.data?.provinceID;
    const pid =
      fromCity && plist.some((p) => p.provinceID === fromCity)
        ? fromCity
        : plist[0]!.provinceID;
    setProvinceId(pid);
  }, [
    provincesQ.data,
    session?.cId,
    cityDetailQ.isPending,
    cityDetailQ.data,
    provinceId,
  ]);

  useEffect(() => {
    if (cityOptions.length === 0) {
      if (cityId !== "") setCityId("");
      return;
    }
    if (!cityOptions.some((c) => c.cityID === cityId)) {
      setCityId(cityOptions[0]!.cityID);
    }
  }, [cityOptions, cityId]);

  function onProvinceChange(nextProvinceId: string) {
    setProvinceId(nextProvinceId);
  }

  function runValidation(): boolean {
    const next: FieldErrors = {};
    if (!name.trim()) {
      next.name = t("signup.fieldNameRequired");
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
    if (!cityId) {
      next.city = t("signup.cityInvalidBody");
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit() {
    if (!runValidation()) return;
    try {
      await updateProfile.mutateAsync({
        uName: name.trim(),
        age: age.trim(),
        cID: cityId,
        gender,
      });
      Alert.alert(t("editProfile.successTitle"), t("editProfile.successBody"), [
        { text: t("common.ok"), onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert(
        t("common.errorTitle"),
        e instanceof Error ? e.message : t("common.tryLater"),
      );
    }
  }

  if (!session) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6">
        <Text className="text-center text-neutral-600">
          {t("editProfile.notLoggedIn")}
        </Text>
      </View>
    );
  }

  const geoReady =
    provincesQ.data != null &&
    (!session.cId?.trim() || !cityDetailQ.isPending);

  if (!geoReady && !provincesQ.isError) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (provincesQ.isError) {
    return (
      <View className="flex-1 justify-center bg-white px-6">
        <Text className="text-center text-base text-red-700">
          {provincesQ.error instanceof Error
            ? provincesQ.error.message
            : t("common.tryLater")}
        </Text>
        <Pressable
          onPress={() => void provincesQ.refetch()}
          className="mt-6 self-center"
        >
          <Text className="font-semibold text-primary">{t("common.retry")}</Text>
        </Pressable>
      </View>
    );
  }

  function borderedClass(field?: string) {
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
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 32,
        }}
        className="bg-white"
      >
        <View className="self-center overflow-hidden px-2" style={{ width: logoWidth }}>
          <Image
            source={LOGO}
            className="h-[100px] w-full"
            resizeMode="cover"
            accessibilityLabel="AGORApp"
          />
        </View>

        <Text className="px-4 pt-2 text-center text-lg text-neutral-600">
          {t("editProfile.instruction")}
        </Text>

        <View className="px-[17px] py-2">
          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">
              {t("signup.fullName")}
            </Text>
            <View className={`border bg-white ${borderedClass(fieldErrors.name)}`}>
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
            <Text className="mb-1 text-base text-neutral-500">{t("signup.gender")}</Text>
            <View className="border border-black bg-white">
              <Picker
                selectedValue={gender}
                onValueChange={(v) => setGender(String(v))}
                style={Platform.OS === "ios" ? { height: 160 } : { height: 52 }}
              >
                <Picker.Item label={t("signup.genderMale")} value="m" />
                <Picker.Item label={t("signup.genderFemale")} value="f" />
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
              />
            </View>
            {fieldErrors.age ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.age}</Text>
            ) : null}
          </View>

          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("signup.province")}</Text>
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
          </View>

          <ItalyCityPickerField
            label={t("signup.city")}
            cityOptions={cityOptions}
            cityId={cityId}
            onChangeCityId={(id) => {
              setCityId(id);
              if (fieldErrors.city) {
                setFieldErrors((e) => ({ ...e, city: undefined }));
              }
            }}
          />
          {provinceId && citiesQ.isFetching && !citiesQ.data?.length ? (
            <View className="items-center py-2">
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null}
          {fieldErrors.city ? (
            <Text className="px-2 text-sm text-red-600">{fieldErrors.city}</Text>
          ) : null}

          {updateProfile.isPending ? (
            <View className="items-center py-6">
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <View className="items-center p-2">
              <Pressable
                onPress={() => void onSubmit()}
                className="rounded-full bg-primary px-10 py-4 shadow-lg shadow-black/25 active:opacity-90"
                style={{ elevation: 6 }}
              >
                <Text className="text-center text-lg font-bold text-white">
                  {t("editProfile.save")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
