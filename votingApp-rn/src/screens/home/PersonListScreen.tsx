import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";

import { colors } from "../../constants/colors";
import { usePublicFiguresQuery } from "../../hooks/usePublicFigures";
import type { HomeStackParamList } from "../../navigation/types";
import type { PublicFigureListRow } from "../../services/publicFigureService";

type Nav = NativeStackNavigationProp<HomeStackParamList, "PersonList">;

export function PersonListScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<RouteProp<HomeStackParamList, "PersonList">>();
  const { data, isPending, isError, error, refetch, isFetching } =
    usePublicFiguresQuery();

  if (isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 justify-center bg-white px-6">
        <Text className="text-center text-base text-red-700">
          {error instanceof Error ? error.message : t("common.tryLater")}
        </Text>
        <Pressable
          onPress={() => void refetch()}
          className="mt-6 self-center rounded-lg bg-primary px-8 py-3 active:opacity-90"
        >
          <Text className="font-bold text-white">{t("common.retry")}</Text>
        </Pressable>
      </View>
    );
  }

  const list = data ?? [];

  function renderItem({ item }: { item: PublicFigureListRow }) {
    return (
      <Pressable
        onPress={() =>
          navigation.navigate("PublicFigureDetail", {
            figureId: item.figureID,
            name: item.PFname,
            designation: item.designation ?? undefined,
          })
        }
        className="mx-3 mb-3 rounded-lg border border-neutral-200 bg-white p-4 active:bg-neutral-50"
        style={{ elevation: 1 }}
      >
        <Text className="text-lg font-bold text-neutral-900">{item.PFname}</Text>
        {item.designation ? (
          <Text className="mt-1 text-sm text-neutral-600">{item.designation}</Text>
        ) : null}
      </Pressable>
    );
  }

  return (
    <View className="flex-1 bg-neutral-50">
      <Text className="border-b border-neutral-200 bg-white px-4 py-2 text-center text-sm text-neutral-500">
        {params.title}
      </Text>
      <FlatList
        data={list}
        keyExtractor={(item) => String(item.figureID)}
        renderItem={renderItem}
        refreshing={isFetching}
        onRefresh={() => void refetch()}
        ListEmptyComponent={
          <Text className="p-8 text-center text-neutral-600">
            {t("personList.empty")}
          </Text>
        }
        contentContainerStyle={
          list.length === 0 ? { flexGrow: 1 } : { paddingVertical: 8 }
        }
      />
    </View>
  );
}
