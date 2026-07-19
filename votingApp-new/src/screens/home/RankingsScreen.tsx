import { MaterialIcons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AvatarImage } from "../../components/common/AvatarImage";
import { DetailScreenLayout } from "../../components/ui/DetailScreenLayout";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { StateCard } from "../../components/ui/StateCard";
import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";
import {
  useRankingsQuery,
  type RankingFigureRow,
} from "../../services/rankingService";
import { resolveFigureGender } from "../../utils/figureGender";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

/** Fixed card height so likes/dislikes columns align; overflow clipped so names don't overlap. */
const RANKING_CARD_HEIGHT = 200;
const COLUMN_HEADER_HEIGHT = 44;

type RankingCardProps = {
  row: RankingFigureRow;
  rank?: number;
  countLabel?: string;
  countColor?: string;
  columnWidth: number;
  onPress: () => void;
};

function RankingCard({
  row,
  rank,
  countLabel,
  countColor = APP_PRIMARY,
  columnWidth,
  onPress,
}: RankingCardProps) {
  return (
    <Pressable
      onPress={onPress}
      className="mb-3 items-center overflow-hidden px-1 py-2 active:opacity-90"
      style={[
        APP_CARD_SHELL,
        {
          height: RANKING_CARD_HEIGHT,
          width: columnWidth,
          zIndex: 0,
          elevation: 2,
        },
      ]}
    >
      {rank != null ? (
        <View
          className="mb-2 mt-1 h-7 min-w-[28px] items-center justify-center rounded-full px-2"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <Text className="text-xs font-heading" style={{ color: APP_PRIMARY }}>
            #{rank}
          </Text>
        </View>
      ) : (
        <View className="mb-2 mt-1 h-7" />
      )}
      <AvatarImage
        uri={row.picture}
        size={Math.min(72, columnWidth - 40)}
        gender={resolveFigureGender({
          gender: (row as { gender?: string | null }).gender,
          name: row.PFname,
          designation: row.designation,
        })}
        style={{
          borderWidth: 2,
          borderColor: `${APP_PRIMARY}22`,
        }}
      />
      <View className="mt-2 h-[20px] justify-center px-2">
        {countLabel ? (
          <Text
            className="text-center text-xs font-semibold"
            style={{ color: countColor }}
            numberOfLines={1}
          >
            {countLabel}
          </Text>
        ) : (
          <Text className="text-center text-xs" style={{ color: APP_INK_MUTED }}>
            —
          </Text>
        )}
      </View>
      <Text
        className="mt-1 px-2 text-center font-heading text-[14px] leading-5 text-neutral-900"
        numberOfLines={2}
        style={{ maxHeight: 40 }}
      >
        {row.PFname}
      </Text>
    </Pressable>
  );
}

type ColumnProps = {
  title: string;
  icon: "thumb-up" | "thumb-down";
  iconColor: string;
  countLabel: (row: RankingFigureRow) => string;
  rows: RankingFigureRow[];
  columnWidth: number;
  onPressRow: (row: RankingFigureRow) => void;
};

function RankingColumnBody({
  iconColor,
  countLabel,
  rows,
  columnWidth,
  onPressRow,
}: Omit<ColumnProps, "title" | "icon"> & { iconColor: string }) {
  const { t } = useTranslation();

  return (
    <View style={{ width: columnWidth }}>
      {rows.length === 0 ? (
        <Text
          className="px-2 text-center text-sm leading-5"
          style={{ color: APP_INK_MUTED, minHeight: RANKING_CARD_HEIGHT }}
        >
          {t("rankings.emptyColumn")}
        </Text>
      ) : (
        rows.map((row, index) => (
          <RankingCard
            key={row.figureID}
            row={row}
            rank={index + 1}
            countLabel={countLabel(row)}
            countColor={iconColor}
            columnWidth={columnWidth}
            onPress={() => onPressRow(row)}
          />
        ))
      )}
    </View>
  );
}

