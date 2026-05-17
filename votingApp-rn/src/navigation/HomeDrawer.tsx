import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { LanguageToggle } from "../components/LanguageToggle";
import { colors } from "../constants/colors";
import { clearCitizenSession } from "../services/storageService";
import { useAuthStore } from "../store/authStore";
import type { HomeStackParamList } from "./types";

type HomeNav = NativeStackNavigationProp<HomeStackParamList>;

type StubDrawerKey =
  | "classifica"
  | "ricerca"
  | "scadenza"
  | "preferiti"
  | "richiesta"
  | "premium";

type DrawerRow =
  | { key: StubDrawerKey; icon: keyof typeof MaterialIcons.glyphMap; kind: "stub" }
  | { key: "esci"; icon: "power-settings-new"; kind: "logout"; color: string };

const ROWS: DrawerRow[] = [
  { key: "classifica", icon: "emoji-events", kind: "stub" },
  { key: "ricerca", icon: "search", kind: "stub" },
  { key: "scadenza", icon: "schedule", kind: "stub" },
  { key: "preferiti", icon: "favorite", kind: "stub" },
  { key: "richiesta", icon: "person-add", kind: "stub" },
  { key: "premium", icon: "payment", kind: "stub" },
  { key: "esci", icon: "power-settings-new", kind: "logout", color: "#dc2626" },
];

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function HomeDrawer({ visible, onClose }: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<HomeNav>();

  function onLogout() {
    clearCitizenSession();
    useAuthStore.getState().setSession(null);
  }

  function onRowPress(row: DrawerRow) {
    onClose();
    if (row.kind === "logout") {
      onLogout();
      return;
    }
    if (row.kind === "stub") {
      navigation.navigate("Stub", { title: t(`drawer.${row.key}`) });
    }
  }

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable className="flex-1 flex-row bg-black/40" onPress={onClose}>
        <Pressable
          className="h-full w-[78%] max-w-sm bg-white"
          onPress={(e) => e.stopPropagation()}
        >
          <View
            className="items-center justify-center px-5"
            style={{ height: 120, backgroundColor: colors.primary }}
          >
            <Text className="text-[22px] font-bold text-white">AGORApp</Text>
          </View>
          <ScrollView className="flex-1" bounces={false}>
            <View className="px-4 pt-4">
              <LanguageToggle />
            </View>
            <View className="h-3" />
            {ROWS.map((row, index) => (
              <View key={row.key}>
                {index > 0 ? <View className="mx-2 h-px bg-neutral-200" /> : null}
                <Pressable
                  onPress={() => onRowPress(row)}
                  className="flex-row items-center gap-3 px-4 py-3.5 active:bg-neutral-100"
                >
                  <MaterialIcons
                    name={row.icon}
                    size={26}
                    color={row.kind === "logout" ? row.color : colors.primary}
                  />
                  <Text
                    className="flex-1 text-[19px] font-bold text-neutral-900"
                    style={row.kind === "logout" ? { fontSize: 22, color: row.color } : undefined}
                  >
                    {t(`drawer.${row.key}`)}
                  </Text>
                </Pressable>
              </View>
            ))}
            <View className="h-8" />
          </ScrollView>
        </Pressable>
        <View className="flex-1" />
      </Pressable>
    </Modal>
  );
}
