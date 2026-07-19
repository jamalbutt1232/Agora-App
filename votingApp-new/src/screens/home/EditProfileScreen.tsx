import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AvatarImage } from "../../components/common/AvatarImage";
import { KeyboardAwareForm } from "../../components/common/KeyboardAwareForm";
import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { AuthSelectField } from "../../components/auth/AuthSelectField";
import { ItalyCityPickerField } from "../../components/geo/ItalyCityPickerField";
import { SkeletonField } from "../../components/skeleton";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER} from "../../constants/appTheme";
import {
  useCitiesForProvinceQuery,
  useCityDetailQuery,
  useProvincesQuery} from "../../hooks/useGeoFromApi";
import { useCitizenUpdateProfile } from "../../hooks/useProfile";
import { useAuthStore } from "../../store/authStore";
import { validateClaimedAge } from "../../utils/dobSignup";
import { citizenProfilePictureUri } from "../../utils/imageUri";
import { uploadImageViaPresignedUrl } from "../../services/mediaUploadService";
import { pickProfileImageFromLibrary, type PickedProfileImage } from "../../utils/profileImagePicker";
import {
  normalizeSelectValue,
  sameSelectValue,
} from "../../utils/selectFieldUtils";

type FieldErrors = Partial<Record<"name" | "age" | "city", string | undefined>>;

