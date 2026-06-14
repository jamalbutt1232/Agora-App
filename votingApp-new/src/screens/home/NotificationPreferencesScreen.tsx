import { MaterialIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";

import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences,
} from "../../services/notificationService";
import { updatePrivacyPreferences } from "../../services/privacyService";
import {
  registerPushNotificationsAfterLogin,
  requestNotificationPermission,
} from "../../hooks/usePushNotifications";
import { appAlert } from "../../utils/appAlert";
import { resolveNetworkAlertMessage } from "../../utils/errorHandler";
import { isRemotePushSupported } from "../../utils/pushEnvironment";

export function NotificationPreferencesScreen() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pushGranted, setPushGranted] = useState<boolean | null>(null);
  const [expoGoLimited, setExpoGoLimited] = useState(false);
  const [enablingPush, setEnablingPush] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const permission = await requestNotificationPermission();
        if (active) {
          setPushGranted(permission.granted);
          setExpoGoLimited(permission.expoGoLimited);
        }
        if (permission.canRegisterToken) {
          await registerPushNotificationsAfterLogin({ force: true });
        }
        const p = await fetchNotificationPreferences();
        if (active) {
          setPrefs(p);
          setMarketingConsent(Boolean(p.notificationsConsent));
        }
      } catch (e) {
        if (active) {
          appAlert(
            t("common.errorTitle"),
            resolveNetworkAlertMessage(e) ?? t("common.tryLater"),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [t]);

  async function enablePushNotifications() {
    setEnablingPush(true);
    try {
      const permission = await requestNotificationPermission();
      setPushGranted(permission.granted);
      setExpoGoLimited(permission.expoGoLimited);
      if (permission.canRegisterToken) {
        await registerPushNotificationsAfterLogin({ force: true });
        appAlert(t("common.success"), t("notifications.pushEnabledSuccess"));
      } else if (permission.expoGoLimited) {
        appAlert(t("common.errorTitle"), t("notifications.expoGoHint"));
      } else if (!permission.granted) {
        appAlert(t("common.errorTitle"), t("notifications.permissionDenied"));
      }
    } catch (e) {
      appAlert(
        t("common.errorTitle"),
        resolveNetworkAlertMessage(e) ?? t("common.tryLater"),
      );
    } finally {
      setEnablingPush(false);
    }
  }

  async function save() {
    if (!prefs) return;
    setSaving(true);
    try {
      const updated = await updateNotificationPreferences(prefs);
      setPrefs(updated);
      await updatePrivacyPreferences({ notificationsConsent: marketingConsent });
      appAlert(t("common.success"), t("notifications.saved"));
    } catch (e) {
      appAlert(
        t("common.errorTitle"),
        resolveNetworkAlertMessage(e) ?? t("common.tryLater"),
      );
    } finally {
      setSaving(false);
    }
  }

  function toggle(key: keyof NotificationPreferences, value: boolean) {
    setPrefs((p) => (p ? { ...p, [key]: value } : p));
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: APP_CANVAS }}>
        <ActivityIndicator color={APP_PRIMARY} />
      </View>
    );
  }

  if (!prefs) {
    return (
      <View className="flex-1 items-center justify-center px-6" style={{ backgroundColor: APP_CANVAS }}>
        <Text className="text-center text-sm" style={{ color: APP_INK_MUTED }}>
          {t("notifications.loadFailed")}
        </Text>
      </View>
    );
  }

  const rows: { key: keyof NotificationPreferences; label: string }[] = [
    { key: "pushEnabled", label: t("notifications.pushEnabled") },
    { key: "consultationAlerts", label: t("notifications.consultationAlerts") },
    { key: "voteRenewalReminders", label: t("notifications.voteRenewalReminders") },
    { key: "resultsAlerts", label: t("notifications.resultsAlerts") },
  ];

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
    >
      <Text className="mb-4 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
        {t("notifications.intro")}
      </Text>

      {expoGoLimited ? (
        <View
          className="mb-4 rounded-[12px] px-4 py-3"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <Text className="text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("notifications.expoGoHint")}
          </Text>
        </View>
      ) : pushGranted === false ? (
        <Pressable
          onPress={() => void enablePushNotifications()}
          disabled={enablingPush}
          className="mb-4 flex-row items-center justify-center gap-2 rounded-[12px] px-4 py-3 active:opacity-90"
          style={{ backgroundColor: APP_PRIMARY, opacity: enablingPush ? 0.7 : 1 }}
        >
          {enablingPush ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <MaterialIcons name="notifications-active" size={20} color="#fff" />
              <Text className="text-sm font-medium text-white">
                {t("notifications.enablePush")}
              </Text>
            </>
          )}
        </Pressable>
      ) : null}

      <View style={APP_CARD_SHELL}>
        {rows.map((row) => (
          <View
            key={row.key}
            className="flex-row items-center justify-between border-b px-4 py-3"
            style={{ borderColor: `${APP_PRIMARY}12` }}
          >
            <Text className="mr-3 flex-1 text-sm text-neutral-900">{row.label}</Text>
            <Switch
              value={prefs[row.key]}
              onValueChange={(v) => toggle(row.key, v)}
              trackColor={{ true: APP_PRIMARY, false: "#d1d5db" }}
            />
          </View>
        ))}
        <View className="flex-row items-center justify-between px-4 py-3">
          <Text className="mr-3 flex-1 text-sm text-neutral-900">
            {t("signup.consentNotifications")}
          </Text>
          <Switch
            value={marketingConsent}
            onValueChange={setMarketingConsent}
            trackColor={{ true: APP_PRIMARY, false: "#d1d5db" }}
          />
        </View>
      </View>

      <Pressable
        onPress={() => void save()}
        disabled={saving}
        className="mt-6 flex-row items-center justify-center gap-2 rounded-[12px] py-3.5 active:opacity-90"
        style={{ backgroundColor: APP_PRIMARY, opacity: saving ? 0.7 : 1 }}
      >
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <MaterialIcons name="save" size={20} color="#fff" />
            <Text className="text-base font-medium text-white">{t("notifications.save")}</Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}
