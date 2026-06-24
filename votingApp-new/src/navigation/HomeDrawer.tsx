import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Image, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageToggle } from "../components/LanguageToggle";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../constants/appTheme";
import { usePoliticianApplicant } from "../hooks/usePoliticianApplicant";
import { clearPoliticianRequestCache } from "../services/politicianRequestStorage";
import { clearCitizenSession } from "../services/storageService";
import { useAuthStore } from "../store/authStore";
import type { HomeStackParamList } from "./types";

const LOGO_ICON = require("../assets/logos/logo-icon.png");
const DRAWER_MAX_WIDTH = 360;

type HomeNav = NativeStackNavigationProp<HomeStackParamList>;

type StubDrawerKey = "premium";

type DrawerRow =
  | { key: StubDrawerKey; icon: keyof typeof MaterialIcons.glyphMap; kind: "stub" }
  | { key: "classifica"; icon: "emoji-events"; kind: "rankings" }
  | { key: "dashboard"; icon: "dashboard"; kind: "politician-dashboard" }
  | { key: "ricerca"; icon: "search"; kind: "search" }
  | { key: "preferiti"; icon: "favorite"; kind: "favourites" }
  | { key: "richiesta"; icon: "person-add"; kind: "politician-request" }
  | { key: "esci"; icon: "power-settings-new"; kind: "logout" };

const BASE_MENU_ROWS: DrawerRow[] = [
  { key: "classifica", icon: "emoji-events", kind: "rankings" },
  { key: "ricerca", icon: "search", kind: "search" },
  // { key: "scadenza", icon: "schedule", kind: "expiring-votes" },
  { key: "preferiti", icon: "favorite", kind: "favourites" },
  { key: "richiesta", icon: "person-add", kind: "politician-request" },
  { key: "premium", icon: "workspace-premium", kind: "stub" },
];

type Props = {
  visible: boolean;
  onClose: () => void;
};

function DrawerMenuItem({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const iconColor = danger ? "#DC2626" : APP_PRIMARY;
  const iconBg = danger ? "rgba(220, 38, 38, 0.1)" : APP_SURFACE_LAVENDER;

  return (
    <Pressable
      onPress={onPress}
      className="mb-2 flex-row items-center rounded-[12px] px-3 py-3 active:opacity-85"
      style={{
        backgroundColor: danger ? "rgba(254, 242, 242, 0.9)" : APP_SURFACE_LAVENDER,
        borderWidth: 1,
        borderColor: danger ? "rgba(220, 38, 38, 0.2)" : "rgba(113, 52, 176, 0.1)",
      }}
    >
      <View
        className="mr-3 h-10 w-10 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: iconBg }}
      >
        <MaterialIcons name={icon} size={22} color={iconColor} />
      </View>
      <Text
        className="min-w-0 flex-1 font-heading text-[16px] leading-5"
        style={{ color: danger ? "#DC2626" : "#171717" }}
        numberOfLines={2}
      >
        {label}
      </Text>
      <MaterialIcons
        name="chevron-right"
        size={22}
        color={danger ? "#DC2626" : APP_PRIMARY}
        style={{ marginLeft: 8, flexShrink: 0 }}
      />
    </Pressable>
  );
}

export function HomeDrawer({ visible, onClose }: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<HomeNav>();
  const insets = useSafeAreaInsets();
  const { isVerifiedPolitician } = usePoliticianApplicant();

  const menuRows: DrawerRow[] = isVerifiedPolitician
    ? [{ key: "dashboard", icon: "dashboard", kind: "politician-dashboard" }, ...BASE_MENU_ROWS]
    : BASE_MENU_ROWS.filter((row) => row.key !== "premium");

  function onLogout() {
    const userId = useAuthStore.getState().session?.userId;
    if (userId) {
      void clearPoliticianRequestCache(userId);
    }
    clearCitizenSession();
    useAuthStore.getState().setSession(null);
  }

  function onRowPress(row: DrawerRow) {
    onClose();
    if (row.kind === "search") {
      navigation.navigate("ConsultationSearch");
      return;
    }
    if (row.kind === "politician-request") {
      navigation.navigate("PoliticianRequest");
      return;
    }
    if (row.kind === "favourites") {
      navigation.navigate("Favourites");
      return;
    }
    if (row.kind === "politician-dashboard") {
      navigation.navigate("PoliticianDashboard");
      return;
    }
    if (row.kind === "rankings") {
      navigation.navigate("Rankings");
      return;
    }
    if (row.kind === "stub") {
      if (row.key === "premium") {
        navigation.navigate("Premium");
        return;
      }
      navigation.navigate("Stub", {
        title: t(`drawer.${row.key}`),
        stubKey: row.key,
      });
    }
  }

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View className="flex-1 flex-row" style={{ backgroundColor: "rgba(49, 27, 82, 0.45)" }}>
        <View
          style={{
            width: "82%",
            maxWidth: DRAWER_MAX_WIDTH,
            flexShrink: 0,
            flexGrow: 0,
            alignSelf: "stretch",
            backgroundColor: APP_CANVAS,
          }}
        >
          <View
            className="overflow-hidden rounded-br-[32px]"
            style={{
              paddingTop: insets.top + 12,
              paddingBottom: 20,
              backgroundColor: APP_PRIMARY,
            }}
          >
            <View className="flex-row items-center px-5">
              <View
                className="mr-3 h-14 w-14 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: "rgba(255,255,255,0.95)" }}
              >
                <Image
                  source={LOGO_ICON}
                  style={{ width: 40, height: 40 }}
                  resizeMode="contain"
                />
              </View>
              <Text
                className="min-w-0 flex-1 font-heading text-[22px] text-white"
                numberOfLines={1}
              >
                AGORApp
              </Text>
              <Pressable
                onPress={onClose}
                hitSlop={12}
                className="ml-2 h-9 w-9 shrink-0 items-center justify-center rounded-full active:opacity-80"
                style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
                accessibilityRole="button"
                accessibilityLabel={t("common.back")}
              >
                <MaterialIcons name="close" size={22} color="#fff" />
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: insets.bottom + 24,
            }}
          >
            <View className="mb-4 p-3" style={APP_CARD_SHELL}>
              <Text
                className="mb-2 font-heading text-[13px] uppercase tracking-wide"
                style={{ color: APP_PRIMARY }}
              >
                {t("drawer.language")}
              </Text>
              <LanguageToggle variant="drawer" />
            </View>

            <View className="mb-4 p-2" style={APP_CARD_SHELL}>
              {menuRows.map((row) => (
                <DrawerMenuItem
                  key={row.key}
                  icon={row.icon}
                  label={t(`drawer.${row.key}`)}
                  onPress={() => onRowPress(row)}
                />
              ))}
            </View>

            <DrawerMenuItem
              icon="power-settings-new"
              label={t("drawer.esci")}
              onPress={() => {
                onClose();
                onLogout();
              }}
              danger
            />
          </ScrollView>
        </View>

        <Pressable className="flex-1" onPress={onClose} accessibilityRole="button" />
      </View>
    </Modal>
  );
}