export function EditProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.32, 128);

  const session = useAuthStore((s) => s.session);
  const updateProfile = useCitizenUpdateProfile();

  const provincesQ = useProvincesQuery();
  const cityDetailQ = useCityDetailQuery(
    session?.cId ?? "",
    Boolean(session?.cId?.trim()),
  );
  const sessionCityId = normalizeSelectValue(session?.cId ?? "");
  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState(sessionCityId);
  const [provinceUserChanged, setProvinceUserChanged] = useState(false);
  const cityInitializedRef = useRef(false);
  const [name, setName] = useState(session?.uName ?? "");
  const [gender, setGender] = useState(
    normalizeSelectValue(session?.gender === "f" ? "f" : "m"),
  );
  const [age, setAge] = useState(session?.age ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [photoPreviewUri, setPhotoPreviewUri] = useState<string | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<PickedProfileImage | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);

  const citiesQ = useCitiesForProvinceQuery(provinceId);
  const cityOptions = citiesQ.data ?? [];

  useEffect(() => {
    const plist = provincesQ.data;
    if (!plist?.length) return;
    if (provinceId !== "") return;
    if (sessionCityId && cityDetailQ.isPending) return;
    const fromCity = cityDetailQ.data?.provinceID;
    if (
      fromCity &&
      plist.some((p) => sameSelectValue(p.provinceID, fromCity))
    ) {
      setProvinceId(normalizeSelectValue(fromCity));
      return;
    }
    if (!sessionCityId) {
      setProvinceId(normalizeSelectValue(plist[0]!.provinceID));
    }
  }, [
    provincesQ.data,
    sessionCityId,
    cityDetailQ.isPending,
    cityDetailQ.data,
    provinceId,
  ]);

  useEffect(() => {
    if (cityInitializedRef.current || provinceUserChanged) return;
    if (!sessionCityId || cityOptions.length === 0) return;
    if (cityOptions.some((c) => sameSelectValue(c.cityID, sessionCityId))) {
      setCityId(sessionCityId);
      cityInitializedRef.current = true;
    }
  }, [cityOptions, sessionCityId, provinceUserChanged]);

  useEffect(() => {
    if (!provinceUserChanged) return;
    if (cityOptions.length === 0) {
      if (cityId !== "") setCityId("");
      return;
    }
    if (!cityOptions.some((c) => sameSelectValue(c.cityID, cityId))) {
      setCityId(normalizeSelectValue(cityOptions[0]!.cityID));
    }
  }, [cityOptions, cityId, provinceUserChanged]);

  const genderOptions = useMemo(
    () => [
      { label: t("signup.genderMale"), value: "m" },
      { label: t("signup.genderFemale"), value: "f" },
    ],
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
    setProvinceUserChanged(true);
    cityInitializedRef.current = true;
    setProvinceId(normalizeSelectValue(nextProvinceId));
    setCityId("");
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

  const savedPhotoUri = photoRemoved
    ? null
    : citizenProfilePictureUri(session?.picture);

  const displayPhotoUri = photoPreviewUri ?? savedPhotoUri ?? null;
  const hasDisplayablePhoto = Boolean(displayPhotoUri);

  async function onPickPhoto() {
    try {
      const picked = await pickProfileImageFromLibrary();
      if (!picked) return;
      setPhotoRemoved(false);
      setPhotoPreviewUri(picked.previewUri);
      setPendingPhoto(picked);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.toLowerCase().includes("permission")) {
        appAlert(t("common.errorTitle"), t("editProfile.photoPermissionDenied"));
        return;
      }
      appAlert(
        t("common.errorTitle"),
        msg || t("editProfile.photoPickError"),
      );
    }
  }

  function onRemovePhoto() {
    if (pendingPhoto) {
      setPendingPhoto(null);
      setPhotoPreviewUri(null);
      return;
    }
    if (savedPhotoUri) {
      setPhotoRemoved(true);
      setPhotoPreviewUri(null);
    }
  }

  async function onSubmit() {
    if (!runValidation()) return;
    try {
      let pictureUrl: string | null | undefined;
      const shouldRemovePhoto = photoRemoved && !pendingPhoto;

      if (pendingPhoto) {
        pictureUrl = await uploadImageViaPresignedUrl({
          localUri: pendingPhoto.previewUri,
          fileName: pendingPhoto.fileName,
          fileType: pendingPhoto.mimeType,
          folder: "profiles",
        });
      }
      await updateProfile.mutateAsync({
        uName: name.trim(),
        age: age.trim(),
        cID: cityId,
        gender,
        picture: pictureUrl,
        removePicture: shouldRemovePhoto,
      });
      setPendingPhoto(null);
      setPhotoRemoved(false);
      const saved =
        citizenProfilePictureUri(
          pictureUrl ?? useAuthStore.getState().session?.picture,
        ) ?? null;
      setPhotoPreviewUri(saved);
      appAlert(t("editProfile.successTitle"), t("editProfile.successBody"), [
        { text: t("common.ok"), onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      appAlert(
        t("common.errorTitle"),
        e instanceof Error ? e.message : t("common.tryLater"),
      );
    }
  }

  if (!session) {
    return (
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: APP_CANVAS }}
      >
        <View className="w-full max-w-sm p-6" style={APP_CARD_SHELL}>
          <Text className="text-center text-base" style={{ color: APP_INK_MUTED }}>
            {t("editProfile.notLoggedIn")}
          </Text>
        </View>
      </View>
    );
  }

  if (provincesQ.isError) {
    return (
      <View
        className="flex-1 justify-center px-6"
        style={{ backgroundColor: APP_CANVAS }}
      >
        <View className="p-4" style={APP_CARD_SHELL}>
          <Text className="text-center text-base text-red-700">
            {provincesQ.error instanceof Error
              ? provincesQ.error.message
              : t("common.tryLater")}
          </Text>
          <Pressable
            onPress={() => void provincesQ.refetch()}
            className="mt-4 h-[48px] items-center justify-center self-center rounded-[14px] px-8 active:opacity-95"
            style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
          >
            <Text className="font-button text-white">{t("common.retry")}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAwareForm
      style={{ backgroundColor: APP_CANVAS }}
      scrollStyle={{ backgroundColor: APP_CANVAS }}
      stackHeaderOffset
    >
        <View
          pointerEvents="none"
          className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
          style={{
            top: 0,
            height: 88,
            backgroundColor: `${APP_PRIMARY}10`,
          }}
        />

        <View className="items-center px-5 pb-2 pt-4">
          <Text
            className="mb-3 text-[14px] font-medium text-neutral-500"
          >
            {t("editProfile.photoLabel")}
          </Text>
          <Pressable
            onPress={() => void onPickPhoto()}
            accessibilityRole="button"
            accessibilityLabel={t("editProfile.changePhoto")}
            className="active:opacity-90"
            style={{ position: "relative" }}
          >
            <AvatarImage
              uri={displayPhotoUri}
              size={logoSize}
              gender={gender}
              initials={name.trim().slice(0, 2).toUpperCase() || "?"}
              style={{
                borderWidth: 2,
                borderColor: `${APP_PRIMARY}22`,
              }}
            />
            <View
              className="absolute bottom-0 right-0 h-9 w-9 items-center justify-center rounded-full"
              style={{ backgroundColor: APP_PRIMARY }}
            >
              <MaterialIcons name="photo-camera" size={18} color="#fff" />
            </View>
          </Pressable>
          <View className="mt-3 flex-row flex-wrap items-center justify-center gap-3">
            <Pressable
              onPress={() => void onPickPhoto()}
              className="rounded-full px-4 py-2 active:opacity-80"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <Text className="font-button text-sm" style={{ color: APP_PRIMARY }}>
                {t("editProfile.changePhoto")}
              </Text>
            </Pressable>
            {hasDisplayablePhoto ? (
              <Pressable
                onPress={onRemovePhoto}
                className="rounded-full px-4 py-2 active:opacity-80"
              >
                <Text className="text-sm text-red-600">
                  {t("editProfile.removePhoto")}
                </Text>
              </Pressable>
            ) : null}
          </View>

          <Text
            className="mt-4 px-2 text-center text-[15px] leading-[22px]"
            style={{ color: APP_INK_MUTED }}
          >
            {t("editProfile.instruction")}
          </Text>
        </View>

        <View className="px-5">
          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {t("signup.fullName")}
            </Text>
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
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {t("signup.gender")}
            </Text>
            <AuthSelectField
              options={genderOptions}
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
                onChange={onProvinceChange}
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
            onChangeCityId={(id) => {
              setCityId(normalizeSelectValue(id));
              if (fieldErrors.city) {
                setFieldErrors((e) => ({ ...e, city: undefined }));
              }
            }}
            variant="auth"
            loading={Boolean(provinceId && citiesQ.isFetching && !citiesQ.data?.length)}
          />
          {fieldErrors.city ? (
            <Text className="px-2 text-sm text-red-600">{fieldErrors.city}</Text>
          ) : null}

          <PrimaryCta
            label={t("editProfile.save")}
            onPress={() => void onSubmit()}
            loading={updateProfile.isPending}
            disabled={updateProfile.isPending || provincesQ.isPending}
            className="mt-4 h-[54px] w-full"
          />
        </View>
    </KeyboardAwareForm>
  );
}
