import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";

import type { HomeStackParamList } from "../../navigation/types";

type Nav = NativeStackNavigationProp<HomeStackParamList, "Stub">;
type R = RouteProp<HomeStackParamList, "Stub">;

export function GenericStubScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<R>();

  return (
    <View className="flex-1 justify-center bg-white px-6">
      <Text className="text-center text-xl font-bold text-neutral-800">
        {params.title}
      </Text>
      <Text className="mt-4 text-center text-base leading-6 text-neutral-600">
        {t("stub.migrating")}
      </Text>
      <Pressable
        onPress={() => navigation.goBack()}
        className="mt-10 self-center rounded-lg bg-primary px-8 py-3 active:opacity-90"
      >
        <Text className="font-bold text-white">{t("common.back")}</Text>
      </Pressable>
    </View>
  );
}
