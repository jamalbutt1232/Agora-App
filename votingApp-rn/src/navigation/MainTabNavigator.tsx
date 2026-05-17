import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";

import { colors } from "../constants/colors";
import { mainRoutes } from "../constants/routes";
import { DashboardScreen } from "../screens/home/DashboardScreen";
import { HomeStackNavigator } from "./HomeStackNavigator";
import type { MainTabParamList } from "./types";

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "700" },
        tabBarActiveTintColor: colors.primary,
      }}
    >
      <Tab.Screen
        name={mainRoutes.homeTab}
        component={HomeStackNavigator}
        options={{
          title: t("tabs.home"),
          headerShown: false,
          tabBarLabel: t("tabs.home"),
          tabBarIcon: ({ color }) => <Text style={{ color }}>⌂</Text>,
        }}
      />
      <Tab.Screen
        name={mainRoutes.dashboardTab}
        component={DashboardScreen}
        options={{
          title: t("tabs.dashboard"),
          tabBarLabel: t("tabs.dashboard"),
          tabBarIcon: ({ color }) => <Text style={{ color }}>▤</Text>,
        }}
      />
    </Tab.Navigator>
  );
}
