import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AvatarImage } from "../../components/common/AvatarImage";
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View, type ViewStyle } from "react-native";

import { DeleteAccountModal } from "../../components/modals/DeleteAccountModal";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { SkeletonLine } from "../../components/skeleton";
import { citizenProfilePictureUri } from "../../utils/imageUri";
import { useCityDetailQuery } from "../../hooks/useGeoFromApi";
import { usePoliticianApplicant } from "../../hooks/usePoliticianApplicant";
import type { HomeStackParamList } from "../../navigation/types";
import { useAuthStore } from "../../store/authStore";
import { deleteAccount, exportAndSharePoliticianPdf, PoliticianExportError } from "../../services/privacyService";
import { clearPoliticianRequestCache } from "../../services/politicianRequestStorage";
import { clearAllCitizenSessions } from "../../services/storageService";
import { resolveNetworkAlertMessage } from "../../utils/errorHandler";
import { translatePremiumStatus } from "../../utils/i18nLabels";
import { appAlert } from "../../utils/appAlert";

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

type Nav = NativeStackNavigationProp<HomeStackParamList, "Profile">;

function GeoSkeletonRow() {
  return (
    <View
      className="mb-2 flex-row items-center rounded-[12px] px-3 py-3"
      style={{ backgroundColor: APP_SURFACE_LAVENDER }}
    >
      <SkeletonLine width={72} height={12} />
      <View className="ml-3 min-w-0 flex-1">
        <SkeletonLine width="60%" height={14} />
      </View>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View
      className="mb-2 flex-row items-center rounded-[12px] px-3 py-3"
      style={{ backgroundColor: APP_SURFACE_LAVENDER }}
    >
      <View className="w-[108px] shrink-0 pr-2">
        <Text
          className="font-heading text-[13px] uppercase tracking-wide"
          style={{ color: APP_PRIMARY }}
        >
          {label}
        </Text>
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-[15px] font-medium text-neutral-900">{value}</Text>
      </View>
    </View>
  );
}

