import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import {
  useFocusEffect,
  useNavigation,
  useRoute,
  type RouteProp,
} from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { PoliticianApplicationStatusView } from "../../components/politician/PoliticianApplicationStatusView";
import { PoliticianRequestCard } from "../../components/politician/PoliticianRequestCard";
import { PoliticianPaymentPanel } from "../../components/politician/PoliticianPaymentPanel";
import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { AuthSelectField } from "../../components/auth/AuthSelectField";
import { AvatarImage } from "../../components/common/AvatarImage";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { resolveFigureGender } from "../../utils/figureGender";
import {
  createPoliticianCheckoutSession,
  completePoliticianCheckoutSession,
  fetchPoliticianPaymentStatus,
  type PoliticianPaymentStatus,
} from "../../services/politicianPaymentService";
import {
  devLogPoliticianPaymentReturn,
  normalizePoliticianPaymentRouteParams,
  paymentReturnKey,
  type PoliticianPaymentReturnParams,
} from "../../services/politicianPaymentReturn";
import {
  clearCheckoutInProgressApplicationId,
  getCheckoutInProgressApplicationId,
  openPoliticianStripeCheckout,
} from "../../utils/politicianPaymentCheckout";
import type {
  PoliticianTerritoryType,
  PoliticianVerificationStatus,
  StoredPoliticianRequest,
} from "../../types/politician";
import {
  fetchMyPoliticianApplications,
  isPoliticianAuthError,
  fetchPoliticianStatus,
  politicianLogin,
  politicianSignup,
  PoliticianApiError,
} from "../../services/politicianService";
import {
  applicationToStored,
  filterOwnPoliticianRequests,
  loadPoliticianRequests,
  loadPoliticianToken,
  savePoliticianRequests,
  savePoliticianToken,
  type PoliticianRequestOwner,
  upsertPoliticianRequest,
} from "../../services/politicianRequestStorage";
import { uploadImageViaPresignedUrl } from "../../services/mediaUploadService";
import { useAuthStore } from "../../store/authStore";
import {
  canSubmitPoliticianApplication,
} from "../../hooks/usePoliticianApplicant";
import {
  politicianFormHasErrors,
  validatePoliticianSignup,
} from "../../utils/politicianValidation";
import {
  pickProfileImageFromLibrary,
  type PickedProfileImage,
} from "../../utils/profileImagePicker";
import type { HomeStackParamList } from "../../navigation/types";

const TERRITORY_TYPES: PoliticianTerritoryType[] = [
  "municipality",
  "province",
  "region",
  "national",
];

const AGORA_CONTACT_EMAIL = "agorapp.info@gmail.com";

function initialRequestEmail(citizenEmail: string | undefined): string {
  const email = (citizenEmail ?? "").trim().toLowerCase();
  if (!email || email === AGORA_CONTACT_EMAIL) return "";
  return email;
}

function statusMessageKey(
  status: PoliticianVerificationStatus,
): string | null {
  switch (status) {
    case "payment_pending":
      return "politicianRequest.msgPaymentPending";
    case "pending_verification":
    case "payment_received":
      return "politicianRequest.msgPendingVerification";
    case "changes_requested":
      return "politicianRequest.msgChangesRequested";
    case "verified":
      return "politicianRequest.msgApproved";
    case "rejected":
      return "politicianRequest.msgRejected";
    default:
      return null;
  }
}

