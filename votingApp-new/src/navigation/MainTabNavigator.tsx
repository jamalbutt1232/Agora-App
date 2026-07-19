import { MaterialIcons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BottomTabBar } from "@react-navigation/bottom-tabs";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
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
const TAB_CONTENT_HEIGHT = 56;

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

/** Solid white chrome behind icons + system inset (never purple / transparent). */
function OpaqueTabBar(props: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);
  return (
    <View style={{ backgroundColor: "#FFFFFF" }}>
      <BottomTabBar {...props} />
      {bottomPad > 0 ? (
        <View style={{ height: bottomPad, backgroundColor: "#FFFFFF" }} />
      ) : null}
    </View>
  );
}

export function MainTabNavigator() {
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      tabBar={(props) => <OpaqueTabBar {...props} />}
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
        tabBarHideOnKeyboard: true,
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
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: APP_CARD_BORDER,
          height: TAB_CONTENT_HEIGHT,
          paddingTop: 4,
          // Inset padding is painted by OpaqueTabBar filler (avoids purple bleed).
          paddingBottom: 4,
          elevation: 12,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
        },
        tabBarBackground: () => (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFillObject,
              { backgroundColor: "#FFFFFF" },
            ]}
          />
        ),
        // Keep RN safe-area padding off the bar itself; we pad with white below.
        safeAreaInsets: { bottom: 0, top: 0, left: 0, right: 0 },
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
