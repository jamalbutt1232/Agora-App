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
  QuestionsList: undefined;
  QuestionDetail: {
    questionId: number;
    title?: string;
    questionText: string;
    details?: string | null;
    endDate?: string;
    picture?: string | null;
  };
  SurveysList: undefined;
  SurveyDetail: {
    surveyId: number;
    surveyText: string;
    details: string;
    endDate: string;
    previewYes: number;
    previewNo: number;
    userHasVoted: boolean;
  };
  AboutAgora: undefined;
  Profile: undefined;
  EditProfile: undefined;
  /** Drawer / menu entries not yet migrated. */
  Stub: { title: string; stubKey?: string };
};

/** Root stack: either auth flow or main tabs (see `AppNavigator`). */
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};
