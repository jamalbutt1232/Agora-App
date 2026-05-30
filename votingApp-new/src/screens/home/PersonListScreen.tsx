import { MaterialIcons } from "@expo/vector-icons";

import { AvatarImage } from "../../components/common/AvatarImage";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { SkeletonList } from "../../components/skeleton";
import { usePublicFiguresQuery } from "../../hooks/usePublicFigures";
import type { HomeStackParamList } from "../../navigation/types";
import type { PublicFigureListRow } from "../../services/publicFigureService";
import { figureListKey } from "../../utils/listKeys";

type Nav = NativeStackNavigationProp<HomeStackParamList, "PersonList">;

export function PersonListScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<RouteProp<HomeStackParamList, "PersonList">>();
  const { data, isPending, isError, error, refetch, isFetching } =
    usePublicFiguresQuery();

  if (isPending) {
    return <SkeletonList count={7} />;
  }

  if (isError) {
    return (
      <View
        className="flex-1 justify-center px-6"
        style={{ backgroundColor: APP_CANVAS }}
      >
        <View className="p-4" style={APP_CARD_SHELL}>
          <Text className="text-center text-base text-red-700">
            {error instanceof Error ? error.message : t("common.tryLater")}
          </Text>
          <Pressable
            onPress={() => void refetch()}
            className="mt-4 h-[48px] items-center justify-center self-center rounded-[14px] px-8 active:opacity-95"
            style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
          >
            <Text className="font-button text-white">{t("common.retry")}</Text>
          </Pressable>
        </View>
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
        className="mx-4 mb-3 flex-row items-center px-3 py-3.5 active:opacity-90"
        style={APP_CARD_SHELL}
      >
        <AvatarImage
          uri={item.picture}
          size={44}
          style={{ marginRight: 12 }}
        />
        <View className="min-w-0 flex-1">
          <Text className="font-heading text-[16px] text-neutral-900">
            {item.PFname}
          </Text>
          {item.designation ? (
            <Text
              className="mt-0.5 text-sm"
              style={{ color: APP_INK_MUTED }}
              numberOfLines={1}
            >
              {item.designation}
            </Text>
          ) : null}
          <View className="mt-1.5 min-h-[20px] flex-row items-center gap-2">
            {item.isLiked ? (
              <MaterialIcons name="thumb-up" size={16} color={APP_PRIMARY} />
            ) : null}
            {item.isDisliked ? (
              <MaterialIcons name="thumb-down" size={16} color="#b91c1c" />
            ) : null}
          </View>
        </View>
        <MaterialIcons name="chevron-right" size={24} color={APP_PRIMARY} />
      </Pressable>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: APP_CANVAS }}>
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 overflow-hidden rounded-b-[32px]"
        style={{
          top: 0,
          height: 56,
          backgroundColor: `${APP_PRIMARY}0C`,
        }}
      />
      <View className="px-4 pb-2 pt-3">
        <Text
          className="text-center font-heading text-[13px] uppercase tracking-wide"
          style={{ color: APP_PRIMARY }}
        >
          {params.title}
        </Text>
        <View
          className="mx-auto mt-2 h-[3px] rounded-full"
          style={{ width: 36, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
        />
      </View>
      <FlatList
        data={list}
        keyExtractor={(item, index) =>
          figureListKey(item as Record<string, unknown>, index)
        }
        renderItem={renderItem}
        refreshing={isFetching}
        onRefresh={() => void refetch()}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="mx-4 mt-4 p-6" style={APP_CARD_SHELL}>
            <MaterialIcons
              name="people-outline"
              size={40}
              color={APP_PRIMARY}
              style={{ alignSelf: "center" }}
            />
            <Text
              className="mt-3 text-center text-base leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {t("personList.empty")}
            </Text>
          </View>
        }
        contentContainerStyle={
          list.length === 0
            ? { flexGrow: 1, paddingBottom: 24 }
            : { paddingTop: 4, paddingBottom: 24 }
        }
      />
    </View>
  );
}
