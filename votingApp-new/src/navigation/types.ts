export type AuthStackParamList = {
  /** Welcome / onboarding (Flutter `LandingScreen`). */
  Onboarding: undefined;
  Login: undefined;
  Signup: undefined;
  VerifyCode: { email: string };
  ForgotPassword: { prefilledEmail?: string };
  ResetPassword: { email?: string };
  CompleteGoogleProfile: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  DashboardTab: undefined;
};

/** Nested stack for the Home tab (Flutter post-auth `CategoriesScreen` + related routes). */
export type HomeStackParamList = {
  HomeMain: undefined;
  PersonList: { categoryId: string; title: string };
  PublicFigureDetail: {
    figureId: number;
    name?: string;
    designation?: string | null;
  };
  ConsultationSearch: undefined;
  QuestionsList: undefined;
  ConsultationQuestionnaire: undefined;
  QuestionDetail: {
    questionId: number;
    title?: string;
    questionText: string;
    details?: string | null;
    endDate?: string;
    picture?: string | null;
    userHasVoted?: boolean;
  };
  SurveysList: undefined;
  SurveyDetail: {
    surveyId: number;
    surveyText: string;
    questionText?: string;
    details: string;
    endDate: string;
    responseType?: string;
    topicNameKey?: string | null;
    previewYes: number;
    previewNo: number;
    previewAvg?: number | null;
    userHasVoted: boolean;
    userAnswer?: number | null;
    showResultsLink?: boolean;
  };
  SurveyResults: {
    surveyId: number;
    surveyText: string;
    questionText?: string | null;
    topicNameKey?: string | null;
    responseType?: string;
  };
  AboutAgora: undefined;
  Profile: undefined;
  EditProfile: undefined;
  DataExport: { bundle: import("../services/privacyService").DataExportBundle };
  NotificationPreferences: undefined;
  ExpiringVotes: undefined;
  PoliticianRequest:
    | {
        paymentSuccess?: boolean;
        paymentCancelled?: boolean;
        session_id?: string;
        applicationId?: number;
        outcome?: string;
      }
    | undefined;
  PoliticianSubmitConsultation: undefined;
  PoliticianSubmitPoll: undefined;
  PoliticianDashboard: undefined;
  Favourites: undefined;
  Rankings: undefined;
  Premium:
    | {
        section?: "votes" | "consultations" | "polls" | "map" | "exports";
        origin?: "dashboard";
        premiumSuccess?: boolean;
        premiumCancelled?: boolean;
        session_id?: string;
        outcome?: string;
      }
    | undefined;
  PremiumMap: undefined;
  /** Drawer / menu entries not yet migrated. */
  Stub: { title: string; stubKey?: string };
};

/** Root stack: either auth flow or main tabs (see `AppNavigator`). */
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};
