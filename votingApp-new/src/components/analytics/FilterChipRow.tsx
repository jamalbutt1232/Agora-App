import { Pressable, Text, View } from "react-native";

import { APP_INK_MUTED, APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";

export type FilterChipOption<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  options: FilterChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function FilterChipRow<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View className="mt-3 flex-row flex-wrap gap-2">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            className="rounded-full px-3 py-1.5"
            style={{ backgroundColor: active ? APP_PRIMARY : APP_SURFACE_LAVENDER }}
          >
            <Text className="text-xs font-button" style={{ color: active ? "#fff" : APP_INK_MUTED }}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
