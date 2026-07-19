import { MaterialIcons } from "@expo/vector-icons";

import { PublicFigureCard } from "../../components/cards/PublicFigureCard";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
import {
  figureMunicipalityLabel,
  type PublicFigureListRow,
} from "../../services/publicFigureService";
import { figureListKey } from "../../utils/listKeys";

type Nav = NativeStackNavigationProp<HomeStackParamList, "PersonList">;

function matchesSearch(item: PublicFigureListRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const name = String(item.PFname ?? "").toLowerCase();
  const role = String(item.designation ?? "").toLowerCase();
  const city = figureMunicipalityLabel(item).toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every(
    (token) =>
      name.includes(token) || role.includes(token) || city.includes(token),
  );
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="mr-2 rounded-full px-3 py-1.5 active:opacity-90"
      style={{
        backgroundColor: selected ? APP_PRIMARY : APP_SURFACE_LAVENDER,
        borderWidth: 1,
        borderColor: selected ? APP_PRIMARY : `${APP_PRIMARY}22`,
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text
        className="text-xs font-semibold"
        style={{ color: selected ? "#fff" : APP_PRIMARY }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function PersonListScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<RouteProp<HomeStackParamList, "PersonList">>();
  const { data, isPending, isError, error, refetch, isFetching } =
    usePublicFiguresQuery();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [municipalityFilter, setMunicipalityFilter] = useState<string | null>(
    null,
  );

  const roles = useMemo(
    () =>
      uniqueSorted(
        (data ?? []).map((row) => String(row.designation ?? "").trim()),
      ),
    [data],
  );

  const municipalities = useMemo(
    () => uniqueSorted((data ?? []).map((row) => figureMunicipalityLabel(row))),
    [data],
  );

  const list = useMemo(() => {
    const raw = data ?? [];
    return raw.filter((item) => {
      if (!matchesSearch(item, search)) return false;
      if (roleFilter) {
        if (String(item.designation ?? "").trim() !== roleFilter) return false;
      }
      if (municipalityFilter) {
        if (figureMunicipalityLabel(item) !== municipalityFilter) return false;
      }
      return true;
    });
  }, [data, search, roleFilter, municipalityFilter]);

  const filtersActive =
    Boolean(search.trim()) || roleFilter != null || municipalityFilter != null;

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

  function renderItem({ item }: { item: PublicFigureListRow }) {
    return (
      <View className="mx-4 mb-3">
        <PublicFigureCard
          variant="row"
          name={item.PFname}
          designation={item.designation}
          picture={item.picture}
          gender={item.gender}
          isLiked={item.isLiked}
          isDisliked={item.isDisliked}
          figureId={item.figureID}
          showFavourite
          onPress={() =>
            navigation.navigate("PublicFigureDetail", {
              figureId: item.figureID,
              name: item.PFname,
              designation: item.designation ?? undefined,
            })
          }
        />
      </View>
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
        <View
          className="mt-3 flex-row items-center rounded-[14px] border px-3"
          style={{
            backgroundColor: "#fff",
            borderColor: `${APP_PRIMARY}28`,
            minHeight: 48,
          }}
        >
          <MaterialIcons name="search" size={22} color={APP_PRIMARY} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("personList.searchPlaceholder")}
            placeholderTextColor="#9ca3af"
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
            className="ml-2 flex-1 py-3 text-base text-neutral-900"
            accessibilityLabel={t("personList.searchPlaceholder")}
          />
          {search.length > 0 ? (
            <Pressable
              onPress={() => setSearch("")}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t("common.clear")}
            >
              <MaterialIcons name="close" size={20} color={APP_INK_MUTED} />
            </Pressable>
          ) : null}
        </View>

        {roles.length > 0 ? (
          <View className="mt-3">
            <Text
              className="mb-1.5 text-xs font-semibold uppercase tracking-wide"
              style={{ color: APP_INK_MUTED }}
            >
              {t("personList.filterRole")}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <FilterChip
                label={t("personList.filterAllRoles")}
                selected={roleFilter == null}
                onPress={() => setRoleFilter(null)}
              />
              {roles.map((role) => (
                <FilterChip
                  key={role}
                  label={role}
                  selected={roleFilter === role}
                  onPress={() =>
                    setRoleFilter((prev) => (prev === role ? null : role))
                  }
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {municipalities.length > 0 ? (
          <View className="mt-3">
            <Text
              className="mb-1.5 text-xs font-semibold uppercase tracking-wide"
              style={{ color: APP_INK_MUTED }}
            >
              {t("personList.filterMunicipality")}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <FilterChip
                label={t("personList.filterAllMunicipalities")}
                selected={municipalityFilter == null}
                onPress={() => setMunicipalityFilter(null)}
              />
              {municipalities.map((city) => (
                <FilterChip
                  key={city}
                  label={city}
                  selected={municipalityFilter === city}
                  onPress={() =>
                    setMunicipalityFilter((prev) =>
                      prev === city ? null : city,
                    )
                  }
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {filtersActive ? (
          <View className="mt-2 flex-row items-center justify-center gap-3">
            <Text className="text-xs" style={{ color: APP_INK_MUTED }}>
              {t("personList.searchResults", { count: list.length })}
            </Text>
            <Pressable
              onPress={() => {
                setSearch("");
                setRoleFilter(null);
                setMunicipalityFilter(null);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("personList.clearFilters")}
            >
              <Text className="text-xs font-semibold" style={{ color: APP_PRIMARY }}>
                {t("personList.clearFilters")}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
      <FlatList
        data={list}
        keyExtractor={(item, index) =>
          figureListKey(item as Record<string, unknown>, index)
        }
        renderItem={renderItem}
        refreshing={isFetching}
        onRefresh={() => void refetch()}
        keyboardShouldPersistTaps="handled"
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
              {filtersActive
                ? t("personList.searchEmpty")
                : t("personList.empty")}
            </Text>
          </View>
        }
        contentContainerStyle={
          list.length === 0
            ? { flexGrow: 1, paddingBottom: 24 + Math.max(insets.bottom, 0) }
            : {
                paddingTop: 4,
                paddingBottom: 24 + Math.max(insets.bottom, 0),
              }
        }
      />
    </View>
  );
}
