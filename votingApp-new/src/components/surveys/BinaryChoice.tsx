import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { APP_INK_MUTED, APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";
import type { BinaryAnswer } from "../../types/surveyResponses";

type Props = {
  value: BinaryAnswer;
  onChange: (v: BinaryAnswer) => void;
  disabled?: boolean;
  lockedValue?: BinaryAnswer;
  busy?: boolean;
};

/** Yes / No / Don't know → 1 / 0 / null */
export function BinaryChoice({
  value,
  onChange,
  disabled,
  lockedValue,
  busy = false,
}: Props) {
  const { t } = useTranslation();
  const yesLocked = lockedValue === 1;
  const noLocked = lockedValue === 0;
  const dontKnowLocked = lockedValue === null;

  return (
    <View className="gap-3">
      <View className="flex-row justify-around">
        <Pressable
          disabled={Boolean(disabled) || busy || yesLocked}
          onPress={() => onChange(1)}
          className="items-center active:opacity-85"
          accessibilityRole="button"
          accessibilityLabel={t("surveyDetail.yes")}
        >
          <View
            className="h-[72px] w-[72px] items-center justify-center rounded-full"
            style={{
              backgroundColor: value === 1 ? APP_PRIMARY : APP_SURFACE_LAVENDER,
              opacity: yesLocked ? 0.6 : disabled || busy ? 0.5 : 1,
            }}
          >
            <MaterialIcons
              name="thumb-up"
              size={32}
              color={value === 1 ? "#fff" : APP_PRIMARY}
            />
          </View>
          <Text
            className="mt-2 font-heading"
            style={{ color: value === 1 ? APP_PRIMARY : APP_INK_MUTED }}
          >
            {t("surveyDetail.yes")}
          </Text>
        </Pressable>

        <Pressable
          disabled={Boolean(disabled) || busy || noLocked}
          onPress={() => onChange(0)}
          className="items-center active:opacity-85"
          accessibilityRole="button"
          accessibilityLabel={t("surveyDetail.no")}
        >
          <View
            className="h-[72px] w-[72px] items-center justify-center rounded-full"
            style={{
              backgroundColor: value === 0 ? "#dc2626" : "#FEF2F2",
              opacity: noLocked ? 0.6 : disabled || busy ? 0.5 : 1,
            }}
          >
            <MaterialIcons
              name="thumb-down"
              size={32}
              color={value === 0 ? "#fff" : "#b91c1c"}
            />
          </View>
          <Text
            className="mt-2 font-heading"
            style={{ color: value === 0 ? "#b91c1c" : APP_INK_MUTED }}
          >
            {t("surveyDetail.no")}
          </Text>
        </Pressable>
      </View>

      <Pressable
        disabled={Boolean(disabled) || busy || dontKnowLocked}
        onPress={() => onChange(null)}
        className="items-center rounded-[12px] py-3 active:opacity-90"
        style={{
          backgroundColor:
            value === null ? `${APP_PRIMARY}14` : APP_SURFACE_LAVENDER,
          opacity: dontKnowLocked ? 0.6 : disabled || busy ? 0.5 : 1,
        }}
        accessibilityRole="button"
        accessibilityLabel={t("surveys.binary.dontKnow")}
      >
        <Text
          className="font-button text-sm"
          style={{ color: value === null ? APP_PRIMARY : APP_INK_MUTED }}
        >
          {t("surveys.binary.dontKnow")}
        </Text>
      </Pressable>
    </View>
  );
}
