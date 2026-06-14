import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import { fetchExpiringVotes } from "../../services/notificationService";
import { appAlert } from "../../utils/appAlert";
import { resolveNetworkAlertMessage } from "../../utils/errorHandler";

type Nav = NativeStackNavigationProp<HomeStackParamList, "ExpiringVotes">;

type ExpiringRow = {
  figureID: number;
  PFname: string;
  renewBy?: string;
};

export function ExpiringVotesScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<ExpiringRow[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchExpiringVotes();
        if (active) setRows(data as ExpiringRow[]);
      } catch (e) {
        if (active) {
          appAlert(
            t("common.errorTitle"),
            resolveNetworkAlertMessage(e) ?? t("common.tryLater"),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [t]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: APP_CANVAS }}>
        <ActivityIndicator color={APP_PRIMARY} />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
    >
      <Text className="mb-4 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
        {t("expiringVotes.intro")}
      </Text>

      {rows.length === 0 ? (
        <View className="items-center px-4 py-10" style={APP_CARD_SHELL}>
          <MaterialIcons name="schedule" size={40} color={APP_PRIMARY} />
          <Text className="mt-3 text-center text-sm" style={{ color: APP_INK_MUTED }}>
            {t("expiringVotes.empty")}
          </Text>
        </View>
      ) : (
        rows.map((row) => (
          <Pressable
            key={row.figureID}
            onPress={() =>
              navigation.navigate("PublicFigureDetail", {
                figureId: row.figureID,
                name: row.PFname,
              })
            }
            className="mb-3 flex-row items-center rounded-[12px] px-4 py-3 active:opacity-90"
            style={{ ...APP_CARD_SHELL, backgroundColor: APP_SURFACE_LAVENDER }}
          >
            <MaterialIcons name="how-to-vote" size={22} color={APP_PRIMARY} />
            <View className="ml-3 min-w-0 flex-1">
              <Text className="font-medium text-neutral-900">{row.PFname}</Text>
              {row.renewBy ? (
                <Text className="mt-0.5 text-xs" style={{ color: APP_INK_MUTED }}>
                  {t("expiringVotes.renewBy", { date: row.renewBy.slice(0, 10) })}
                </Text>
              ) : null}
            </View>
            <MaterialIcons name="chevron-right" size={22} color={APP_PRIMARY} />
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}
