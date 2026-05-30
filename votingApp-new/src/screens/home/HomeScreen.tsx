import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { ComponentProps } from "react";
import { useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";

import { AvatarImage } from "../../components/common/AvatarImage";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { SkeletonFigureRow, SkeletonHome } from "../../components/skeleton";
import { colors } from "../../constants/colors";
import { HOME_CATEGORY_TILES_LEFT } from "../../constants/homeCategories";
import { useHomeDbStats } from "../../hooks/useHomeDbStats";
import { usePublicFiguresQuery } from "../../hooks/usePublicFigures";
import { HomeDrawer } from "../../navigation/HomeDrawer";
import type { HomeStackParamList } from "../../navigation/types";
import { figureListKey } from "../../utils/listKeys";

const PRIMARY = colors.primary;

const BRAND_ORBS: {
  color: string;
  size: number;
  style: { top?: string; left?: string; right?: string };
}[] = [
  { color: "#FF9F43", size: 90, style: { top: "2%", left: "-16%" } },
  { color: "#2ECC71", size: 76, style: { top: "0%", right: "-18%" } },
  { color: "#3498DB", size: 64, style: { top: "22%", left: "-10%" } },
  { color: PRIMARY, size: 80, style: { top: "20%", right: "-12%" } },
];

const HEADER_BTN: ViewStyle = {
  width: 40,
  height: 40,
  borderRadius: 20,
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: "rgba(255,255,255,0.95)",
  borderWidth: 1,
  borderColor: "rgba(255,255,255,0.35)",
};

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
      className="flex-1 p-3 active:opacity-90"
      style={[APP_CARD_SHELL, { minHeight }]}
    >
      <View className="flex-1 items-center justify-center gap-3 py-2">
        <View
          className="h-14 w-14 items-center justify-center rounded-full"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name={icon} size={32} color={APP_PRIMARY} />
        </View>
        <Text className="px-2 text-center font-heading text-[14px] uppercase leading-5 text-neutral-900">
          {title}
        </Text>
      </View>
    </Pressable>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <View className="items-center px-5 pt-4">
      <Text
        className="font-heading text-center text-[22px]"
        style={{ color: APP_PRIMARY }}
      >
        {children}
      </Text>
      <View
        className="mt-2 h-[3px] rounded-full"
        style={{ width: 48, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
      />
    </View>
  );
}

function StatLine({ label }: { label: string }) {
  return (
    <Text
      className="px-4 py-3 text-center text-[16px] leading-6"
      style={{ color: APP_INK_MUTED }}
    >
      {label}
    </Text>
  );
}

export function HomeScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<HomeNav>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { width, height: screenHeight } = useWindowDimensions();
  const tileMinH = Math.round(width / 3.2);
  const topArcHeight = Math.min(screenHeight * 0.14, 120);
  const { data: stats, isPending, isError, error, refetch, isFetching } =
    useHomeDbStats();
  const figuresQ = usePublicFiguresQuery();

  useLayoutEffect(() => {
    navigation.setOptions({
      title: "AGORApp",
      headerTitleAlign: "center",
      headerStyle: { backgroundColor: APP_PRIMARY },
      headerShadowVisible: false,
      headerLeft: () => (
        <Pressable
          onPress={() => setDrawerOpen(true)}
          hitSlop={12}
          style={HEADER_BTN}
          accessibilityRole="button"
          accessibilityLabel={t("common.menuA11y")}
        >
          <MaterialIcons name="menu" size={24} color={APP_PRIMARY} />
        </Pressable>
      ),
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate("Profile")}
          hitSlop={12}
          style={HEADER_BTN}
          accessibilityRole="button"
          accessibilityLabel={t("common.profileA11y")}
        >
          <MaterialIcons name="person" size={24} color={APP_PRIMARY} />
        </Pressable>
      ),
    });
  }, [navigation, t, i18n.language]);

  const statsLoading = isPending;

  return (
    <>
      <HomeDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <ScrollView
        className="flex-1"
        style={{ backgroundColor: APP_CANVAS }}
        contentContainerStyle={{ paddingBottom: 56 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          pointerEvents="none"
          className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
          style={{
            top: 0,
            height: topArcHeight,
            backgroundColor: `${APP_PRIMARY}14`,
          }}
        >
          {BRAND_ORBS.map((orb, idx) => (
            <View
              key={idx}
              style={{
                position: "absolute",
                width: orb.size,
                height: orb.size,
                borderRadius: orb.size / 2,
                backgroundColor: orb.color,
                opacity: 0.12,
                ...(orb.style as ViewStyle),
              }}
            />
          ))}
        </View>

        {statsLoading ? (
          <SkeletonHome
            tileMinH={tileMinH}
            showFigures={figuresQ.isPending || Boolean(figuresQ.data?.length)}
          />
        ) : isError ? (
          <View
            className="mx-5 mt-8 p-4"
            style={[
              APP_CARD_SHELL,
              {
                borderColor: "rgba(220, 38, 38, 0.35)",
                backgroundColor: "#FEF2F2",
              },
            ]}
          >
            <Text className="text-center text-base font-semibold text-red-800">
              {t("home.errorLoad")}
            </Text>
            <Text className="mt-2 text-center text-sm text-red-700">
              {error instanceof Error ? error.message : t("common.tryLater")}
            </Text>
            <Pressable
              onPress={() => void refetch()}
              className="mt-4 h-[54px] items-center justify-center self-center rounded-[14px] px-8 active:opacity-95"
              style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
            >
              <Text className="font-button text-white">{t("common.retry")}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <SectionTitle>{t("home.categoriesTitle")}</SectionTitle>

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

            <View className="mx-5 mt-3">
              <Pressable
                onPress={() => navigation.navigate("SurveysList")}
                className="flex-row items-center justify-between px-4 py-4 active:opacity-90"
                style={[APP_CARD_SHELL, { minHeight: Math.round(tileMinH * 0.72) }]}
              >
                <View
                  className="h-14 w-14 items-center justify-center rounded-full"
                  style={{ backgroundColor: APP_SURFACE_LAVENDER }}
                >
                  <MaterialIcons
                    name="poll"
                    size={32}
                    color={APP_PRIMARY}
                  />
                </View>
                <Text className="flex-1 px-3 text-center font-heading text-lg uppercase text-neutral-900">
                  {t("nav.surveys")}
                </Text>
                <MaterialIcons
                  name="chevron-right"
                  size={28}
                  color={APP_PRIMARY}
                />
              </Pressable>
            </View>

            {figuresQ.data && figuresQ.data.length > 0 ? (
              <View className="mx-5 mt-5">
                <View className="mb-3 flex-row items-center justify-between">
                  <Text className="font-heading text-lg" style={{ color: APP_PRIMARY }}>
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
                    className="flex-row items-center rounded-full px-3 py-1.5 active:opacity-80"
                    style={{ backgroundColor: APP_SURFACE_LAVENDER }}
                  >
                    <Text className="font-button text-sm" style={{ color: APP_PRIMARY }}>
                      {t("home.publicFiguresViewAll")}
                    </Text>
                    <MaterialIcons
                      name="chevron-right"
                      size={18}
                      color={APP_PRIMARY}
                    />
                  </Pressable>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-3 pb-1">
                    {figuresQ.data.slice(0, 16).map((f, index) => (
                      <Pressable
                        key={figureListKey(f as Record<string, unknown>, index)}
                        onPress={() =>
                          navigation.navigate("PublicFigureDetail", {
                            figureId: f.figureID,
                            name: f.PFname,
                            designation: f.designation ?? undefined,
                          })
                        }
                        className="w-[158] p-3 active:opacity-90"
                        style={APP_CARD_SHELL}
                      >
                        <AvatarImage
                          uri={f.picture}
                          size={36}
                          style={{ marginBottom: 8 }}
                          iconSize={20}
                        />
                        <Text
                          numberOfLines={2}
                          className="font-button text-sm text-neutral-900"
                        >
                          {f.PFname}
                        </Text>
                        {f.designation ? (
                          <Text
                            numberOfLines={1}
                            className="mt-1 text-xs"
                            style={{ color: APP_INK_MUTED }}
                          >
                            {f.designation}
                          </Text>
                        ) : null}
                        <View className="mt-2 min-h-[22px] flex-row items-center gap-2">
                          {f.isLiked ? (
                            <MaterialIcons
                              name="thumb-up"
                              size={18}
                              color={APP_PRIMARY}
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
              <SkeletonFigureRow />
            ) : null}

            {stats ? (
              <View className="mx-5 mt-5 overflow-hidden" style={APP_CARD_SHELL}>
                <View
                  className="px-4 py-3"
                  style={{ backgroundColor: APP_SURFACE_LAVENDER }}
                >
                  <Text
                    className="text-center font-heading text-base uppercase tracking-wide"
                    style={{ color: APP_PRIMARY }}
                  >
                    {t("home.statsTitle")}
                  </Text>
                </View>
                <StatLine
                  label={t("home.statsDaily", { count: stats.dailyVotes })}
                />
                <View
                  className="mx-4 h-px"
                  style={{ backgroundColor: `${APP_PRIMARY}18` }}
                />
                <StatLine
                  label={t("home.statsPoliticians", { count: stats.pfCount })}
                />
                <View
                  className="mx-4 h-px"
                  style={{ backgroundColor: `${APP_PRIMARY}18` }}
                />
                <StatLine
                  label={t("home.statsConsultationsAll", {
                    count: stats.qCount_all,
                  })}
                />
                <View
                  className="mx-4 h-px"
                  style={{ backgroundColor: `${APP_PRIMARY}18` }}
                />
                <StatLine
                  label={t("home.statsConsultationsCity", {
                    count: stats.qCount_city,
                  })}
                />
              </View>
            ) : null}

            <View className="mx-5 mt-6">
              <Pressable
                onPress={() => navigation.navigate("AboutAgora")}
                className="h-[54px] w-full flex-row items-center justify-center rounded-[14px] active:opacity-95"
                style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
              >
                <MaterialIcons name="info-outline" size={22} color="#fff" />
                <Text className="pl-2 text-base font-button text-white">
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
