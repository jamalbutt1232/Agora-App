import type { ReactNode } from "react";
import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Share, Text, View } from "react-native";

import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import type { DataExportBallotItem, DataExportBundle } from "../../services/privacyService";
import { appAlert } from "../../utils/appAlert";

type Props = NativeStackScreenProps<HomeStackParamList, "DataExport">;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mx-5 mb-4 overflow-hidden" style={APP_CARD_SHELL}>
      <View className="px-4 py-3" style={{ backgroundColor: APP_SURFACE_LAVENDER }}>
        <Text className="font-heading text-base" style={{ color: APP_PRIMARY }}>
          {title}
        </Text>
      </View>
      <View className="gap-2 px-4 py-4">{children}</View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row gap-3 py-1">
      <Text className="w-32 shrink-0 text-sm font-medium" style={{ color: APP_INK_MUTED }}>
        {label}
      </Text>
      <Text className="min-w-0 flex-1 text-sm text-neutral-900">{value}</Text>
    </View>
  );
}

function ballotStatusLabel(status: string, t: (key: string) => string): string {
  const key = `dataExport.status.${status}`;
  const translated = t(key);
  return translated === key ? status : translated;
}

function BallotList({
  items,
  emptyLabel,
  t,
}: {
  items: DataExportBallotItem[];
  emptyLabel: string;
  t: (key: string, opts?: Record<string, unknown>) => string;
}) {
  if (items.length === 0) {
    return (
      <Text className="text-sm" style={{ color: APP_INK_MUTED }}>
        {emptyLabel}
      </Text>
    );
  }
  return (
    <>
      {items.map((item) => (
        <View
          key={item.id}
          className="mb-2 rounded-[10px] px-3 py-2"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <Text className="text-sm font-medium text-neutral-900">{item.title || "—"}</Text>
          <Text className="mt-1 text-xs" style={{ color: APP_INK_MUTED }}>
            {t("dataExport.statusLabel")}: {ballotStatusLabel(item.status, t)}
            {item.isLive ? ` · ${t("dataExport.live")}` : ""}
          </Text>
          {item.votesReceived?.totalVotes != null ? (
            <Text className="mt-0.5 text-xs" style={{ color: APP_INK_MUTED }}>
              {t("dataExport.votesReceived", { count: item.votesReceived.totalVotes })}
            </Text>
          ) : null}
        </View>
      ))}
    </>
  );
}

function buildShareSummary(bundle: DataExportBundle, t: (key: string) => string): string {
  const lines = [
    t("dataExport.shareTitle"),
    "",
    `${t("dataExport.exportedAt")}: ${bundle.exportedAt ?? "—"}`,
    `${t("profile.email")}: ${bundle.account?.email ?? "—"}`,
    `${t("dataExport.politicianSection")}: ${bundle.politicianProfile?.fullName ?? "—"}`,
    `${t("dataExport.role")}: ${bundle.politicianProfile?.role ?? "—"}`,
    "",
    t("dataExport.summarySection"),
    `- ${t("dataExport.consultationsSubmitted", { count: bundle.activitySummary?.consultationsSubmitted ?? 0 })}`,
    `- ${t("dataExport.pollsSubmitted", { count: bundle.activitySummary?.pollsSubmitted ?? 0 })}`,
    `- ${t("dataExport.totalVotesReceived", {
      count:
        (bundle.activitySummary?.totalVotesOnConsultations ?? 0) +
        (bundle.activitySummary?.totalVotesOnPolls ?? 0),
    })}`,
    "",
    t("dataExport.shareJsonHint"),
  ];
  return lines.join("\n");
}

export function DataExportScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const bundle = route.params.bundle;

  async function onShare() {
    try {
      const summary = buildShareSummary(bundle, t);
      const json = JSON.stringify(bundle, null, 2);
      await Share.share({
        message: `${summary}\n\n--- JSON ---\n\n${json}`,
        title: t("dataExport.shareTitle"),
      });
    } catch {
      appAlert(t("common.errorTitle"), t("dataExport.shareFailed"));
    }
  }

  const summary = bundle.activitySummary ?? {};

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
    >
      <Text className="mx-5 mb-4 text-center text-sm leading-5" style={{ color: APP_INK_MUTED }}>
        {t("dataExport.introPolitician")}
      </Text>

      <Section title={t("dataExport.profileSection")}>
        <Row label={t("profile.email")} value={String(bundle.account?.email ?? "—")} />
        <Row
          label={t("dataExport.displayName")}
          value={String(bundle.account?.displayName ?? "—")}
        />
        <Row label={t("dataExport.exportedAt")} value={String(bundle.exportedAt ?? "—")} />
      </Section>

      <Section title={t("dataExport.politicianSection")}>
        <Row
          label={t("dataExport.fullName")}
          value={String(bundle.politicianProfile?.fullName ?? "—")}
        />
        <Row label={t("dataExport.role")} value={String(bundle.politicianProfile?.role ?? "—")} />
        <Row
          label={t("dataExport.organization")}
          value={String(bundle.politicianProfile?.organization ?? "—")}
        />
        <Row
          label={t("dataExport.verificationStatus")}
          value={ballotStatusLabel(
            String(bundle.politicianProfile?.verificationStatus ?? "—"),
            t,
          )}
        />
      </Section>

      <Section title={t("dataExport.summarySection")}>
        <Row
          label={t("dataExport.consultationsSubmitted", {
            count: summary.consultationsSubmitted ?? 0,
          })}
          value={String(summary.consultationsSubmitted ?? 0)}
        />
        <Row
          label={t("dataExport.pollsSubmitted", { count: summary.pollsSubmitted ?? 0 })}
          value={String(summary.pollsSubmitted ?? 0)}
        />
        <Row
          label={t("dataExport.totalVotesReceived", {
            count:
              (summary.totalVotesOnConsultations ?? 0) + (summary.totalVotesOnPolls ?? 0),
          })}
          value={String(
            (summary.totalVotesOnConsultations ?? 0) + (summary.totalVotesOnPolls ?? 0),
          )}
        />
      </Section>

      <Section
        title={t("dataExport.submittedConsultations", {
          count: bundle.submittedConsultations?.length ?? 0,
        })}
      >
        <BallotList
          items={bundle.submittedConsultations ?? []}
          emptyLabel={t("dataExport.none")}
          t={t}
        />
      </Section>

      <Section
        title={t("dataExport.submittedPolls", { count: bundle.submittedPolls?.length ?? 0 })}
      >
        <BallotList items={bundle.submittedPolls ?? []} emptyLabel={t("dataExport.none")} t={t} />
      </Section>

      <View className="mx-5 mt-2 gap-3">
        <Pressable
          onPress={() => void onShare()}
          className="flex-row items-center justify-center gap-2 rounded-[12px] py-3.5 active:opacity-90"
          style={{ backgroundColor: APP_PRIMARY }}
        >
          <MaterialIcons name="ios-share" size={20} color="#fff" />
          <Text className="text-base font-medium text-white">{t("dataExport.shareExport")}</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.goBack()}
          className="items-center rounded-[12px] border py-3 active:opacity-90"
          style={{ borderColor: `${APP_PRIMARY}40` }}
        >
          <Text className="text-base font-medium" style={{ color: APP_PRIMARY }}>
            {t("common.ok")}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
