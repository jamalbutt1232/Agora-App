/** Backend path segments (relative to `appConfig.apiBaseUrl`). */
export const apiRoutes = {
  auth: {
    login: "/auth/login",
    signup: "/auth/signup",
    verify: "/auth/verify",
    requestReset: "/auth/requestReset",
    resetPassword: "/auth/resetPassword",
    /** Public: `province` table (no JWT). */
    provinces: "/auth/provinces",
    /** Public: `city` rows for one province (no JWT). */
    cities: "/auth/cities",
    /** Public: one city + province name (no JWT). */
    cityById: "/auth/cityById",
    google: "/auth/google",
    completeGoogleProfile: "/auth/completeGoogleProfile",
  },
  media: {
    presignedUpload: "/media/presigned-upload",
  },
  politician: {
    signup: "/politician/signup",
    login: "/politician/login",
    me: "/politician/me",
    status: "/politician/status",
    /** TODO(Stripe): checkout placeholder — not implemented on mobile. */
    paymentCheckout: "/politician/payment/checkout",
  },
  user: {
    getDbStats: "/user/getDBstats",
    getPublicFigures: "/user/getPublicFigures",
    getPublicFigure: "/user/getPublicFigure",
    voteOnPublicFigure: "/user/voteOnPublicFigure",
    getPublicFigureVotes: "/user/getPublicFigureVotes",
    getPublicFigureTrend: "/user/getPublicFigureTrend",
    likesDislikesRanking: "/user/likesDislikesRanking",
    getAllQuestions: "/user/getAllQuestions",
    getQuestionByCity: "/user/getQuestionByCity",
    voteOnQuestion: "/user/voteOnQuestion",
    getQuestionVotes: "/user/getQuestionVotes",
    questionsInCityCount: "/user/questionsInCityCount",
    changeDetails: "/user/changeDetails",
    getSurveys: "/user/getSurveys",
    getSurveyResults: "/user/getSurveyResults",
    voteOnSurvey: "/user/voteOnSurvey",
    politicianApplications: "/user/politician-applications",
  },
} as const;
