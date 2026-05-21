import { Text, TextInput, View, type TextInputProps } from "react-native";

type Props = TextInputProps & {
  label: string;
  error?: string | null;
};

export function InputField({ label, error, className, ...rest }: Props) {
  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm text-neutral-500">{label}</Text>
      <TextInput
        className={`rounded-md border border-neutral-800 px-3 py-3 text-base text-neutral-900 ${className ?? ""}`}
        placeholderTextColor="#9ca3af"
        {...rest}
      />
      {error ? (
        <Text className="mt-1 text-sm text-red-600">{error}</Text>
      ) : null}
    </View>
  );
}
