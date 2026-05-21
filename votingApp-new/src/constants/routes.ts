/** React Navigation route names (auth stack). */
export const authRoutes = {
  onboarding: "Onboarding",
  login: "Login",
  signup: "Signup",
  verifyCode: "VerifyCode",
  forgotPassword: "ForgotPassword",
  resetPassword: "ResetPassword",
  completeGoogleProfile: "CompleteGoogleProfile",
} as const;

/** Main app (bottom tabs). */
export const mainRoutes = {
  homeTab: "HomeTab",
  dashboardTab: "DashboardTab",
} as const;
