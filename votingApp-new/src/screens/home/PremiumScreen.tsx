import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { PremiumAnalyticsHome } from "../../components/premium/PremiumAnalyticsHome";
import { PremiumExportsPanel } from "../../components/premium/PremiumExportsPanel";
import { PremiumSectionAnalytics } from "../../components/premium/PremiumSectionAnalytics";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { StateCard } from "../../components/ui/StateCard";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { usePoliticianApplicant } from "../../hooks/usePoliticianApplicant";
import type { HomeStackParamList } from "../../navigation/types";
import {
  exportPremiumAnalytics,
  invalidatePremiumQueries,
  refreshPremiumStatus,
  startPremiumCheckout,
  syncPremiumAfterCheckout,
  usePremiumStatus,
} from "../../services/politicianPremiumService";
import {
  normalizePoliticianPremiumRouteParams,
  type PoliticianPremiumReturnParams,
} from "../../services/politicianPremiumReturn";
import {
  isPremiumAnalyticsSection,
  lockedMessageKeyForSection,
  titleKeyForSection,
  type PremiumAnalyticsSection,
} from "../../types/premiumNavigation";
import { translatePremiumStatus } from "../../utils/i18nLabels";
import { resolvePremiumViewState } from "../../utils/premiumAnalytics";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");

const LOCKED_FEATURES = [
  "featureDemographics",
  "featureAgeGender",
  "featureTerritory",
  "featureTrends",
  "featureExport",
] as const;

type PremiumRoute = RouteProp<HomeStackParamList, "Premium">;
type Nav = NativeStackNavigationProp<HomeStackParamList>;

