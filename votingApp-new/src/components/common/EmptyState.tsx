import { Text, View } from "react-native";

type Props = {
  title: string;
  message?: string;
};

export function EmptyState({ title, message }: Props) {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <Text className="text-center text-lg font-semibold text-neutral-700">
        {title}
      </Text>
      {message ? (
        <Text className="mt-2 text-center text-base text-neutral-500">
          {message}
        </Text>
      ) : null}
    </View>
  );
}
