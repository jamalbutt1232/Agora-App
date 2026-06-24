import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { EmptyStateCard } from "../../components/analytics/EmptyStateCard";
import { MapRegionCard } from "../../components/analytics/MapRegionCard";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { AnalyticsBucket } from "../../services/politicianPremiumService";
import { useVerifiedPolitician } from "../../hooks/useVerifiedPolitician";
import type { HomeStackParamList } from "../../navigation/types";
import {
  invalidatePremiumQueries,
  refreshPremiumStatus,
  useMapAnalytics,
  usePremiumStatus,
} from "../../services/politicianPremiumService";
import { asBucketArray } from "../../utils/premiumAnalytics";

function regionName(row: AnalyticsBucket): string {
  return String(row.provinceName ?? row.cityName ?? row.territoryName ?? "—");
}

export function PremiumMapScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const queryClient = useQueryClient();
  const { isVerifiedPolitician } = useVerifiedPolitician();
  const statusQ = usePremiumStatus(isVerifiedPolitician);
  const premiumActive = statusQ.data?.premiumActive === true;
  const [selectedProvinceId, setSelectedProvinceId] = useState<number | undefined>();
  const [selectedProvinceName, setSelectedProvinceName] = useState<string | undefined>();

  useFocusEffect(
    useCallback(() => {
      if (!isVerifiedPolitician) return;
      invalidatePremiumQueries(queryClient);
      void refreshPremiumStatus().then((status) => {
        queryClient.setQueryData(["politician", "premium", "status"], status);
      });
    }, [isVerifiedPolitician, queryClient]),
  );

  const nationalQ = useMapAnalytics("national", undefined, premiumActive && !selectedProvinceId);
  const provinceQ = useMapAnalytics(
    "province",
    selectedProvinceId,
    premiumActive && selectedProvinceId != null,
  );

  const activeQ = selectedProvinceId ? provinceQ : nationalQ;
  const rows = asBucketArray(
    selectedProvinceId ? provinceQ.data?.municipalities : nationalQ.data?.regions,
  );

  const visibleRows = rows.filter((row) => !row.hidden);
  const hiddenCount = rows.length - visibleRows.length;
  const totalVisibleVotes = visibleRows.reduce((sum, row) => sum + (row.voteCount ?? 0), 0);

  const loading = statusQ.isPending || activeQ.isPending;
  const privacyLabel = t("premium.mapPrivacyHidden");
  const votesLabel = (count: number) => t("premium.mapVoteCount", { count });

  const breadcrumb = useMemo(() => {
    const parts = [t("premium.mapBreadcrumbNational")];
    if (selectedProvinceName) {
      parts.push(selectedProvinceName);
    }
    return parts;
  }, [selectedProvinceName, t]);

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
    >
      <Text className="font-heading text-[20px]" style={{ color: APP_PRIMARY }}>
        {t("premium.mapDrillTitle")}
      </Text>
      <Text className="mt-1 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
        {selectedProvinceId
          ? t("premium.mapProvinceHint", { name: selectedProvinceName ?? "—" })
          : t("premium.mapNationalHint")}
      </Text>

      <View className="mt-4 flex-row flex-wrap items-center gap-1">
        {breadcrumb.map((part, index) => (
          <View key={part} className="flex-row items-center">
            {index > 0 ? (
              <MaterialIcons name="chevron-right" size={16} color={APP_INK_MUTED} style={{ marginHorizontal: 2 }} />
            ) : null}
            <Pressable
              disabled={index === breadcrumb.length - 1}
              onPress={() => {
                if (index === 0) {
                  setSelectedProvinceId(undefined);
                  setSelectedProvinceName(undefined);
                }
              }}
            >
              <Text
                className="text-sm"
                style={{
                  color: index === breadcrumb.length - 1 ? APP_PRIMARY : APP_INK_MUTED,
                  fontWeight: index === breadcrumb.length - 1 ? "600" : "400",
                }}
              >
                {part}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>

      {!premiumActive ? (
        <View className="mt-6">
          <EmptyStateCard
            icon="lock"
            title={t("premium.mapPremiumRequired")}
            message={t("premium.lockedSectionMap")}
          />
        </View>
      ) : loading ? (
        <View className="mt-10 items-center">
          <ActivityIndicator color={APP_PRIMARY} size="large" />
        </View>
      ) : activeQ.isError ? (
        <View className="mt-6">
          <EmptyStateCard
            icon="error-outline"
            title={t("common.errorTitle")}
            message={t("premium.loadError")}
          />
          <View className="mt-4">
            <PrimaryCta label={t("premium.retry")} onPress={() => void activeQ.refetch()} />
          </View>
        </View>
      ) : rows.length === 0 ? (
        <View className="mt-6">
          <EmptyStateCard
            icon="map"
            title={t("premium.mapEmptyTitle")}
            message={t("premium.mapEmpty")}
          />
        </View>
      ) : visibleRows.length === 0 ? (
        <View className="mt-6">
          <EmptyStateCard
            icon="lock"
            title={t("premium.mapAllHiddenTitle")}
            message={privacyLabel}
          />
        </View>
      ) : (
        <View className="mt-4">
          {visibleRows.map((row) => {
            const name = regionName(row);
            const count = row.voteCount ?? 0;
            const share =
              totalVisibleVotes > 0
                ? Math.round((count / totalVisibleVotes) * 100)
                : null;
            const key = String(row.provinceId ?? row.cityId ?? name);
            const drillable = !selectedProvinceId && row.provinceId != null;

            return (
              <MapRegionCard
                key={key}
                name={name}
                voteCount={count}
                sharePercent={share}
                privacyLabel={privacyLabel}
                votesLabel={votesLabel(count)}
                drillable={drillable}
                onPress={
                  drillable
                    ? () => {
                        setSelectedProvinceId(row.provinceId);
                        setSelectedProvinceName(row.provinceName ?? name);
                      }
                    : undefined
                }
              />
            );
          })}

          {hiddenCount > 0 ? (
            <View className="mt-2 rounded-[12px] px-4 py-3" style={{ backgroundColor: APP_SURFACE_LAVENDER }}>
              <Text className="text-xs leading-5" style={{ color: APP_INK_MUTED }}>
                {t("premium.mapHiddenRegions", { count: hiddenCount })}
              </Text>
            </View>
          ) : null}
        </View>
      )}

      <Pressable
        onPress={() => navigation.goBack()}
        className="mt-6 h-[48px] items-center justify-center rounded-[14px]"
        style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
      >
        <Text className="font-button text-white">{t("common.back")}</Text>
      </Pressable>
    </ScrollView>
  );
}
