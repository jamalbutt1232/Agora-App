import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";

type Row = { date: string; likes: number; dislikes: number };

type Props = {
  data: Row[];
  width: number;
  height?: number;
  /** When true, chart fills parent card (no extra outer shell). */
  embedded?: boolean;
};

const PAD = { top: 16, right: 12, bottom: 40, left: 12 };

export function TrendLineChart({
  data,
  width,
  height = 240,
  embedded = true,
}: Props) {
  const { t } = useTranslation();
  const innerW = Math.max(1, width - PAD.left - PAD.right);
  const innerH = Math.max(1, height - PAD.top - PAD.bottom);

  const { likePts, dislikePts, xLabels } = useMemo(() => {
    if (data.length === 0) {
      return {
        likePts: [] as { x: number; y: number }[],
        dislikePts: [] as { x: number; y: number }[],
        xLabels: [] as { x: number; text: string }[],
      };
    }
    let max = 1;
    for (const d of data) {
      max = Math.max(max, d.likes, d.dislikes);
    }
    const n = data.length;
    const likePts: { x: number; y: number }[] = [];
    const dislikePts: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) {
      const x =
        PAD.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
      const yL = PAD.top + innerH - (data[i].likes / max) * innerH;
      const yD = PAD.top + innerH - (data[i].dislikes / max) * innerH;
      likePts.push({ x, y: yL });
      dislikePts.push({ x, y: yD });
    }
    const xLabels: { x: number; text: string }[] = [];
    const step = Math.max(1, Math.ceil(n / 4));
    for (let i = 0; i < n; i += step) {
      const x =
        PAD.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
      const raw = data[i].date;
      const short =
        raw.length >= 10 ? raw.slice(5, 10).replace("-", "/") : raw;
      xLabels.push({ x, text: short });
    }
    return { likePts, dislikePts, xLabels };
  }, [data, innerW, innerH]);

  const shellStyle = embedded ? APP_CARD_SHELL : undefined;

  if (data.length === 0) {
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
          className="px-4 py-8 text-center text-sm"
          style={{ color: APP_INK_MUTED }}
        >
          {t("figureDetail.noTrend")}
        </Text>
      </View>
    );
  }

  const likeStr = likePts.map((p) => `${p.x},${p.y}`).join(" ");
  const dislikeStr = dislikePts.map((p) => `${p.x},${p.y}`).join(" ");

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

      <View className="flex-row flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-2">
        <View className="flex-row items-center gap-1.5">
          <View
            className="h-2.5 w-6 rounded-full"
            style={{ backgroundColor: APP_PRIMARY }}
          />
          <Text className="text-xs" style={{ color: APP_INK_MUTED }}>
            {t("figureDetail.legendLikes")}
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-6 rounded-full bg-red-600" />
          <Text className="text-xs" style={{ color: APP_INK_MUTED }}>
            {t("figureDetail.legendDislikes")}
          </Text>
        </View>
      </View>

      <View className="items-center px-1 pb-2">
        <Svg width={width} height={height}>
          <Line
            x1={PAD.left}
            y1={PAD.top + innerH}
            x2={PAD.left + innerW}
            y2={PAD.top + innerH}
            stroke={`${APP_PRIMARY}28`}
            strokeWidth={1}
          />
          <Polyline
            points={likeStr}
            fill="none"
            stroke={APP_PRIMARY}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Polyline
            points={dislikeStr}
            fill="none"
            stroke="#b91c1c"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {likePts.map((p, i) => (
            <Circle
              key={`l-${i}`}
              cx={p.x}
              cy={p.y}
              r={5}
              fill={APP_PRIMARY}
            />
          ))}
          {dislikePts.map((p, i) => (
            <Circle
              key={`d-${i}`}
              cx={p.x}
              cy={p.y}
              r={5}
              fill="#b91c1c"
            />
          ))}
          {xLabels.map((lab, i) => (
            <SvgText
              key={`t-${i}`}
              x={lab.x}
              y={height - 12}
              fontSize={10}
              fill={APP_INK_MUTED}
              textAnchor="middle"
            >
              {lab.text}
            </SvgText>
          ))}
        </Svg>
      </View>
    </View>
  );
}