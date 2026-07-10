import { MaterialIcons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthFieldShell } from "../auth/AuthFieldShell";
import {
  labelForSelectValue,
  normalizeSelectValue,
  sameSelectValue,
} from "../../utils/selectFieldUtils";
import { SkeletonField } from "../skeleton";
import { colors } from "../../constants/colors";
import type { CityRow } from "../../services/geoService";

const SELECT_TEXT = "#111827";
const PLACEHOLDER_TEXT = "#6B7280";

type Props = {
  label: string;
  cityOptions: CityRow[];
  cityId: string;
  onChangeCityId: (id: string) => void;
  /** `auth`: rounded fields matching login/signup screens. */
  variant?: "default" | "auth";
  /** Show skeleton while cities are loading for the selected province. */
  loading?: boolean;
  /** When false, city picker is disabled until user picks a province (sign-up). */
  provinceSelected?: boolean;
  /** Optional empty-state label when no city is selected. */
  placeholder?: string;
};

/** Searchable city picker (same UX as sign-up). */
export function ItalyCityPickerField({
  label,
  cityOptions,
  cityId,
  onChangeCityId,
  variant = "default",
  loading = false,
  provinceSelected = true,
  placeholder,
}: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const normalizedCityId = normalizeSelectValue(cityId);

  const citySelectOptions = useMemo(
    () =>
      cityOptions.map((c) => ({
        label: c.name,
        value: normalizeSelectValue(c.cityID),
      })),
    [cityOptions],
  );

  const selectedLabel = useMemo(
    () => labelForSelectValue(citySelectOptions, normalizedCityId),
    [citySelectOptions, normalizedCityId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cityOptions;
    return cityOptions.filter((c) => c.name.toLowerCase().includes(q));
  }, [cityOptions, query]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const fieldShell =
    variant === "auth" ? "" : "border border-neutral-300 bg-neutral-50";
  const labelClass =
    variant === "auth"
      ? "mb-1.5 text-[14px] font-medium text-neutral-500"
      : "mb-1 text-base text-neutral-500";

  if (loading && cityOptions.length === 0) {
    return (
      <View className="py-1.5">
        <Text className={labelClass}>{label}</Text>
        <SkeletonField height={52} className="mt-0" />
      </View>
    );
  }

  if (!provinceSelected) {
    return (
      <View className="py-1.5">
        <Text className={labelClass}>{label}</Text>
        {variant === "auth" ? (
          <AuthFieldShell focusable={false}>
            <View className="min-h-[52px] justify-center px-4 py-3.5">
              <Text className="text-base" style={{ color: PLACEHOLDER_TEXT }}>
                {t("signup.selectProvinceFirst")}
              </Text>
            </View>
          </AuthFieldShell>
        ) : (
          <View className={`${fieldShell} px-3 py-4`}>
            <Text className="text-base text-neutral-500">
              {t("signup.selectProvinceFirst")}
            </Text>
          </View>
        )}
      </View>
    );
  }

  if (cityOptions.length === 0) {
    return (
      <View className="p-2">
        <Text className={labelClass}>{label}</Text>
        {variant === "auth" ? (
          <AuthFieldShell focusable={false} className="px-3 py-4">
            <Text className="text-base text-neutral-500">
              {t("signup.cityInvalidBody")}
            </Text>
          </AuthFieldShell>
        ) : (
          <View className={`${fieldShell} px-3 py-4`}>
            <Text className="text-base text-neutral-500">
              {t("signup.cityInvalidBody")}
            </Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <View className="py-1.5">
      <Text className={labelClass}>{label}</Text>
      {variant === "auth" ? (
        <AuthFieldShell focusable={false}>
          <Pressable
            onPress={() => setOpen(true)}
            className="min-h-[52px] flex-row items-center justify-between px-4 py-3.5 active:opacity-80"
            accessibilityRole="button"
            accessibilityLabel={label}
          >
            <Text
              className="flex-1 text-base"
              style={{
                color: selectedLabel ? SELECT_TEXT : PLACEHOLDER_TEXT,
              }}
              numberOfLines={1}
            >
              {selectedLabel ?? placeholder ?? t("signup.selectCity")}
            </Text>
            <MaterialIcons name="arrow-drop-down" size={26} color={colors.primary} />
          </Pressable>
        </AuthFieldShell>
      ) : (
        <Pressable
          onPress={() => setOpen(true)}
          className="border border-black bg-white px-3 py-4 active:opacity-80"
          accessibilityRole="button"
          accessibilityLabel={label}
        >
          <Text
            className="text-base"
            style={{
              color: selectedLabel ? SELECT_TEXT : PLACEHOLDER_TEXT,
            }}
            numberOfLines={1}
          >
            {selectedLabel ?? placeholder ?? t("signup.selectCity")}
          </Text>
        </Pressable>
      )}
      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: "#fff" }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            <View className="flex-1" style={{ paddingTop: insets.top }}>
          <View className="flex-row items-center border-b border-neutral-200 py-2">
            <View className="flex-1 items-start px-1">
              <Pressable
                onPress={() => setOpen(false)}
                className="p-2 active:opacity-70"
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={t("common.back")}
              >
                <MaterialIcons name="close" size={26} color="#404040" />
              </Pressable>
            </View>
            <Text
              className="shrink px-1 text-center text-base font-semibold text-neutral-800"
              numberOfLines={1}
            >
              {t("signup.chooseCityTitle")}
            </Text>
            <View className="flex-1" />
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("signup.searchCityPlaceholder")}
            className="mx-3 my-2 border border-black px-3 py-3 text-base text-neutral-900"
            placeholderTextColor="#9ca3af"
            autoCorrect={false}
            autoCapitalize="none"
          />
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.cityID}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={
              Platform.OS === "ios" ? "interactive" : "on-drag"
            }
            initialNumToRender={24}
            maxToRenderPerBatch={32}
            windowSize={10}
            ListEmptyComponent={
              <Text className="px-4 py-6 text-center text-base text-neutral-500">
                {t("signup.citySearchNoResults")}
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChangeCityId(normalizeSelectValue(item.cityID));
                  setOpen(false);
                }}
                className={`border-b border-neutral-100 px-4 py-3 active:bg-neutral-100 ${
                  sameSelectValue(item.cityID, normalizedCityId) ? "bg-neutral-50" : ""
                }`}
              >
                <Text className="text-base" style={{ color: SELECT_TEXT }}>
                  {item.name}
                </Text>
              </Pressable>
            )}
          />
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
