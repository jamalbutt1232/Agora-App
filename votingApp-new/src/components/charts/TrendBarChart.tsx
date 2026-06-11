import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Rect, Text as SvgText } from "react-native-svg";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { TrendChartPoint, TrendChartSummary } from "../../utils/publicFigureCharts";
import {
  buildWeekdayChartPoints,
  currentWeekRange,
  maxDayVoteTotal,
  parseIsoDateInput,
  previousWeekRange,
  stackedBarHeightsForDay,
  summaryForWeekPoints,
  weekdayRangeMonSun,
  weekdayShortLabel,
  weekRangeContaining,
} from "../../utils/publicFigureCharts";
export type TrendRangePreset = "current_week" | "previous_week" | "custom";

type Props = {
  data: TrendChartPoint[];
  width: number;
  height?: number;
  embedded?: boolean;
  summary?: TrendChartSummary;
};

const PAD = { top: 12, right: 16, bottom: 36, left: 16 };
const LIKE_COLOR = APP_PRIMARY;
const DISLIKE_COLOR = "#b91c1c";
const BAR_GAP = 20;
const BAR_COUNT = 7;
const LABEL_BAR_GAP = 20;
const WEEKDAY_LABEL_SIZE = 11;
const MIN_SEGMENT_LABEL = 16;
const MIN_ZERO_BAR_HEIGHT = 8;

type StackedBar = {
  date: string;
  weekdayLabel: string;
  x: number;
  width: number;
  totalHeight: number;
  likeHeight: number;
  dislikeHeight: number;
  likes: number;
  dislikes: number;
};

function SummaryPill({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View
      className="min-w-[88px] flex-1 items-center rounded-[12px] px-2 py-2.5"
      style={{ backgroundColor: `${color}10` }}
    >
      <Text className="text-lg font-heading text-neutral-900">{value}</Text>
      <Text className="mt-0.5 text-center text-[11px]" style={{ color: APP_INK_MUTED }}>
        {label}
      </Text>
    </View>
  );
}

function RangeChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="rounded-full px-3 py-2 active:opacity-85"
      style={{
        backgroundColor: active ? APP_PRIMARY : APP_SURFACE_LAVENDER,
      }}
    >
      <Text
        className="text-xs font-medium"
        style={{ color: active ? "#fff" : APP_INK_MUTED }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function TrendBarChart({
  data,
  width,
  height = 340,
  embedded = true,
  summary,
}: Props) {
  const { t, i18n } = useTranslation();
  const [preset, setPreset] = useState<TrendRangePreset>("current_week");
  const [customStart, setCustomStart] = useState(
    () => currentWeekRange().start,
  );
  const [customEnd, setCustomEnd] = useState(
    () => currentWeekRange().end,
  );
  const [appliedCustom, setAppliedCustom] = useState(() =>
    currentWeekRange(),
  );

  const activeRange = useMemo(() => {
    if (preset === "previous_week") return previousWeekRange();
    if (preset === "custom") return appliedCustom;
    return currentWeekRange();
  }, [appliedCustom, preset]);

  const weekdays = useMemo(
    () => weekdayRangeMonSun(new Date(`${activeRange.start}T12:00:00`)),
    [activeRange.start],
  );

  const weekPoints = useMemo(
    () => buildWeekdayChartPoints(data, weekdays),
    [data, weekdays],
  );

  const innerW = Math.max(1, width - PAD.left - PAD.right);
  const innerH = Math.max(1, height - PAD.top - PAD.bottom);
  const maxBarHeight = innerH * 0.78;

  const bars = useMemo((): StackedBar[] => {
    const barWidth = Math.max(
      28,
      (innerW - (BAR_COUNT - 1) * BAR_GAP) / BAR_COUNT,
    );
    const rowWidth = BAR_COUNT * barWidth + (BAR_COUNT - 1) * BAR_GAP;
    const offsetX = PAD.left + Math.max(0, (innerW - rowWidth) / 2);
    const maxDayTotal = maxDayVoteTotal(weekPoints);

    return weekPoints.map((point, i) => {
      const { totalHeight, likeHeight, dislikeHeight } = stackedBarHeightsForDay(
        point.likes,
        point.dislikes,
        maxDayTotal,
        maxBarHeight,
        MIN_ZERO_BAR_HEIGHT,
      );

      return {
        date: point.date,
        weekdayLabel: weekdayShortLabel(point.date, i18n.language),
        x: offsetX + i * (barWidth + BAR_GAP),
        width: barWidth,
        totalHeight,
        likeHeight,
        dislikeHeight,
        likes: point.likes,
        dislikes: point.dislikes,
      };
    });
  }, [i18n.language, innerW, maxBarHeight, weekPoints]);

  const rangeSummary = useMemo(
    () => summaryForWeekPoints(weekPoints),
    [weekPoints],
  );
  const displaySummary = summary ?? rangeSummary;

  const shellStyle = embedded ? APP_CARD_SHELL : undefined;
  const hasApiData = data.length > 0;
  const barBaseY = PAD.top + maxBarHeight;
  const weekdayLabelY = barBaseY + LABEL_BAR_GAP + WEEKDAY_LABEL_SIZE;

  function applyCustomRange() {
    const start = parseIsoDateInput(customStart);
    if (!start) return;
    setAppliedCustom(weekRangeContaining(start));
    setPreset("custom");
  }

  if (!hasApiData) {
    return (
      <View className="overflow-hidden" style={shellStyle}>
        <View
          className="px-4 py-3"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <Text
            className="text-center text-base font-heading"
            style={{ color: APP_PRIMARY }}
          >
            {t("figureDetail.trendChartTitle")}
          </Text>
        </View>
        <Text
          className="px-4 py-10 text-center text-sm leading-5"
          style={{ color: APP_INK_MUTED }}
        >
          {t("figureDetail.noTrend")}
        </Text>
      </View>
    );
  }

  return (
    <View className="overflow-hidden" style={shellStyle}>
      <View
        className="px-4 py-3"
        style={{ backgroundColor: APP_SURFACE_LAVENDER }}
      >
        <Text
          className="text-center text-base font-heading"
          style={{ color: APP_PRIMARY }}
        >
          {t("figureDetail.trendChartTitle")}
        </Text>
        <Text
          className="mt-1 text-center text-xs leading-4"
          style={{ color: APP_INK_MUTED }}
        >
          {t("figureDetail.trendChartSubtitle")}
        </Text>
      </View>

      <View className="flex-row flex-wrap gap-2 px-4 py-3">
        <RangeChip
          label={t("figureDetail.trendRangeCurrentWeek")}
          active={preset === "current_week"}
          onPress={() => setPreset("current_week")}
        />
        <RangeChip
          label={t("figureDetail.trendRangePreviousWeek")}
          active={preset === "previous_week"}
          onPress={() => setPreset("previous_week")}
        />
        <RangeChip
          label={t("figureDetail.trendRangeCustom")}
          active={preset === "custom"}
          onPress={() => setPreset("custom")}
        />
      </View>

      {preset === "custom" ? (
        <View className="gap-2 px-4 pb-3">
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Text className="mb-1 text-[11px]" style={{ color: APP_INK_MUTED }}>
                {t("figureDetail.trendRangeStart")}
              </Text>
              <TextInput
                value={customStart}
                onChangeText={setCustomStart}
                placeholder="YYYY-MM-DD"
                autoCapitalize="none"
                className="rounded-[10px] border px-3 py-2 text-sm"
                style={{
                  borderColor: `${APP_PRIMARY}25`,
                  backgroundColor: "#fff",
                }}
              />
            </View>
            <View className="flex-1">
              <Text className="mb-1 text-[11px]" style={{ color: APP_INK_MUTED }}>
                {t("figureDetail.trendRangeEnd")}
              </Text>
              <TextInput
                value={customEnd}
                onChangeText={setCustomEnd}
                placeholder="YYYY-MM-DD"
                autoCapitalize="none"
                className="rounded-[10px] border px-3 py-2 text-sm"
                style={{
                  borderColor: `${APP_PRIMARY}25`,
                  backgroundColor: "#fff",
                }}
              />
            </View>
          </View>
          <Pressable
            onPress={applyCustomRange}
            className="items-center rounded-[10px] py-2.5 active:opacity-90"
            style={{ backgroundColor: APP_PRIMARY }}
          >
            <Text className="text-sm font-medium text-white">
              {t("figureDetail.trendRangeApply")}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View className="flex-row gap-2 px-4 pb-2">
        <SummaryPill
          label={t("figureDetail.likesShort")}
          value={displaySummary.likes}
          color={LIKE_COLOR}
        />
        <SummaryPill
          label={t("figureDetail.dislikesShort")}
          value={displaySummary.dislikes}
          color={DISLIKE_COLOR}
        />
        <SummaryPill
          label={t("figureDetail.trendSummaryTotal")}
          value={displaySummary.total}
          color={APP_PRIMARY}
        />
      </View>

      <View className="flex-row flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 pb-2">
        <View className="flex-row items-center gap-2">
          <View
            className="h-3 w-5 rounded-[3px]"
            style={{ backgroundColor: LIKE_COLOR }}
          />
          <Text className="text-xs font-medium" style={{ color: APP_INK_MUTED }}>
            {t("figureDetail.legendLikes")}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View
            className="h-3 w-5 rounded-[3px]"
            style={{ backgroundColor: DISLIKE_COLOR }}
          />
          <Text className="text-xs font-medium" style={{ color: APP_INK_MUTED }}>
            {t("figureDetail.legendDislikes")}
          </Text>
        </View>
      </View>

      <View className="items-center px-2 pb-3">
        <Svg width={width} height={height}>
          {bars.flatMap((bar) => {
            const total = bar.likes + bar.dislikes;
            const stackTop = barBaseY - bar.totalHeight;
            const likeTop = barBaseY - bar.likeHeight;
            const dislikeTop = stackTop;
            const cx = bar.x + bar.width / 2;
            const elements: ReactNode[] = [];

            if (total === 0) {
              elements.push(
                <Rect
                  key={`${bar.date}-empty`}
                  x={bar.x}
                  y={stackTop}
                  width={bar.width}
                  height={bar.totalHeight}
                  fill={`${APP_PRIMARY}12`}
                  stroke={`${APP_PRIMARY}28`}
                  strokeWidth={1}
                />,
                <SvgText
                  key={`${bar.date}-zero`}
                  x={cx}
                  y={stackTop + bar.totalHeight / 2 + 4}
                  fontSize={10}
                  fill={APP_INK_MUTED}
                  textAnchor="middle"
                >
                  0
                </SvgText>,
              );
            } else {
              if (bar.likeHeight > 0) {
                elements.push(
                  <Rect
                    key={`${bar.date}-like`}
                    x={bar.x}
                    y={likeTop}
                    width={bar.width}
                    height={bar.likeHeight}
                    fill={LIKE_COLOR}
                  />,
                );
              }
              if (bar.dislikeHeight > 0) {
                elements.push(
                  <Rect
                    key={`${bar.date}-dislike`}
                    x={bar.x}
                    y={dislikeTop}
                    width={bar.width}
                    height={bar.dislikeHeight}
                    fill={DISLIKE_COLOR}
                  />,
                );
              }
              if (bar.likeHeight >= MIN_SEGMENT_LABEL) {
                elements.push(
                  <SvgText
                    key={`${bar.date}-like-label`}
                    x={cx}
                    y={likeTop + bar.likeHeight / 2 + 4}
                    fontSize={11}
                    fontWeight="600"
                    fill="#fff"
                    textAnchor="middle"
                  >
                    {String(bar.likes)}
                  </SvgText>,
                );
              } else if (bar.likes > 0) {
                elements.push(
                  <SvgText
                    key={`${bar.date}-like-label-out`}
                    x={cx}
                    y={likeTop - 4}
                    fontSize={10}
                    fill={LIKE_COLOR}
                    textAnchor="middle"
                  >
                    {String(bar.likes)}
                  </SvgText>,
                );
              }
              if (bar.dislikeHeight >= MIN_SEGMENT_LABEL) {
                elements.push(
                  <SvgText
                    key={`${bar.date}-dislike-label`}
                    x={cx}
                    y={dislikeTop + bar.dislikeHeight / 2 + 4}
                    fontSize={11}
                    fontWeight="600"
                    fill="#fff"
                    textAnchor="middle"
                  >
                    {String(bar.dislikes)}
                  </SvgText>,
                );
              } else if (bar.dislikes > 0) {
                elements.push(
                  <SvgText
                    key={`${bar.date}-dislike-label-out`}
                    x={cx}
                    y={dislikeTop - 4}
                    fontSize={10}
                    fill={DISLIKE_COLOR}
                    textAnchor="middle"
                  >
                    {String(bar.dislikes)}
                  </SvgText>,
                );
              }
            }

            elements.push(
              <SvgText
                key={`${bar.date}-weekday`}
                x={cx}
                y={weekdayLabelY}
                fontSize={WEEKDAY_LABEL_SIZE}
                fontWeight="600"
                fill={APP_INK_MUTED}
                textAnchor="middle"
              >
                {bar.weekdayLabel}
              </SvgText>,
            );

            return elements;
          })}
        </Svg>
      </View>
    </View>
  );
}
