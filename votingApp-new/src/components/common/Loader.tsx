import { ActivityIndicator, View } from "react-native";

import { colors } from "../../constants/colors";

type Props = { fullScreen?: boolean };

export function Loader({ fullScreen }: Props) {
  return (
    <View
      className={fullScreen ? "flex-1 items-center justify-center" : "py-4"}
    >
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}
