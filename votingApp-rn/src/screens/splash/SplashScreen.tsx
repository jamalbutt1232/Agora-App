import { ActivityIndicator, View } from "react-native";

import { colors } from "../../constants/colors";

export function SplashScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}
