import { Text, View } from "react-native";

import { APP_INK_MUTED, APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";

type Props = {
  label: string;
  value: string;
};

export function StatCard({ label, value }: Props) {
  return (
    <View
      className="min-w-[46%] flex-1 rounded-[12px] p-3"
      style={{ backgroundColor: APP_SURFACE_LAVENDER }}
    >
      <Text className="text-[11px] uppercase tracking-wide" style={{ color: APP_INK_MUTED }}>
        {label}
      </Text>
      <Text className="mt-1 font-heading text-lg" style={{ color: APP_PRIMARY }}>
        {value}
      </Text>
    </View>
  );
}
