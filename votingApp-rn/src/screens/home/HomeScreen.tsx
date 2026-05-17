import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { ComponentProps } from "react";
import { useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { colors } from "../../constants/colors";
import { HOME_CATEGORY_TILES_LEFT } from "../../constants/homeCategories";
import { useHomeDbStats } from "../../hooks/useHomeDbStats";
import { usePublicFiguresQuery } from "../../hooks/usePublicFigures";
import { HomeDrawer } from "../../navigation/HomeDrawer";
import type { HomeStackParamList } from "../../navigation/types";

type HomeNav = NativeStackNavigationProp<HomeStackParamList, "HomeMain">;
type MaterialIconName = ComponentProps<typeof MaterialIcons>["name"];

function CategoryCard({
  icon,
  title,
  onPress,
  minHeight,
}: {
  icon: MaterialIconName;
  title: string;
  onPress: () => void;
  minHeight: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 rounded-[10px] border border-neutral-200 bg-white p-2.5 active:opacity-90"
      style={{
        minHeight,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.12,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      <View className="flex-1 items-center justify-around py-2">
        <MaterialIcons name={icon} size={40} color={colors.primary} />
        <Text className="px-2 text-center text-[15px] font-bold uppercase text-neutral-900">{title}</Text>
      </View>
    </Pressable>
  );
}

export function HomeScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<HomeNav>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { width } = useWindowDimensions();
  const tileMinH = Math.round(width / 3);
  const { data: stats, isPending, isError, error, refetch, isFetching } = useHomeDbStats();
  const figuresQ = usePublicFiguresQuery();

  useLayoutEffect(() => {
    navigation.setOptions({
      title: "AGORApp",
      headerTitleAlign: "center",
      headerLeft: () => (
        <Pressable
          onPress={() => setDrawerOpen(true)}
          hitSlop={12}
          className="ml-1 px-2 py-1"
          accessibilityRole="button"
          accessibilityLabel={t("common.menuA11y")}
        >
          <MaterialIcons name="menu" size={28} color="#fff" />
        </Pressable>
      ),
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate("Profile")}
          hitSlop={12}
          className="mr-1 px-2 py-1"
          accessibilityRole="button"
          accessibilityLabel={t("common.profileA11y")}
        >
          <MaterialIcons name="person" size={32} color="#fff" />
        </Pressable>
      ),
    });
  }, [navigation, t, i18n.language]);

  const loading = isPending || isFetching;

  return (
    <>
      <HomeDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingBottom: 48 }}>
        {loading ? (
          <View style={{ minHeight: width * 0.45 }} className="items-center justify-center">
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : isError ? (
          <View className="mx-5 mt-8 rounded-lg border border-red-200 bg-red-50 p-4">
            <Text className="text-center text-base font-semibold text-red-800">
              {t("home.errorLoad")}
            </Text>
            <Text className="mt-2 text-center text-sm text-red-700">
              {error instanceof Error ? error.message : t("common.tryLater")}
            </Text>
            <Pressable
              onPress={() => void refetch()}
              className="mt-4 self-center rounded-lg bg-primary px-6 py-2.5 active:opacity-90"
            >
              <Text className="font-bold text-white">{t("common.retry")}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text className="pt-5 text-center text-xl text-neutral-800">
              {t("home.categoriesTitle")}
            </Text>

            <View className="mx-5 mt-4 flex-row gap-3">
              <View className="flex-1 gap-3">
                {HOME_CATEGORY_TILES_LEFT.map((tile) => (
                  <CategoryCard
                    key={tile.id}
                    icon={tile.icon as MaterialIconName}
                    title={t(tile.titleKey)}
                    minHeight={tileMinH}
                    onPress={() =>
                      navigation.navigate("PersonList", {
                        categoryId: tile.id,
                        title: t(tile.titleKey),
                      })
                    }
                  />
                ))}
              </View>
              <View className="flex-1">
                <CategoryCard
                  icon="how-to-vote"
                  title={t("nav.consultations")}
                  minHeight={tileMinH}
                  onPress={() => navigation.navigate("QuestionsList")}
                />
              </View>
            </View>

            {figuresQ.data && figuresQ.data.length > 0 ? (
              <View className="mx-5 mt-4">
                <View className="mb-2 flex-row items-center justify-between px-0.5">
                  <Text className="text-lg font-bold text-neutral-900">
                    {t("home.publicFiguresTitle")}
                  </Text>
                  <Pressable
                    onPress={() =>
                      navigation.navigate("PersonList", {
                        categoryId: "c1",
                        title: t("home.categoriesPoliticians"),
                      })
                    }
                    hitSlop={8}
                  >
                    <Text className="font-semibold text-primary">
                      {t("home.publicFiguresViewAll")}
                    </Text>
                  </Pressable>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-2 pb-1">
                    {figuresQ.data.slice(0, 16).map((f) => (
                      <Pressable
                        key={f.figureID}
                        onPress={() =>
                          navigation.navigate("PublicFigureDetail", {
                            figureId: f.figureID,
                            name: f.PFname,
                            designation: f.designation ?? undefined,
                          })
                        }
                        className="w-[152] rounded-lg border border-neutral-200 bg-white p-2.5 active:opacity-90"
                        style={{
                          shadowColor: "#000",
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.1,
                          shadowRadius: 2,
                          elevation: 2,
                        }}
                      >
                        <Text
                          numberOfLines={2}
                          className="text-sm font-bold text-neutral-900"
                        >
                          {f.PFname}
                        </Text>
                        {f.designation ? (
                          <Text
                            numberOfLines={1}
                            className="mt-1 text-xs text-neutral-600"
                          >
                            {f.designation}
                          </Text>
                        ) : null}
                        <View className="mt-2 min-h-[22px] flex-row items-center gap-2">
                          {f.isLiked ? (
                            <MaterialIcons
                              name="thumb-up"
                              size={18}
                              color={colors.primary}
                            />
                          ) : null}
                          {f.isDisliked ? (
                            <MaterialIcons
                              name="thumb-down"
                              size={18}
                              color="#b91c1c"
                            />
                          ) : null}
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </View>
            ) : figuresQ.isPending ? (
              <View className="mx-5 mt-4 items-center py-3">
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : null}

            <View className="mx-5 mt-3">
              <Pressable
                onPress={() => navigation.navigate("SurveysList")}
                className="flex-row items-center justify-around rounded-[10px] border border-neutral-200 bg-white p-3 active:opacity-90"
                style={{
                  minHeight: tileMinH,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.12,
                  shadowRadius: 2,
                  elevation: 2,
                }}
              >
                <MaterialIcons name="poll" size={Math.min(56, width / 6)} color={colors.primary} />
                <Text className="px-2 text-lg font-bold uppercase text-neutral-900">
                  {t("nav.surveys")}
                </Text>
              </Pressable>
            </View>

            {stats ? (
              <View
                className="mx-2 mt-3 rounded-lg border border-neutral-200 bg-white p-2"
                style={{ elevation: 1 }}
              >
                <Text className="p-2.5 text-center text-lg font-bold text-neutral-900">
                  {t("home.statsDaily", { count: stats.dailyVotes })}
                </Text>
                <Text className="p-2.5 text-center text-lg font-bold text-neutral-900">
                  {t("home.statsPoliticians", { count: stats.pfCount })}
                </Text>
                <Text className="p-2.5 text-center text-lg font-bold text-neutral-900">
                  {t("home.statsConsultationsAll", { count: stats.qCount_all })}
                </Text>
                <Text className="p-2.5 text-center text-lg font-bold text-neutral-900">
                  {t("home.statsConsultationsCity", { count: stats.qCount_city })}
                </Text>
              </View>
            ) : null}

            <View className="mt-6 items-center">
              <Pressable
                onPress={() => navigation.navigate("AboutAgora")}
                className="flex-row items-center rounded-full bg-primary px-5 py-3 active:opacity-90"
                style={{ elevation: 3 }}
              >
                <MaterialIcons name="info-outline" size={22} color="#fff" />
                <Text className="pl-2 pr-1 text-base font-semibold text-white">
                  {t("home.aboutFab")}
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}
