import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

import { PublicFigureCard } from "../../components/cards/PublicFigureCard";
import { FavouriteHeartButton } from "../../components/common/FavouriteHeartButton";
import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { StateCard } from "../../components/ui/StateCard";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import { useAllFavourites } from "../../services/favouriteService";
import { ballotDetailsForDisplay } from "../../utils/ballotDisplay";
import { localizeBallotText } from "../../utils/ballotContentLocalize";
import { surveyDisplayTitle } from "../../utils/surveyDisplay";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

function SectionHeader({ title, icon }: { title: string; icon: keyof typeof MaterialIcons.glyphMap }) {
  return (
    <View
      className="mb-3 mt-2 flex-row items-center gap-2 px-1"
    >
      <MaterialIcons name={icon} size={20} color={APP_PRIMARY} />
      <Text className="font-heading text-[17px]" style={{ color: APP_PRIMARY }}>
        {title}
      </Text>
    </View>
  );
}

export function FavouritesScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<Nav>();
  const favouritesQ = useAllFavourites();

  if (favouritesQ.isPending) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color={APP_PRIMARY} />
      </View>
    );
  }

  if (favouritesQ.isError) {
    return (
      <DetailScreenLayout paddingBottom={36}>
        <StateCard
          icon="error-outline"
          title={t("common.errorTitle")}
          message={
            favouritesQ.error instanceof Error
              ? favouritesQ.error.message
              : t("common.tryLater")
          }
        />
        <View className="mt-4">
          <PrimaryCta label={t("common.retry")} onPress={() => void favouritesQ.refetch()} />
        </View>
      </DetailScreenLayout>
    );
  }

  const politicians = favouritesQ.data?.politicians ?? [];
  const consultations = favouritesQ.data?.consultations ?? [];
  const polls = favouritesQ.data?.polls ?? [];
  const empty =
    politicians.length === 0 && consultations.length === 0 && polls.length === 0;

  return (
    <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 36 }}>
      <View className="px-4 pt-4">
        <Text className="mb-4 text-[15px] leading-6" style={{ color: APP_INK_MUTED }}>
          {t("favourites.intro")}
        </Text>

        {empty ? (
          <View className="p-6" style={APP_CARD_SHELL}>
            <MaterialIcons
              name="favorite-border"
              size={40}
              color={APP_PRIMARY}
              style={{ alignSelf: "center" }}
            />
            <Text
              className="mt-3 text-center text-base leading-6"
              style={{ color: APP_INK_MUTED }}
            >
              {t("favourites.empty")}
            </Text>
          </View>
        ) : null}

        <SectionHeader title={t("favourites.politiciansSection")} icon="person" />
        {politicians.length === 0 ? (
          <Text className="mb-4 px-1 text-sm" style={{ color: APP_INK_MUTED }}>
            {t("favourites.sectionEmpty")}
          </Text>
        ) : (
          politicians.map((item) => (
            <View key={item.figureID} className="mb-3">
              <PublicFigureCard
                variant="row"
                name={item.PFname}
                designation={item.designation}
                picture={item.picture}
                isLiked={item.isLiked}
                isDisliked={item.isDisliked}
                figureId={item.figureID}
                showFavourite
                onPress={() =>
                  navigation.navigate("PublicFigureDetail", {
                    figureId: item.figureID,
                    name: item.PFname,
                    designation: item.designation ?? undefined,
                  })
                }
              />
            </View>
          ))
        )}

        <SectionHeader title={t("favourites.consultationsSection")} icon="forum" />
        {consultations.length === 0 ? (
          <Text className="mb-4 px-1 text-sm" style={{ color: APP_INK_MUTED }}>
            {t("favourites.consultationsEmpty")}
          </Text>
        ) : (
          consultations.map((item) => {
            const displayDetails = ballotDetailsForDisplay(item.details);
            return (
              <Pressable
                key={item.questionPollID}
                onPress={() =>
                  navigation.navigate("QuestionDetail", {
                    questionId: item.questionPollID,
                    questionText: item.QuestionText,
                    details: item.details ?? undefined,
                    endDate: item.endDate ?? undefined,
                    picture: item.picture ?? undefined,
                  })
                }
                className="mb-3 px-3 py-3.5 active:opacity-90"
                style={APP_CARD_SHELL}
              >
                <View className="flex-row items-start">
                  <View
                    className="mr-3 mt-0.5 h-11 w-11 items-center justify-center rounded-full"
                    style={{ backgroundColor: APP_SURFACE_LAVENDER }}
                  >
                    <MaterialIcons name="how-to-vote" size={22} color={APP_PRIMARY} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="font-heading text-[16px] leading-5 text-neutral-900">
                      {localizeBallotText(item.QuestionText, i18n.language) ||
                        item.QuestionText}
                    </Text>
                    {displayDetails ? (
                      <Text
                        className="mt-2 text-sm leading-5"
                        style={{ color: APP_INK_MUTED }}
                        numberOfLines={2}
                      >
                        {localizeBallotText(displayDetails, i18n.language)}
                      </Text>
                    ) : null}
                  </View>
                  <FavouriteHeartButton
                    kind="consultation"
                    id={item.questionPollID}
                    className="ml-2 mt-0.5"
                  />
                </View>
              </Pressable>
            );
          })
        )}

        <SectionHeader title={t("favourites.pollsSection")} icon="poll" />
        {polls.length === 0 ? (
          <Text className="mb-4 px-1 text-sm" style={{ color: APP_INK_MUTED }}>
            {t("favourites.pollsEmpty")}
          </Text>
        ) : (
          polls.map((item) => (
            <Pressable
              key={item.surveyID}
              onPress={() =>
                navigation.navigate("SurveyDetail", {
                  surveyId: item.surveyID,
                  surveyText: item.surveyText ?? "",
                  questionText: item.questionText ?? undefined,
                  details: item.details ?? "",
                  endDate: item.endDate ?? "",
                  responseType: item.responseType,
                  topicNameKey: item.topicNameKey ?? undefined,
                  previewYes: 0,
                  previewNo: 0,
                  userHasVoted: false,
                })
              }
              className="mb-3 overflow-hidden active:opacity-95"
              style={APP_CARD_SHELL}
            >
              <View
                className="flex-row items-center px-3 py-3"
                style={{ backgroundColor: APP_SURFACE_LAVENDER }}
              >
                <MaterialIcons name="poll" size={22} color={APP_PRIMARY} />
                <Text className="ml-3 flex-1 font-heading text-[16px] text-neutral-900">
                  {surveyDisplayTitle(
                    t,
                    {
                      surveyText: item.surveyText,
                      questionText: item.questionText,
                      topicNameKey: item.topicNameKey,
                    },
                    i18n.language,
                  )}
                </Text>
                <FavouriteHeartButton kind="poll" id={item.surveyID} />
              </View>
              <View className="px-4 py-3">
                <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }} numberOfLines={2}>
                  {localizeBallotText(
                    item.questionText ?? item.surveyText,
                    i18n.language,
                  )}
                </Text>
              </View>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}