function NoVotesSection({
  rows,
  columnWidth,
  onPressRow,
}: {
  rows: RankingFigureRow[];
  columnWidth: number;
  onPressRow: (row: RankingFigureRow) => void;
}) {
  const { t } = useTranslation();

  return (
    <View className="mt-6">
      <View className="mb-3 flex-row items-center gap-2">
        <MaterialIcons name="hourglass-empty" size={20} color={APP_INK_MUTED} />
        <Text className="font-heading text-[17px]" style={{ color: APP_INK_MUTED }}>
          {t("rankings.noVotesSection")}
        </Text>
      </View>
      {rows.length === 0 ? (
        <View className="items-center p-5" style={APP_CARD_SHELL}>
          <Text className="text-center text-sm leading-5" style={{ color: APP_INK_MUTED }}>
            {t("rankings.noVotesEmpty")}
          </Text>
        </View>
      ) : (
        <View className="flex-row flex-wrap" style={{ gap: 12 }}>
          {rows.map((row) => (
            <RankingCard
              key={row.figureID}
              row={row}
              columnWidth={columnWidth}
              onPress={() => onPressRow(row)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export function RankingsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const qc = useQueryClient();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const rankingsQ = useRankingsQuery();

  useFocusEffect(
    useCallback(() => {
      const state = qc.getQueryState(rankingsQ.queryKey);
      if (state?.isInvalidated) {
        void rankingsQ.refetch();
      }
    }, [qc, rankingsQ]),
  );

  const gutter = 12;
  const columnWidth = Math.max(150, (width - 32 - gutter) / 2);

  const { likes, dislikes, noVotes } = useMemo(() => {
    const rawLikes = rankingsQ.data?.likes ?? [];
    const rawDislikes = rankingsQ.data?.dislikes ?? [];
    const rawNoVotes = rankingsQ.data?.noVotes ?? [];

    const likesFiltered = rawLikes
      .filter((row) => (row.likes ?? 0) > 0)
      .sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));

    const dislikesFiltered = rawDislikes
      .filter((row) => (row.dislikes ?? 0) > 0)
      .sort((a, b) => (b.dislikes ?? 0) - (a.dislikes ?? 0));

    const noVotesFiltered = rawNoVotes
      .filter(
        (row) =>
          (row.likes ?? 0) === 0 &&
          (row.dislikes ?? 0) === 0 &&
          (row.totalVotes ?? 0) === 0,
      )
      .sort((a, b) => a.PFname.localeCompare(b.PFname));

    return {
      likes: likesFiltered,
      dislikes: dislikesFiltered,
      noVotes: noVotesFiltered,
    };
  }, [rankingsQ.data]);

  function openFigure(row: RankingFigureRow) {
    navigation.navigate("PublicFigureDetail", {
      figureId: row.figureID,
      name: row.PFname,
      designation: row.designation ?? undefined,
    });
  }

  if (rankingsQ.isPending) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color={APP_PRIMARY} />
      </View>
    );
  }

  if (rankingsQ.isError) {
    return (
      <DetailScreenLayout paddingBottom={36}>
        <StateCard
          icon="error-outline"
          title={t("common.errorTitle")}
          message={
            rankingsQ.error instanceof Error
              ? rankingsQ.error.message
              : t("common.tryLater")
          }
        />
        <View className="mt-4">
          <PrimaryCta label={t("common.retry")} onPress={() => void rankingsQ.refetch()} />
        </View>
      </DetailScreenLayout>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: APP_CANVAS }}>
      {/* Intro + sticky column headers sit outside the scroll so they never cover cards. */}
      <View className="px-4 pt-4" style={{ backgroundColor: APP_CANVAS, zIndex: 2 }}>
        <Text className="mb-1 font-heading text-[22px]" style={{ color: APP_PRIMARY }}>
          {t("rankings.title")}
        </Text>
        <Text className="mb-3 text-[15px] leading-6" style={{ color: APP_INK_MUTED }}>
          {t("rankings.intro")}
        </Text>
        <View
          className="flex-row border-b pb-2"
          style={{
            gap: gutter,
            borderBottomColor: `${APP_PRIMARY}22`,
            minHeight: COLUMN_HEADER_HEIGHT,
            backgroundColor: APP_CANVAS,
          }}
        >
          <View
            className="flex-row items-center justify-center gap-2"
            style={{ width: columnWidth }}
          >
            <MaterialIcons name="thumb-up" size={20} color={APP_PRIMARY} />
            <Text className="font-heading text-[17px]" style={{ color: APP_PRIMARY }}>
              {t("rankings.likesColumn")}
            </Text>
          </View>
          <View
            className="flex-row items-center justify-center gap-2"
            style={{ width: columnWidth }}
          >
            <MaterialIcons name="thumb-down" size={20} color="#b91c1c" />
            <Text className="font-heading text-[17px]" style={{ color: "#b91c1c" }}>
              {t("rankings.dislikesColumn")}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: 12,
          paddingBottom: 36 + Math.max(insets.bottom, 0),
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-4">
          <View className="flex-row" style={{ gap: gutter }}>
            <RankingColumnBody
              iconColor={APP_PRIMARY}
              countLabel={(row) =>
                t("rankings.likesCount", { count: row.likes ?? 0 })
              }
              rows={likes}
              columnWidth={columnWidth}
              onPressRow={openFigure}
            />
            <RankingColumnBody
              iconColor="#b91c1c"
              countLabel={(row) =>
                t("rankings.dislikesCount", { count: row.dislikes ?? 0 })
              }
              rows={dislikes}
              columnWidth={columnWidth}
              onPressRow={openFigure}
            />
          </View>

          <NoVotesSection
            rows={noVotes}
            columnWidth={columnWidth}
            onPressRow={openFigure}
          />
        </View>
      </ScrollView>
    </View>
  );
}
