import { Text, View } from "react-native";

import { APP_INK_MUTED, APP_PRIMARY } from "../../constants/appTheme";

export type BarChartItem = {
  label: string;
  value: number;
  suppressed?: boolean;
};

type Props = {
  title: string;
  items: BarChartItem[];
  maxBars?: number;
  emptyLabel: string;
  hideWhenEmpty?: boolean;
};

export function SimpleBarChart({
  title,
  items,
  maxBars = 8,
  emptyLabel,
  hideWhenEmpty = false,
}: Props) {
  const visible = items.filter((i) => !i.suppressed && i.value > 0).slice(0, maxBars);
  if (hideWhenEmpty && visible.length === 0) {
    return null;
  }
  const maxVal = Math.max(1, ...visible.map((i) => i.value));

  return (
    <View className="mt-3">
      <Text className="mb-2 font-heading text-[15px]">{title}</Text>
      {visible.length === 0 ? (
        <Text className="text-sm" style={{ color: APP_INK_MUTED }}>
          {emptyLabel}
        </Text>
      ) : (
        visible.map((item) => (
          <View key={`${item.label}-${item.value}`} className="mb-2">
            <View className="mb-1 flex-row justify-between">
              <Text className="text-xs" style={{ color: APP_INK_MUTED }}>
                {item.label}
              </Text>
              <Text className="text-xs" style={{ color: APP_INK_MUTED }}>
                {item.value}
              </Text>
            </View>
            <View className="h-2 overflow-hidden rounded-full bg-gray-200">
              <View
                style={{
                  width: `${Math.round((item.value / maxVal) * 100)}%`,
                  backgroundColor: APP_PRIMARY,
                  height: 8,
                  borderRadius: 999,
                }}
              />
            </View>
          </View>
        ))
      )}
    </View>
  );
}
