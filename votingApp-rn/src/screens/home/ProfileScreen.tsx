import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useLayoutEffect } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, ScrollView, Text, View } from "react-native";

import { useCityDetailQuery } from "../../hooks/useGeoFromApi";
import type { HomeStackParamList } from "../../navigation/types";
import { useAuthStore } from "../../store/authStore";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");

type Nav = NativeStackNavigationProp<HomeStackParamList, "Profile">;

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row border-b border-neutral-100 py-3">
      <View className="w-[120px] shrink-0 pr-2">
        <Text className="text-base font-bold text-neutral-800">{label}: </Text>
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-base text-neutral-700">{value}</Text>
      </View>
    </View>
  );
}

/** Citizen profile — parity with Flutter `profile.dart` (`PerrsonProfile`). */
export function ProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const session = useAuthStore((s) => s.session);
  const cityDetailQ = useCityDetailQuery(session?.cId ?? "", Boolean(session?.cId?.trim()));

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate("EditProfile")}
          hitSlop={12}
          className="mr-1 px-2 py-1"
          accessibilityRole="button"
          accessibilityLabel={t("profile.editA11y")}
        >
          <MaterialIcons name="edit" size={28} color="#fff" />
        </Pressable>
      ),
    });
  }, [navigation, t]);

  if (!session) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6">
        <Text className="text-center text-neutral-600">
          {t("profile.notLoggedIn")}
        </Text>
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
      : cityDetailQ.data?.provinceName ?? "—";
  const cityLabel =
    cityDetailQ.isPending || !session.cId.trim()
      ? "…"
      : cityDetailQ.data?.name ?? "—";

  return (
    <ScrollView
      className="flex-1 bg-neutral-50"
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      <View className="m-2 rounded-xl border border-neutral-200 bg-white p-2 shadow-sm">
        <View className="items-center py-4">
          <Image
            source={LOGO_ICON}
            className="h-40 w-40"
              resizeMode="cover"
            // resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <Text className="mt-3 text-center text-xl font-bold text-neutral-900">
            {session.uName}
          </Text>
        </View>

        <View className="border-t border-neutral-100 px-2 pb-2">
          <InfoRow label={t("profile.email")} value={session.email} />
          <InfoRow label={t("signup.age")} value={session.age} />
          <InfoRow label={t("signup.gender")} value={genderLabel} />
          <InfoRow
            label={t("signup.province")}
            value={provinceLabel}
          />
          <InfoRow
            label={t("signup.city")}
            value={cityLabel}
          />
        </View>
      </View>

      <View className="mx-4 mt-4 rounded-lg border border-neutral-200 bg-white p-4">
        <Text className="text-sm text-neutral-600">{t("profile.premiumHint")}</Text>
        <Text className="mt-1 text-base font-semibold text-neutral-900">
          {t("profile.premiumStatus", { value: session.prem })}
        </Text>
      </View>
    </ScrollView>
  );
}
