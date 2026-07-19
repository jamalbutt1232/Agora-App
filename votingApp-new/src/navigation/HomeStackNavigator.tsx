import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";

import { colors } from "../constants/colors";
import { fontFamily } from "../constants/fonts";
import { AboutAgoraScreen } from "../screens/home/AboutAgoraScreen";
import { ConsultationSearchScreen } from "../screens/home/ConsultationSearchScreen";
import { ConsultationQuestionnaireScreen } from "../screens/home/ConsultationQuestionnaireScreen";
import { ExpiringVotesScreen } from "../screens/home/ExpiringVotesScreen";
import { GenericStubScreen } from "../screens/home/GenericStubScreen";
import { NotificationPreferencesScreen } from "../screens/home/NotificationPreferencesScreen";
import { DataExportScreen } from "../screens/home/DataExportScreen";
import { EditProfileScreen } from "../screens/home/EditProfileScreen";
import { HomeScreen } from "../screens/home/HomeScreen";
import { PersonListScreen } from "../screens/home/PersonListScreen";
import { PoliticianRequestScreen } from "../screens/home/PoliticianRequestScreen";
import { PoliticianSubmitConsultationScreen } from "../screens/home/PoliticianSubmitConsultationScreen";
import { PoliticianSubmitPollScreen } from "../screens/home/PoliticianSubmitPollScreen";
import { RankingsScreen } from "../screens/home/RankingsScreen";
import { FavouritesScreen } from "../screens/home/FavouritesScreen";
import { PremiumScreen } from "../screens/home/PremiumScreen";
import { PremiumMapScreen } from "../screens/premium/PremiumMapScreen";
import { PoliticianDashboardScreen } from "../screens/politician/PoliticianDashboardScreen";
import { ProfileScreen } from "../screens/home/ProfileScreen";
import { QuestionDetailScreen } from "../screens/home/QuestionDetailScreen";
import { QuestionsListScreen } from "../screens/home/QuestionsListScreen";
import { PublicFigureDetailScreen } from "../screens/publicFigures/PublicFigureDetailScreen";
import { SurveysListScreen } from "../screens/home/SurveysListScreen";
import { SurveyDetailScreen } from "../screens/home/SurveyDetailScreen";
import { SurveyResultsScreen } from "../screens/home/SurveyResultsScreen";
import { surveyNavTitle } from "../utils/surveyDisplay";
import type { HomeStackParamList } from "./types";

const Stack = createNativeStackNavigator<HomeStackParamList>();

export function HomeStackNavigator() {
  const { t } = useTranslation();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: "#fff",
        headerTitleStyle: { fontFamily: fontFamily.heading, fontSize: 20 },
        headerBackTitle: t("common.back"),
      }}
    >
      <Stack.Screen name="HomeMain" component={HomeScreen} options={{ headerTitleAlign: "center" }} />
      <Stack.Screen
        name="PersonList"
        component={PersonListScreen}
        options={({ route }) => ({ title: route.params.title })}
      />
      <Stack.Screen
        name="PublicFigureDetail"
        component={PublicFigureDetailScreen}
        options={({ route }) => ({
          title: route.params.name ?? t("figureDetail.headerFallback"),
        })}
      />
      <Stack.Screen
        name="QuestionsList"
        component={QuestionsListScreen}
        options={{ title: t("nav.consultations") }}
      />
      <Stack.Screen
        name="ConsultationQuestionnaire"
        component={ConsultationQuestionnaireScreen}
        options={{ title: t("consultationPack.title") }}
      />
      <Stack.Screen
        name="ConsultationSearch"
        component={ConsultationSearchScreen}
        options={{ title: t("consultationSearch.header") }}
      />
      <Stack.Screen
        name="QuestionDetail"
        component={QuestionDetailScreen}
        options={({ route }) => ({
          title: route.params.title ?? t("questionDetail.headerFallback"),
        })}
      />
      <Stack.Screen
        name="SurveysList"
        component={SurveysListScreen}
        options={{ title: t("nav.surveys") }}
      />
      <Stack.Screen
        name="SurveyDetail"
        component={SurveyDetailScreen}
        options={({ route }) => ({
          title: surveyNavTitle(t, {
            surveyText: route.params.surveyText,
            questionText: route.params.questionText,
            topicNameKey: route.params.topicNameKey,
          }),
        })}
      />
      <Stack.Screen
        name="SurveyResults"
        component={SurveyResultsScreen}
        options={{ title: t("surveyResults.header") }}
      />
      <Stack.Screen
        name="AboutAgora"
        component={AboutAgoraScreen}
        options={{ title: t("nav.aboutTitle") }}
      />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: t("nav.profile") }} />
      <Stack.Screen
        name="DataExport"
        component={DataExportScreen}
        options={{ title: t("dataExport.title") }}
      />
      <Stack.Screen
        name="NotificationPreferences"
        component={NotificationPreferencesScreen}
        options={{ title: t("notifications.title") }}
      />
      <Stack.Screen
        name="ExpiringVotes"
        component={ExpiringVotesScreen}
        options={{ title: t("drawer.scadenza") }}
      />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{ title: t("editProfile.title") }}
      />
      <Stack.Screen
        name="PoliticianRequest"
        component={PoliticianRequestScreen}
        options={{ title: t("drawer.richiesta") }}
      />
      <Stack.Screen
        name="PoliticianSubmitConsultation"
        component={PoliticianSubmitConsultationScreen}
        options={{ title: t("politicianSubmit.consultationNav") }}
      />
      <Stack.Screen
        name="PoliticianSubmitPoll"
        component={PoliticianSubmitPollScreen}
        options={{ title: t("politicianSubmit.pollNav") }}
      />
      <Stack.Screen
        name="PoliticianDashboard"
        component={PoliticianDashboardScreen}
        options={{ title: t("drawer.dashboard") }}
      />
      <Stack.Screen
        name="Rankings"
        component={RankingsScreen}
        options={{ title: t("drawer.classifica") }}
      />
      <Stack.Screen
        name="Favourites"
        component={FavouritesScreen}
        options={{ title: t("drawer.preferiti") }}
      />
      <Stack.Screen
        name="Premium"
        component={PremiumScreen}
        options={{ title: t("drawer.premium") }}
      />
      <Stack.Screen
        name="PremiumMap"
        component={PremiumMapScreen}
        options={{ title: "Map analytics" }}
      />
      <Stack.Screen
        name="Stub"
        component={GenericStubScreen}
        options={({ route }) => ({ title: route.params.title })}
      />
    </Stack.Navigator>
  );
}
