import type { ReactNode } from "react";
import { Text, View } from "react-native";

type Props = {
  title: string;
  right?: ReactNode;
};

export function Header({ title, right }: Props) {
  return (
    <View className="flex-row items-center justify-between border-b border-neutral-200 px-4 py-3">
      <Text className="font-heading text-xl text-neutral-800">{title}</Text>
      {right}
    </View>
  );
}
