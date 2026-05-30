import { MaterialIcons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "../../constants/colors";
import {
  labelForSelectValue,
  normalizeSelectValue,
  sameSelectValue,
  type SelectOption,
} from "../../utils/selectFieldUtils";
import { AuthFieldShell } from "./AuthFieldShell";

const PRIMARY = colors.primary;
const SELECT_TEXT = "#111827";
const PLACEHOLDER_TEXT = "#6B7280";

type Props = {
  options: readonly SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  modalTitle?: string;
};

/**
 * Auth dropdown — shows selected label (not raw id). Modal list avoids Android
 * release APK issues where native Picker hides the selected value text.
 */
export function AuthSelectField({
  options,
  value,
  onChange,
  placeholder,
  disabled = false,
  accessibilityLabel,
  modalTitle,
}: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const normalizedValue = normalizeSelectValue(value);
  const selectedLabel = useMemo(
    () => labelForSelectValue(options, normalizedValue),
    [options, normalizedValue],
  );
  const displayText = selectedLabel ?? placeholder ?? "";
  const isPlaceholder = !selectedLabel;

  const listOptions = useMemo(
    () =>
      options.map((o) => ({
        label: o.label,
        value: normalizeSelectValue(o.value),
      })),
    [options],
  );

  return (
    <>
      <AuthFieldShell focusable={false}>
        <Pressable
          onPress={() => !disabled && setOpen(true)}
          disabled={disabled}
          className="min-h-[52px] flex-row items-center justify-between px-4 py-3.5 active:opacity-80"
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? displayText}
          accessibilityState={{ disabled }}
        >
          <Text
            className="flex-1 text-base"
            style={{
              color: isPlaceholder ? PLACEHOLDER_TEXT : SELECT_TEXT,
            }}
            numberOfLines={1}
          >
            {displayText}
          </Text>
          <MaterialIcons
            name="arrow-drop-down"
            size={26}
            color={disabled ? PLACEHOLDER_TEXT : PRIMARY}
          />
        </Pressable>
      </AuthFieldShell>

      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View
          className="flex-1 bg-white"
          style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        >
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
              style={{ color: SELECT_TEXT }}
            >
              {modalTitle ?? placeholder ?? ""}
            </Text>
            <View className="flex-1" />
          </View>

          <FlatList
            data={listOptions}
            keyExtractor={(item, index) => `${item.value}-${index}`}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const selected = sameSelectValue(item.value, normalizedValue);
              return (
                <Pressable
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  className={`border-b border-neutral-100 px-4 py-3.5 active:bg-neutral-100 ${
                    selected ? "bg-neutral-50" : ""
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text className="text-base" style={{ color: SELECT_TEXT }}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </>
  );
}
