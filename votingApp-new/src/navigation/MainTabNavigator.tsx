import { MaterialIcons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  APP_CANVAS,
  APP_CARD_BORDER,
  APP_PRIMARY,
} from "../constants/appTheme";
import { fontFamily } from "../constants/fonts";
import { colors } from "../constants/colors";
import { mainRoutes } from "../constants/routes";
import { DashboardScreen } from "../screens/home/DashboardScreen";
import { HomeStackNavigator } from "./HomeStackNavigator";
import type { MainTabParamList } from "./types";

const Tab = createBottomTabNavigator<MainTabParamList>();

/** Icon row only — label is rendered separately by the tab bar below. */
const TAB_ICON_SIZE = 22;
const TAB_PILL_HEIGHT = 30;

type MaterialIconName = ComponentProps<typeof MaterialIcons>["name"];

function TabBarIcon({
  name,
  focused,
  color,
}: {
  name: MaterialIconName;
  focused: boolean;
  color: string;
}) {
  return (
    <View
      style={{
        width: 48,
        height: TAB_PILL_HEIGHT,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 10,
        backgroundColor: focused ? "rgba(113, 52, 176, 0.14)" : "transparent",
        borderWidth: focused ? 1 : 0,
        borderColor: "rgba(113, 52, 176, 0.22)",
      }}
    >
      <MaterialIcons name={name} size={TAB_ICON_SIZE} color={color} />
    </View>
  );
}

export function MainTabNavigator() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const tabBarHeight = 52 + Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: "#fff",
        headerTitleStyle: {
          fontFamily: fontFamily.heading,
          fontSize: 18,
        },
        sceneStyle: { backgroundColor: APP_CANVAS },
        tabBarActiveTintColor: APP_PRIMARY,
        tabBarInactiveTintColor: "#8B8B95",
        tabBarAllowFontScaling: false,
        tabBarLabelPosition: "below-icon",
        tabBarIconStyle: {
          marginTop: 0,
          marginBottom: 0,
        },
        tabBarLabelStyle: {
          fontFamily: fontFamily.button,
          fontSize: 11,
          marginTop: 2,
          marginBottom: 0,
          includeFontPadding: false,
        },
        tabBarItemStyle: {
          paddingTop: 6,
          paddingBottom: 2,
        },
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: APP_CARD_BORDER,
          height: tabBarHeight,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom, 8),
          elevation: 16,
          shadowColor: APP_PRIMARY,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
        },
      }}
    >
      <Tab.Screen
        name={mainRoutes.homeTab}
        component={HomeStackNavigator}
        options={{
          title: t("tabs.home"),
          headerShown: false,
          tabBarLabel: t("tabs.home"),
          tabBarIcon: ({ color, focused }) => (
            <TabBarIcon name="home" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name={mainRoutes.dashboardTab}
        component={DashboardScreen}
        options={{
          title: t("tabs.dashboard"),
          tabBarLabel: t("tabs.dashboard"),
          tabBarIcon: ({ color, focused }) => (
            <TabBarIcon name="dashboard" focused={focused} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
