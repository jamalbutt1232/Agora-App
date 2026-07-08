export const routes = {
  home: "/",
  legal: {
    privacy: "/privacy-policy",
    terms: "/terms-and-conditions",
    contact: "/contact",
  },
  auth: {
    politicianLogin: "/auth/politician-login",
    politicianSignup: "/auth/politician-signup",
    adminLogin: "/auth/admin-login",
  },
  politician: {
    dashboard: "/politician/dashboard",
    premium: "/politician/premium",
    payment: "/politician/payment",
    paymentSuccess: "/politician/payment/success",
    verificationStatus: "/politician/verification-status",
  },
  admin: {
    applications: "/admin/politician-applications",
    applicationDetail: (id: string | number) =>
      `/admin/politician-applications/${id}`,
    consultations: "/admin/consultation-requests",
    consultationDetail: (id: string | number) =>
      `/admin/consultation-requests/${id}`,
    polls: "/admin/poll-requests",
    pollDetail: (id: string | number) => `/admin/poll-requests/${id}`,
    legacyNote: "/admin/legacy",
  },
} as const;