function PremiumFeatureList() {
  const { t } = useTranslation();
  return (
    <View className="mt-4 w-full">
      <Text className="mb-2 font-heading text-[14px]" style={{ color: APP_PRIMARY }}>
        {t("premium.featuresTitle")}
      </Text>
      {LOCKED_FEATURES.map((key) => (
        <View key={key} className="mb-2 flex-row items-start gap-2">
          <MaterialIcons name="check-circle" size={18} color={APP_PRIMARY} />
          <Text className="flex-1 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t(`premium.${key}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function PremiumScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const route = useRoute<PremiumRoute>();
  const queryClient = useQueryClient();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.24, 96);
  const { isVerifiedPolitician, loading: applicantLoading } = usePoliticianApplicant();
  const statusQ = usePremiumStatus(isVerifiedPolitician);
  const premiumActive = statusQ.data?.premiumActive === true;
  const [confirming, setConfirming] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const sectionParam = route.params?.section;
  const activeSection = isPremiumAnalyticsSection(sectionParam) ? sectionParam : undefined;

  const viewState = resolvePremiumViewState({
    isVerifiedPolitician,
    applicantLoading,
    statusLoading: statusQ.isPending || confirming,
    statusError: statusQ.isError,
    premiumActive,
  });

  const refreshStatus = useCallback(() => {
    if (!isVerifiedPolitician) return;
    void statusQ.refetch();
  }, [isVerifiedPolitician, statusQ]);

  const openSection = useCallback(
    (section: PremiumAnalyticsSection) => {
      navigation.setParams({ ...route.params, section });
    },
    [navigation, route.params],
  );

  const onBack = useCallback(() => {
    if (activeSection) {
      if (route.params?.origin === "dashboard") {
        navigation.goBack();
        return;
      }
      navigation.setParams({ ...route.params, section: undefined });
      return;
    }
    navigation.goBack();
  }, [activeSection, navigation, route.params]);

  useFocusEffect(
    useCallback(() => {
      if (!isVerifiedPolitician) return;
      invalidatePremiumQueries(queryClient);
      void refreshPremiumStatus()
        .then((status) => {
          queryClient.setQueryData(["politician", "premium", "status"], status);
        })
        .catch(() => {
          void statusQ.refetch();
        });
    }, [isVerifiedPolitician, queryClient, statusQ]),
  );

  useEffect(() => {
    const params = normalizePoliticianPremiumRouteParams(
      (route.params ?? {}) as PoliticianPremiumReturnParams & { outcome?: string },
    );
    if (!params) return;

    if (params.premiumCancelled) {
      Alert.alert(t("drawer.premium"), t("premium.checkoutCancelled"));
      navigation.setParams({ ...route.params, premiumCancelled: undefined, outcome: undefined });
      return;
    }

    if (params.premiumSuccess && params.session_id) {
      setConfirming(true);
      syncPremiumAfterCheckout(queryClient, params.session_id)
        .catch((err: Error) => {
          Alert.alert(t("premium.checkoutFailed"), err.message);
        })
        .finally(() => {
          setConfirming(false);
          navigation.setParams({
            ...route.params,
            premiumSuccess: undefined,
            session_id: undefined,
            outcome: undefined,
          });
        });
    }
  }, [route.params, navigation, queryClient, t]);

  async function onUpgrade() {
    setCheckoutError(null);
    try {
      await startPremiumCheckout();
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : t("premium.checkoutFailed"));
    }
  }

  async function onExport(format: "csv" | "pdf") {
    setExporting(true);
    try {
      await exportPremiumAnalytics(format);
    } catch (err) {
      Alert.alert(
        t("common.errorTitle"),
        err instanceof Error ? err.message : t("common.tryLater"),
      );
    } finally {
      setExporting(false);
    }
  }

  const headerTitle = activeSection ? t(titleKeyForSection(activeSection)) : t("drawer.premium");

  function renderActiveBody() {
    if (activeSection === "exports") {
      return <PremiumExportsPanel onExport={onExport} exporting={exporting} />;
    }
    if (
      activeSection === "votes" ||
      activeSection === "consultations" ||
      activeSection === "polls"
    ) {
      return <PremiumSectionAnalytics section={activeSection} />;
    }
    return (
      <PremiumAnalyticsHome
        onOpenSection={openSection}
        premiumStatusLabel={t("premium.statusLabel", {
          status: translatePremiumStatus(statusQ.data?.premiumStatus ?? "active", t),
        })}
        premiumExpiresLabel={
          statusQ.data?.premiumExpiresAt
            ? t("premium.expiresLabel", { date: statusQ.data.premiumExpiresAt })
            : null
        }
      />
    );
  }

  function renderBody() {
    if (viewState === "loading") {
      return (
        <View className="items-center py-10">
          <ActivityIndicator color={APP_PRIMARY} size="large" />
          {confirming ? (
            <Text className="mt-3 text-sm" style={{ color: APP_INK_MUTED }}>
              {t("premium.checkoutConfirming")}
            </Text>
          ) : null}
        </View>
      );
    }

    if (viewState === "citizen") {
      return (
        <View className="mx-5">
          <StateCard
            icon="lock"
            title={t("premium.citizenTitle")}
            message={t("premium.citizenBody")}
          />
        </View>
      );
    }

    if (viewState === "error") {
      return (
        <View className="mx-5">
          <StateCard
            icon="error-outline"
            title={t("common.errorTitle")}
            message={
              statusQ.error instanceof Error ? statusQ.error.message : t("premium.loadError")
            }
          />
          <View className="mt-4">
            <PrimaryCta label={t("premium.retry")} onPress={refreshStatus} />
          </View>
        </View>
      );
    }

    if (viewState === "locked") {
      return (
        <>
          <View className="mx-5 p-6" style={APP_CARD_SHELL}>
            <View className="items-center">
              <MaterialIcons name="workspace-premium" size={36} color={APP_PRIMARY} />
              <Text className="mt-3 text-center font-heading text-[17px]" style={{ color: APP_PRIMARY }}>
                {t("premium.lockedTitle")}
              </Text>
              <Text className="mt-2 text-center text-[15px] leading-6" style={{ color: APP_INK_MUTED }}>
                {t(lockedMessageKeyForSection(activeSection))}
              </Text>
              <Text className="mt-2 text-center text-xs" style={{ color: APP_INK_MUTED }}>
                {t("premium.statusLabel", {
                  status: translatePremiumStatus(statusQ.data?.premiumStatus ?? "none", t),
                })}
              </Text>
            </View>
            <PremiumFeatureList />
            {checkoutError ? (
              <Text className="mt-3 text-center text-sm text-red-600">{checkoutError}</Text>
            ) : null}
            <Pressable
              onPress={() => void onUpgrade()}
              className="mt-4 h-[48px] w-full items-center justify-center rounded-[14px]"
              style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
            >
              <Text className="font-button text-white">{t("premium.upgradeCta")}</Text>
            </Pressable>
          </View>
          <View className="mx-5 mt-4 p-4" style={APP_CARD_SHELL}>
            <MaterialIcons name="lock" size={28} color={APP_INK_MUTED} />
            <Text className="mt-2 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
              {t("premium.lockedFeaturesHint")}
            </Text>
          </View>
        </>
      );
    }

    return renderActiveBody();
  }

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="items-center px-5 pb-4 pt-6">
        <View
          className="items-center justify-center rounded-full"
          style={{
            width: logoSize + 8,
            height: logoSize + 8,
            backgroundColor: APP_SURFACE_LAVENDER,
          }}
        >
          <Image
            source={LOGO_ICON}
            style={{ width: logoSize, height: logoSize }}
            resizeMode="contain"
          />
        </View>
        <Text className="font-heading mt-4 text-center text-[24px]" style={{ color: APP_PRIMARY }}>
          {headerTitle}
        </Text>
      </View>

      {renderBody()}

      <View className="mx-5 mt-6">
        <Pressable
          onPress={onBack}
          className="h-[54px] w-full flex-row items-center justify-center rounded-[14px] active:opacity-95"
          style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
        >
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
          <Text className="ml-2 text-base font-button text-white">{t("common.back")}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
