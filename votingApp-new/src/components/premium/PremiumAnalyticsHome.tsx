import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import type { PremiumAnalyticsSection } from "../../types/premiumNavigation";
import { AnalyticsActionCard } from "../analytics/AnalyticsActionCard";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

type Props = {
  onOpenSection: (section: PremiumAnalyticsSection) => void;
  premiumStatusLabel: string;
  premiumExpiresLabel?: string | null;
};

export function PremiumAnalyticsHome({
  onOpenSection,
  premiumStatusLabel,
  premiumExpiresLabel,
}: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();

  const analyticsCards = [
    {
      section: "votes" as const,
      icon: "how-to-vote" as const,
      titleKey: "premium.homeVotesTitle",
      descriptionKey: "premium.homeVotesBody",
      onPress: () => onOpenSection("votes"),
    },
    {
      section: "consultations" as const,
      icon: "forum" as const,
      titleKey: "premium.homeConsultationsTitle",
      descriptionKey: "premium.homeConsultationsBody",
      onPress: () => onOpenSection("consultations"),
    },
    {
      section: "polls" as const,
      icon: "poll" as const,
      titleKey: "premium.homePollsTitle",
      descriptionKey: "premium.homePollsBody",
      onPress: () => onOpenSection("polls"),
    },
  ];

  const toolCards = [
    {
      section: "map" as const,
      icon: "map" as const,
      titleKey: "premium.homeMapTitle",
      descriptionKey: "premium.homeMapBody",
      onPress: () => navigation.navigate("PremiumMap"),
    },
    {
      section: "exports" as const,
      icon: "file-download" as const,
      titleKey: "premium.homeExportsTitle",
      descriptionKey: "premium.homeExportsBody",
      onPress: () => onOpenSection("exports"),
    },
  ];

  return (
    <View className="mx-5">
      <View className="mb-5 p-5" style={APP_CARD_SHELL}>
        <View className="flex-row items-center gap-2">
          <View
            className="h-10 w-10 items-center justify-center rounded-full"
            style={{ backgroundColor: APP_SURFACE_LAVENDER }}
          >
            <MaterialIcons name="verified" size={22} color={APP_PRIMARY} />
          </View>
          <View className="flex-1">
            <Text className="font-heading text-[16px]" style={{ color: APP_PRIMARY }}>
              {t("premium.activeBadge")}
            </Text>
            <Text className="mt-0.5 text-xs" style={{ color: APP_INK_MUTED }}>
              {premiumStatusLabel}
              {premiumExpiresLabel ? ` · ${premiumExpiresLabel}` : ""}
            </Text>
          </View>
        </View>
        <Text className="mt-3 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
          {t("premium.homeSubtitle")}
        </Text>
      </View>

      <Text className="mb-2 px-1 font-heading text-sm uppercase tracking-wide" style={{ color: APP_INK_MUTED }}>
        {t("premium.homeSectionAnalytics")}
      </Text>
      {analyticsCards.map((card) => (
        <AnalyticsActionCard
          key={card.section}
          icon={card.icon}
          title={t(card.titleKey)}
          description={t(card.descriptionKey)}
          onPress={card.onPress}
        />
      ))}

      <Text className="mb-2 mt-2 px-1 font-heading text-sm uppercase tracking-wide" style={{ color: APP_INK_MUTED }}>
        {t("premium.homeSectionTools")}
      </Text>
      {toolCards.map((card) => (
        <AnalyticsActionCard
          key={card.section}
          icon={card.icon}
          title={t(card.titleKey)}
          description={t(card.descriptionKey)}
          onPress={card.onPress}
        />
      ))}
    </View>
  );
}