/** Citizen profile — parity with Flutter `profile.dart` (`PerrsonProfile`). */
export function ProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { width: screenWidth } = useWindowDimensions();
  const session = useAuthStore((s) => s.session);
  const setSession = useAuthStore((s) => s.setSession);
  const { isVerifiedPolitician } = usePoliticianApplicant();
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function onExportData() {
    setExporting(true);
    try {
      const { fileUri, shared } = await exportAndSharePoliticianPdf();
      if (__DEV__) {
        console.log("[ExportPdf] completed", { fileUri, shared });
      }
      appAlert(
        t("common.success"),
        shared
          ? t("profile.exportPdfSuccess")
          : t("profile.exportPdfSaved"),
      );
    } catch (e) {
      if (e instanceof PoliticianExportError) {
        appAlert(t("common.errorTitle"), e.message || t("profile.exportPoliticianOnly"));
        return;
      }
      const networkMsg = resolveNetworkAlertMessage(e);
      appAlert(
        t("common.errorTitle"),
        networkMsg ?? (e instanceof Error ? e.message : t("common.tryLater")),
      );
    } finally {
      setExporting(false);
    }
  }

  async function onConfirmDelete(password: string) {
    setDeleting(true);
    try {
      await deleteAccount(password);
      const userId = session?.userId;
      if (userId) {
        await clearPoliticianRequestCache(userId);
      }
      await clearAllCitizenSessions();
      setSession(null);
      setDeleteModalVisible(false);
      appAlert(t("common.success"), t("profile.deleteSuccess"));
    } catch (e) {
      appAlert(
        t("common.errorTitle"),
        e instanceof Error ? e.message : t("common.tryLater"),
      );
    } finally {
      setDeleting(false);
    }
  }
  const cityDetailQ = useCityDetailQuery(
    session?.cId ?? "",
    Boolean(session?.cId?.trim()),
  );

  const logoSize = Math.min(screenWidth * 0.36, 140);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle: { backgroundColor: APP_PRIMARY },
      headerShadowVisible: false,
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate("EditProfile")}
          hitSlop={12}
          style={HEADER_BTN}
          accessibilityRole="button"
          accessibilityLabel={t("profile.editA11y")}
        >
          <MaterialIcons name="edit" size={22} color={APP_PRIMARY} />
        </Pressable>
      ),
    });
  }, [navigation, t]);

  if (!session) {
    return (
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: APP_CANVAS }}
      >
        <View className="w-full max-w-sm p-6" style={APP_CARD_SHELL}>
          <MaterialIcons
            name="person-off"
            size={48}
            color={APP_PRIMARY}
            style={{ alignSelf: "center" }}
          />
          <Text
            className="mt-4 text-center text-base"
            style={{ color: APP_INK_MUTED }}
          >
            {t("profile.notLoggedIn")}
          </Text>
        </View>
      </View>
    );
  }

  const genderLabel =
    session.gender === "f"
      ? t("signup.genderFemale")
      : t("signup.genderMale");

  const provinceLabel =
    cityDetailQ.isPending || !session.cId.trim()
      ? "…"
      : (cityDetailQ.data?.provinceName ?? "—");
  const cityLabel =
    cityDetailQ.isPending || !session.cId.trim()
      ? "…"
      : (cityDetailQ.data?.name ?? "—");

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
        style={{
          top: 0,
          height: 100,
          backgroundColor: `${APP_PRIMARY}12`,
        }}
      />

      <View className="mx-5 mt-4" style={APP_CARD_SHELL}>
        <View className="items-center px-4 pb-2 pt-6">
          <AvatarImage
            uri={citizenProfilePictureUri(session.picture)}
            size={logoSize}
            initials={session.uName.trim().slice(0, 2).toUpperCase() || "?"}
            style={{
              borderWidth: 2,
              borderColor: `${APP_PRIMARY}22`,
            }}
          />

          <Text
            className="mt-4 text-center font-heading text-[22px]"
            style={{ color: APP_PRIMARY }}
          >
            {session.uName}
          </Text>
          <View
            className="mt-2 h-[3px] rounded-full"
            style={{ width: 40, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
          />
        </View>

        <View className="border-t px-4 pb-4 pt-3" style={{ borderColor: `${APP_PRIMARY}14` }}>
          <InfoRow label={t("profile.email")} value={session.email} />
          <InfoRow label={t("signup.age")} value={session.age} />
          <InfoRow label={t("signup.gender")} value={genderLabel} />
          {cityDetailQ.isPending && session.cId.trim() ? (
            <>
              <GeoSkeletonRow />
              <GeoSkeletonRow />
            </>
          ) : (
            <>
              <InfoRow label={t("signup.province")} value={provinceLabel} />
              <InfoRow label={t("signup.city")} value={cityLabel} />
            </>
          )}
        </View>
      </View>

      {isVerifiedPolitician ? (
      <View className="mx-5 mt-4 overflow-hidden" style={APP_CARD_SHELL}>
        <View
          className="flex-row items-center gap-2 px-4 py-3"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name="workspace-premium" size={22} color={APP_PRIMARY} />
          <Text
            className="font-heading text-base uppercase tracking-wide"
            style={{ color: APP_PRIMARY }}
          >
            {t("drawer.premium")}
          </Text>
        </View>
        <View className="px-4 py-4">
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("profile.premiumHint")}
          </Text>
          <View
            className="mt-3 self-start rounded-full px-4 py-2"
            style={{ backgroundColor: APP_SURFACE_LAVENDER }}
          >
            <Text className="font-heading text-base" style={{ color: APP_PRIMARY }}>
              {t("profile.premiumStatus", {
                value: translatePremiumStatus(String(session.prem ?? "none"), t),
              })}
            </Text>
          </View>
        </View>
      </View>
      ) : null}

      <View className="mx-5 mt-4 overflow-hidden" style={APP_CARD_SHELL}>
        <View
          className="flex-row items-center gap-2 px-4 py-3"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name="privacy-tip" size={22} color={APP_PRIMARY} />
          <Text
            className="font-heading text-base uppercase tracking-wide"
            style={{ color: APP_PRIMARY }}
          >
            {t("profile.privacyTitle")}
          </Text>
        </View>
        <View className="gap-2 px-4 py-4">
          <Pressable
            onPress={() => navigation.navigate("NotificationPreferences")}
            className="rounded-[12px] px-3 py-3 active:opacity-85"
            style={{ backgroundColor: APP_SURFACE_LAVENDER }}
          >
            <Text className="font-medium text-neutral-900">
              {t("profile.notificationsTitle")}
            </Text>
          </Pressable>
          {isVerifiedPolitician ? (
            <Pressable
              onPress={() => void onExportData()}
              disabled={exporting}
              className="rounded-[12px] px-3 py-3 active:opacity-85"
              style={{ backgroundColor: APP_SURFACE_LAVENDER, opacity: exporting ? 0.7 : 1 }}
            >
              {exporting ? (
                <ActivityIndicator color={APP_PRIMARY} />
              ) : (
                <Text className="font-medium text-neutral-900">{t("profile.exportData")}</Text>
              )}
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => setDeleteModalVisible(true)}
            className="rounded-[12px] px-3 py-3 active:opacity-85"
            style={{ backgroundColor: "#fef2f2" }}
          >
            <Text className="font-medium text-red-700">{t("profile.deleteAccount")}</Text>
          </Pressable>
        </View>
      </View>

      <DeleteAccountModal
        visible={deleteModalVisible}
        busy={deleting}
        onConfirm={(password) => void onConfirmDelete(password)}
        onCancel={() => {
          if (!deleting) setDeleteModalVisible(false);
        }}
      />
    </ScrollView>
  );
}
