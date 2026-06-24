import { Text, View } from "react-native";

import { APP_INK_MUTED, APP_PRIMARY } from "../../constants/appTheme";

type Props = {
  title: string;
  summary?: string;
};

export function AnalyticsSectionHeader({ title, summary }: Props) {
  return (
    <View className="mb-3 px-1">
      <Text className="font-heading text-[17px]" style={{ color: APP_PRIMARY }}>
        {title}
      </Text>
      {summary ? (
        <Text className="mt-1 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
          {summary}
        </Text>
      ) : null}
    </View>
  );
}