export function PoliticianRequestScreen() {
  const { t } = useTranslation();
  const route = useRoute<RouteProp<HomeStackParamList, "PoliticianRequest">>();
  const navigation = useNavigation();
  const citizenEmail = useAuthStore((s) => s.session?.email?.trim().toLowerCase());
  const citizenUserId = useAuthStore((s) => s.session?.userId);
  const citizenToken = useAuthStore((s) => s.session?.token);

  const [requests, setRequests] = useState<StoredPoliticianRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [paymentByAppId, setPaymentByAppId] = useState<
    Record<number, PoliticianPaymentStatus>
  >({});
  const [paymentLoadingId, setPaymentLoadingId] = useState<number | null>(null);
  const handledPaymentReturnRef = useRef<string | null>(null);
  const processingPaymentReturnRef = useRef(false);
  const paidSuccessAlertShownRef = useRef(false);

  const paymentLabels = useMemo(
    () => ({
      pay: t("politicianRequest.payment.pay"),
      paying: t("politicianRequest.payment.paying"),
      paid: t("politicianRequest.payment.paid"),
      failed: t("politicianRequest.payment.failed"),
      pending: t("politicianRequest.payment.pending"),
      cancelled: t("politicianRequest.payment.cancelled"),
      cancelledTitle: t("politicianRequest.payment.cancelledTitle"),
      successTitle: t("politicianRequest.payment.successTitle"),
      successBody: t("politicianRequest.payment.successBody"),
      unavailable: t("politicianRequest.payment.unavailable"),
      fee: t("politicianRequest.payment.fee"),
      awaitingAdmin: t("politicianRequest.payment.awaitingAdmin"),
    }),
    [t],
  );

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(() => initialRequestEmail(citizenEmail));
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [organization, setOrganization] = useState("");
  const [territoryType, setTerritoryType] =
    useState<PoliticianTerritoryType>("municipality");
  const [territoryLabel, setTerritoryLabel] = useState("");
  const [officialSourceUrl, setOfficialSourceUrl] = useState("");
  const [pendingPhoto, setPendingPhoto] = useState<PickedProfileImage | null>(null);
  const [photoPreviewUri, setPhotoPreviewUri] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  /** form → summary review → submit/pay */
  const [formStep, setFormStep] = useState<"form" | "summary">("form");

  const territoryOptions = useMemo(
    () =>
      TERRITORY_TYPES.map((value) => ({
        value,
        label: t(`politicianRequest.territory.${value}`),
      })),
    [t],
  );

  const canSubmitNewApplication = useMemo(
    () =>
      canSubmitPoliticianApplication(
        requests.map((r) => ({
          ...r,
          id: r.id,
          fullName: r.fullName,
          email: r.email,
          role: r.role,
          organization: r.organization,
          territoryType: r.territoryType,
          territoryLabel: r.territoryLabel,
          status: r.status,
        })),
      ),
    [requests],
  );

  const showPaidSuccessAlert = useCallback(() => {
    if (paidSuccessAlertShownRef.current) {
      return;
    }
    paidSuccessAlertShownRef.current = true;
    appAlert(
      t("politicianRequest.successTitle"),
      t("politicianRequest.submittedSuccessLine"),
    );
  }, [t]);

  useEffect(() => {
    if (!canSubmitNewApplication) {
      setShowForm(false);
    }
  }, [canSubmitNewApplication]);

  async function refreshPaymentAndMaybeConfirmSuccess(applicationId: number) {
    const status = await fetchPoliticianPaymentStatus(applicationId);
    setPaymentByAppId((prev) => ({ ...prev, [applicationId]: status }));
    if (status.paymentStatus === "paid") {
      clearCheckoutInProgressApplicationId();
      await loadList();
      showPaidSuccessAlert();
      return true;
    }
    return false;
  }

  const requestOwner = useCallback(
    async (): Promise<PoliticianRequestOwner> => {
      if (!citizenUserId) return { citizenUserId: null };
      const politicianToken = await loadPoliticianToken(citizenUserId);
      return {
        citizenUserId,
        politicianEmail: politicianToken?.email,
      };
    },
    [citizenUserId],
  );

  const loadPaymentStatus = useCallback(
    async (applicationId: number) => {
      if (!citizenToken) return;
      setPaymentLoadingId(applicationId);
      try {
        const status = await fetchPoliticianPaymentStatus(applicationId);
        setPaymentByAppId((prev) => ({ ...prev, [applicationId]: status }));
      } catch {
        /* keep previous status */
      } finally {
        setPaymentLoadingId((current) =>
          current === applicationId ? null : current,
        );
      }
    },
    [citizenToken],
  );

  const refreshAllPaymentStatuses = useCallback(
    async (list: StoredPoliticianRequest[]) => {
      await Promise.all(list.map((req) => loadPaymentStatus(req.id)));
    },
    [loadPaymentStatus],
  );

  const loadList = useCallback(async () => {
    setError(null);
    try {
      if (!citizenUserId || !citizenToken) {
        setRequests([]);
        return;
      }

      const owner = await requestOwner();
      let list: StoredPoliticianRequest[] = [];

      try {
        const remote = await fetchMyPoliticianApplications();
        list = remote.map((app) => ({
          ...applicationToStored(app),
          isMine: true,
        }));
        await savePoliticianRequests(citizenUserId, list);
      } catch {
        list = filterOwnPoliticianRequests(
          await loadPoliticianRequests(citizenUserId),
          owner,
        );
      }

      const politicianToken = await loadPoliticianToken(citizenUserId);
      if (politicianToken) {
        try {
          const status = await fetchPoliticianStatus(politicianToken.token);
          list = await upsertPoliticianRequest(
            citizenUserId,
            { ...applicationToStored(status), isMine: true },
            owner,
          );
        } catch (e) {
          if (!isPoliticianAuthError(e)) {
            throw e;
          }
        }
      }

      setRequests(
        filterOwnPoliticianRequests(list, owner).map((r) => ({ ...r, isMine: true })),
      );
      await refreshAllPaymentStatuses(
        filterOwnPoliticianRequests(list, owner).map((r) => ({ ...r, isMine: true })),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.tryLater"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [citizenToken, citizenUserId, requestOwner, refreshAllPaymentStatuses, t]);

  const clearPaymentReturnParams = useCallback(() => {
    navigation.setParams({
      paymentSuccess: undefined,
      paymentCancelled: undefined,
      session_id: undefined,
      applicationId: undefined,
      outcome: undefined,
    });
  }, [navigation]);

  const processPaymentReturn = useCallback(
    async (rawParams: PoliticianPaymentReturnParams & { outcome?: string }) => {
      const params = normalizePoliticianPaymentRouteParams(rawParams);
      if (!params) {
        return;
      }

      const key = paymentReturnKey(rawParams);
      if (!key || handledPaymentReturnRef.current === key) {
        return;
      }
      if (processingPaymentReturnRef.current) {
        return;
      }

      processingPaymentReturnRef.current = true;
      handledPaymentReturnRef.current = key;
      devLogPoliticianPaymentReturn("processing payment return on screen", {
        paymentSuccess: params.paymentSuccess,
        paymentCancelled: params.paymentCancelled,
        hasSessionId: Boolean(params.session_id),
      });

      try {
        if (params.paymentCancelled) {
          clearCheckoutInProgressApplicationId();
          appAlert(
            paymentLabels.cancelledTitle,
            paymentLabels.cancelled,
          );
          await loadList();
          return;
        }

        if (params.paymentSuccess) {
          let backendConfirmed = false;

          if (params.session_id && citizenToken) {
            try {
              await completePoliticianCheckoutSession(
                params.session_id,
                params.applicationId,
              );
              backendConfirmed = true;
              devLogPoliticianPaymentReturn("complete-session succeeded");
            } catch (e) {
              devLogPoliticianPaymentReturn("complete-session failed", {
                message: e instanceof Error ? e.message : "unknown",
              });
            }
          }

          await loadList();

          const appId =
            params.applicationId ?? getCheckoutInProgressApplicationId();
          let paid = false;
          if (appId != null) {
            try {
              const status = await fetchPoliticianPaymentStatus(appId);
              setPaymentByAppId((prev) => ({ ...prev, [appId]: status }));
              paid = status.paymentStatus === "paid";
            } catch {
              /* refresh on next focus */
            }
          } else {
            try {
              const status = await fetchPoliticianPaymentStatus();
              paid = status.paymentStatus === "paid";
            } catch {
              /* refresh on next focus */
            }
          }

          clearCheckoutInProgressApplicationId();

          if (backendConfirmed || paid) {
            showPaidSuccessAlert();
          }
        }
      } finally {
        processingPaymentReturnRef.current = false;
        clearPaymentReturnParams();
      }
    },
    [
      citizenToken,
      citizenUserId,
      clearPaymentReturnParams,
      loadList,
      paymentLabels.cancelled,
      paymentLabels.cancelledTitle,
      showPaidSuccessAlert,
    ],
  );

  useEffect(() => {
    void processPaymentReturn(route.params ?? {});
  }, [route.params, processPaymentReturn]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void loadList();
    }, [loadList]),
  );

  useEffect(() => {
    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void loadList();
        const appId = getCheckoutInProgressApplicationId();
        if (appId != null && citizenToken) {
          void refreshPaymentAndMaybeConfirmSuccess(appId).catch(() => {
            /* ignore */
          });
        }
      }
    });
    return () => appStateSub.remove();
  }, [citizenToken, loadList]);

  async function onPay(applicationId: number) {
    if (!citizenToken) return;
    setPayingId(applicationId);
    try {
      const session = await createPoliticianCheckoutSession(applicationId);
      devLogPoliticianPaymentReturn("opening Stripe checkout", {
        hasCheckoutUrl: Boolean(session.checkoutUrl),
        applicationId,
      });
      await openPoliticianStripeCheckout(session.checkoutUrl, applicationId);
    } catch (e) {
      clearCheckoutInProgressApplicationId();
      const msg = e instanceof Error ? e.message : t("common.tryLater");
      if (msg.toLowerCase().includes("already paid")) {
        appAlert(t("politicianRequest.payment.paidTitle"), t("politicianRequest.payment.paid"));
      } else {
        appAlert(t("politicianRequest.payment.unavailable"), msg);
      }
      await loadPaymentStatus(applicationId);
    } finally {
      setPayingId(null);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadList();
  }

  function resetForm() {
    setFullName("");
    setEmail(initialRequestEmail(citizenEmail));
    setPassword("");
    setRole("");
    setOrganization("");
    setTerritoryType("municipality");
    setTerritoryLabel("");
    setOfficialSourceUrl("");
    setPendingPhoto(null);
    setPhotoPreviewUri(null);
    setFieldErrors({});
    setFormStep("form");
  }

  function onContinueToSummary() {
    if (!citizenToken || !citizenUserId) {
      appAlert(t("common.errorTitle"), t("politicianRequest.loginRequired"));
      return;
    }
    if (!canSubmitNewApplication) {
      appAlert(t("politicianRequest.successTitle"), t("politicianRequest.duplicateBlocked"));
      return;
    }

    const payload = {
      fullName,
      email,
      password,
      role,
      organization,
      territoryType,
      territoryLabel,
      officialSourceUrl: officialSourceUrl.trim() || undefined,
    };
    const errors = validatePoliticianSignup(payload);
    if (politicianFormHasErrors(errors)) {
      const mapped: Record<string, string> = {};
      for (const [key, code] of Object.entries(errors)) {
        if (code) {
          mapped[key] = t(`politicianRequest.errors.${key}.${code}`);
        }
      }
      setFieldErrors(mapped);
      return;
    }
    setFieldErrors({});
    setFormStep("summary");
  }

  async function onPickPhoto() {
    try {
      const picked = await pickProfileImageFromLibrary();
      if (!picked) return;
      setPhotoPreviewUri(picked.previewUri);
      setPendingPhoto(picked);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.toLowerCase().includes("permission")) {
        appAlert(t("common.errorTitle"), t("editProfile.photoPermissionDenied"));
        return;
      }
      appAlert(t("common.errorTitle"), msg || t("editProfile.photoPickError"));
    }
  }

  async function onSubmit() {
    if (!citizenToken || !citizenUserId) {
      appAlert(t("common.errorTitle"), t("politicianRequest.loginRequired"));
      return;
    }
    if (!canSubmitNewApplication) {
      appAlert(t("politicianRequest.successTitle"), t("politicianRequest.duplicateBlocked"));
      return;
    }

    const payload = {
      fullName,
      email,
      password,
      role,
      organization,
      territoryType,
      territoryLabel,
      officialSourceUrl: officialSourceUrl.trim() || undefined,
    };
    const errors = validatePoliticianSignup(payload);
    if (politicianFormHasErrors(errors)) {
      const mapped: Record<string, string> = {};
      for (const [key, code] of Object.entries(errors)) {
        if (code) {
          mapped[key] = t(`politicianRequest.errors.${key}.${code}`);
        }
      }
      setFieldErrors(mapped);
      setFormStep("form");
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    try {
      let pictureUrl: string | undefined;
      if (pendingPhoto) {
        pictureUrl = await uploadImageViaPresignedUrl({
          localUri: pendingPhoto.previewUri,
          fileName: pendingPhoto.fileName,
          fileType: pendingPhoto.mimeType,
          folder: "politicians",
        });
      }

      const result = await politicianSignup({ ...payload, pictureUrl }, citizenToken);
      const login = await politicianLogin(email.trim(), password);
      await savePoliticianToken(citizenUserId, login.token, login.email);
      let stored: StoredPoliticianRequest = {
        id: result.applicationId,
        fullName: payload.fullName.trim(),
        email: payload.email.trim().toLowerCase(),
        role: payload.role.trim(),
        organization: payload.organization.trim(),
        territoryType: payload.territoryType,
        territoryLabel: payload.territoryLabel.trim(),
        officialSourceUrl: payload.officialSourceUrl ?? null,
        status: login.status,
        linkedUserId: Number(citizenUserId),
        submittedAt: new Date().toISOString(),
      };
      try {
        const status = await fetchPoliticianStatus(login.token);
        stored = applicationToStored(status);
      } catch {
        /* keep login status */
      }
      const owner = await requestOwner();
      const list = filterOwnPoliticianRequests(
        await upsertPoliticianRequest(
          citizenUserId,
          { ...stored, isMine: true },
          owner,
        ),
        owner,
      ).map((r) => ({ ...r, isMine: true }));
      setRequests(list);
      setShowForm(false);
      resetForm();
      await loadPaymentStatus(result.applicationId);

      const session = await createPoliticianCheckoutSession(result.applicationId);
      await openPoliticianStripeCheckout(session.checkoutUrl, result.applicationId);
    } catch (e) {
      if (
        e instanceof PoliticianApiError &&
        e.status === 409 &&
        (e.message.includes("already been submitted") ||
          e.message.includes("already registered"))
      ) {
        appAlert(t("politicianRequest.successTitle"), t("politicianRequest.duplicateBlocked"));
        setShowForm(false);
        await loadList();
        return;
      }
      const msg = e instanceof Error ? e.message : t("common.tryLater");
      appAlert(t("common.errorTitle"), msg);
    } finally {
      setSubmitting(false);
    }
  }

  const myApplication = useMemo(
    () => requests.find((req) => req.isMine) ?? null,
    [requests],
  );

  const showStatusView = myApplication != null && !showForm;

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {!showStatusView ? (
        <View className="mx-5 mt-4">
          <Text className="text-[15px] leading-[22px]" style={{ color: APP_INK_MUTED }}>
            {t("politicianRequest.introShort")}
          </Text>
          <Text
            className="mt-3 text-[14px] leading-[21px]"
            style={{ color: APP_INK_MUTED }}
          >
            {t("politicianRequest.feeIntro")}
          </Text>
          <Text
            className="mt-3 text-[13px] leading-[20px]"
            style={{ color: APP_INK_MUTED }}
          >
            {t("politicianRequest.reconfirmNotice")}
          </Text>

          <View className="mt-4 flex-row flex-wrap gap-2">
            {canSubmitNewApplication ? (
              <Pressable
                onPress={() => {
                  setShowForm((v) => !v);
                  setFormStep("form");
                }}
                className="flex-row items-center rounded-full px-4 py-2 active:opacity-90"
                style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
              >
                <MaterialIcons name="person-add" size={18} color="#fff" />
                <Text className="ml-2 font-button text-sm text-white">
                  {showForm
                    ? t("politicianRequest.hideForm")
                    : t("politicianRequest.submitCta")}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {showStatusView && myApplication ? (
        <PoliticianApplicationStatusView
          request={myApplication}
          paymentStatus={paymentByAppId[myApplication.id]}
          paymentLoading={paymentLoadingId === myApplication.id}
          paying={payingId === myApplication.id}
          onPay={() => void onPay(myApplication.id)}
          paymentLabels={paymentLabels}
          onResubmit={() => setShowForm(true)}
          showRefresh={myApplication.status !== "verified"}
          onRefresh={() => void onRefresh()}
          refreshing={refreshing}
        />
      ) : null}

      {showForm && formStep === "summary" ? (
        <View className="mx-5 mt-4 p-4" style={APP_CARD_SHELL}>
          <Text className="mb-3 font-heading text-lg" style={{ color: APP_PRIMARY }}>
            {t("politicianRequest.summaryTitle")}
          </Text>
          {(
            [
              ["fullName", fullName],
              ["email", email],
              ["role", role],
              ["organization", organization],
              ["territoryType", t(`politicianRequest.territory.${territoryType}`)],
              ["territoryLabel", territoryLabel],
              ["officialSourceUrl", officialSourceUrl || "—"],
            ] as const
          ).map(([key, value]) => (
            <View key={key} className="mb-2 border-b border-neutral-100 pb-2">
              <Text className="text-xs text-neutral-500">
                {t(`politicianRequest.fields.${key}`)}
              </Text>
              <Text className="mt-0.5 text-[15px] text-neutral-900">{value}</Text>
            </View>
          ))}
          <Text
            className="mt-3 text-center font-heading text-[16px]"
            style={{ color: APP_PRIMARY }}
          >
            {t("politicianRequest.summaryAmount")}
          </Text>
          <Text className="mt-2 text-center text-sm" style={{ color: APP_INK_MUTED }}>
            {t("politicianRequest.oneTimePaymentNote")}
          </Text>
          <View className="mt-4 gap-2">
            <PrimaryCta
              label={t("politicianRequest.summaryConfirmCta")}
              onPress={() => void onSubmit()}
              loading={submitting}
              disabled={submitting}
            />
            <PrimaryCta
              label={t("politicianRequest.summaryEditCta")}
              onPress={() => setFormStep("form")}
              variant="outline"
              disabled={submitting}
            />
          </View>
        </View>
      ) : null}

      {showForm && formStep === "form" ? (
        <View className="mx-5 mt-4 p-4" style={APP_CARD_SHELL}>
          <Text className="mb-3 font-heading text-lg" style={{ color: APP_PRIMARY }}>
            {t("politicianRequest.formTitle")}
          </Text>

          <View className="mb-4 items-center">
            <AvatarImage
              uri={photoPreviewUri}
              size={88}
              gender={resolveFigureGender({
                name: fullName,
                designation: role,
              })}
              iconSize={36}
              style={{
                borderWidth: 2,
                borderColor: `${APP_PRIMARY}22`,
              }}
            />
            <Pressable
              onPress={() => void onPickPhoto()}
              disabled={submitting}
              className="mt-3 rounded-full px-4 py-2 active:opacity-90"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <Text className="font-button text-sm" style={{ color: APP_PRIMARY }}>
                {photoPreviewUri
                  ? t("politicianRequest.changePhoto")
                  : t("politicianRequest.addPhoto")}
              </Text>
            </Pressable>
            <Text
              className="mt-2 text-center text-xs"
              style={{ color: APP_INK_MUTED }}
            >
              {t("politicianRequest.photoHint")}
            </Text>
          </View>

          {(
            [
              ["fullName", fullName, setFullName, "default", undefined],
              [
                "email",
                email,
                setEmail,
                "email-address",
                t("politicianRequest.emailPlaceholder"),
              ],
              ["password", password, setPassword, "password", undefined],
              [
                "role",
                role,
                setRole,
                "default",
                t("politicianRequest.rolePlaceholder"),
              ],
              ["organization", organization, setOrganization, "default", undefined],
              ["territoryLabel", territoryLabel, setTerritoryLabel, "default", undefined],
              ["officialSourceUrl", officialSourceUrl, setOfficialSourceUrl, "url", undefined],
            ] as const
          ).map(([key, value, setter, keyboard, placeholder]) => (
            <View key={key} className="mb-3">
              <Text className="mb-1.5 text-sm font-medium text-neutral-500">
                {t(`politicianRequest.fields.${key}`)}
              </Text>
              <AuthFieldShell hasError={Boolean(fieldErrors[key])}>
                <TextInput
                  value={value}
                  onChangeText={setter}
                  onBlur={
                    key === "email"
                      ? () => setEmail((prev) => prev.trim().toLowerCase())
                      : undefined
                  }
                  secureTextEntry={key === "password"}
                  keyboardType={
                    keyboard === "email-address"
                      ? "email-address"
                      : keyboard === "url"
                        ? "url"
                        : "default"
                  }
                  autoCapitalize={key === "email" ? "none" : "words"}
                  autoCorrect={key === "email" ? false : undefined}
                  placeholder={placeholder}
                  placeholderTextColor="#9ca3af"
                  className="px-4 py-3.5 text-base text-neutral-900"
                />
              </AuthFieldShell>
              {fieldErrors[key] ? (
                <Text className="mt-1 text-sm text-red-600">{fieldErrors[key]}</Text>
              ) : null}
              {key === "email" ? (
                <Text className="mt-1.5 text-xs leading-4 text-neutral-500">
                  {t("politicianRequest.emailHint")}
                </Text>
              ) : null}
              {key === "password" ? (
                <Text className="mt-1.5 text-xs leading-4 text-neutral-500">
                  {t("politicianRequest.passwordHint")}
                </Text>
              ) : null}
            </View>
          ))}

          <View className="mb-3">
            <Text className="mb-1.5 text-sm font-medium text-neutral-500">
              {t("politicianRequest.fields.territoryType")}
            </Text>
            <AuthSelectField
              options={territoryOptions}
              value={territoryType}
              onChange={(v) => setTerritoryType(v as PoliticianTerritoryType)}
              modalTitle={t("politicianRequest.fields.territoryType")}
            />
          </View>

          <Text className="mb-3 text-center text-sm font-semibold" style={{ color: APP_PRIMARY }}>
            {t("politicianRequest.oneTimePaymentNote")}
          </Text>

          <PrimaryCta
            label={t("politicianRequest.summaryConfirmCta")}
            onPress={onContinueToSummary}
            disabled={submitting}
          />
        </View>
      ) : null}

      {!showStatusView && !showForm ? (
        <View className="mx-5 mt-5">
          {loading ? (
            <ActivityIndicator color={APP_PRIMARY} style={{ marginTop: 24 }} />
          ) : error ? (
            <View className="p-4" style={APP_CARD_SHELL}>
              <Text className="text-center text-red-700">{error}</Text>
            </View>
          ) : requests.length === 0 ? (
            <View className="items-center p-6" style={APP_CARD_SHELL}>
              <MaterialIcons name="inbox" size={40} color={APP_PRIMARY} />
              <Text
                className="mt-3 text-center text-base"
                style={{ color: APP_INK_MUTED }}
              >
                {t("politicianRequest.empty")}
              </Text>
            </View>
          ) : (
            requests.map((req) => {
              const msgKey = statusMessageKey(req.status);
              return (
                <View key={`${req.id}-${req.email}`}>
                  <PoliticianRequestCard
                    request={req}
                    statusLabel={t(`politicianRequest.status.${req.status}`)}
                    territoryLabel={t(`politicianRequest.territory.${req.territoryType}`)}
                    submittedLabel={t("politicianRequest.submitted")}
                    yoursLabel={t("politicianRequest.yours")}
                    message={msgKey ? t(msgKey) : undefined}
                  />
                  {req.isMine ? (
                    <PoliticianPaymentPanel
                      paymentStatus={paymentByAppId[req.id]}
                      loading={paymentLoadingId === req.id}
                      paying={payingId === req.id}
                      onPay={() => void onPay(req.id)}
                      labels={paymentLabels}
                    />
                  ) : null}
                </View>
              );
            })
          )}
        </View>
      ) : null}
    </ScrollView>
  );
}
