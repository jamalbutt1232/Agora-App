import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { APP_INK_MUTED, APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";
import type { Rating1to5 } from "../../types/surveyResponses";
import { ratingColor } from "../../types/surveyResponses";

type Props = {
  value: Rating1to5 | null;
  onChange: (v: Rating1to5) => void;
  disabled?: boolean;
  /** Committed rating from API — only this option is disabled (others stay clickable). */
  lockedValue?: Rating1to5 | null;
  busy?: boolean;
};

const VALUES: Rating1to5[] = [1, 2, 3, 4, 5];

/** Satisfaction 1–5 — Very Poor → Excellent */
export function RatingScale5({
  value,
  onChange,
  disabled,
  lockedValue = null,
  busy = false,
}: Props) {
  const { t } = useTranslation();

  return (
    <View>
      <View className="flex-row justify-between gap-1">
        {VALUES.map((n) => {
          const selected = value === n;
          const tint = ratingColor(n);
          const optionDisabled =
            Boolean(disabled) || busy || lockedValue === n;
          return (
            <Pressable
              key={n}
              disabled={optionDisabled}
              onPress={() => onChange(n)}
              className="min-h-[48px] flex-1 items-center justify-center rounded-[12px] active:opacity-90"
              style={{
                backgroundColor: selected ? tint : APP_SURFACE_LAVENDER,
                borderWidth: selected ? 0 : 1,
                borderColor: `${APP_PRIMARY}22`,
                opacity: optionDisabled && lockedValue === n ? 0.6 : optionDisabled ? 0.5 : 1,
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t(`surveys.satisfaction.labels.${n}`)}
            >
              <Text
                className="font-button text-base"
                style={{ color: selected ? "#fff" : APP_PRIMARY }}
              >
                {n}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View className="mt-2 flex-row justify-between px-0.5">
        <Text className="max-w-[42%] text-xs" style={{ color: APP_INK_MUTED }}>
          {t("surveys.satisfaction.veryPoor")}
        </Text>
        <Text className="max-w-[42%] text-right text-xs" style={{ color: APP_INK_MUTED }}>
          {t("surveys.satisfaction.excellent")}
        </Text>
      </View>
    </View>
  );
}
