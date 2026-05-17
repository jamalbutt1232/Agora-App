import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";

import { colors } from "../../constants/colors";

type Row = { date: string; likes: number; dislikes: number };

type Props = {
  data: Row[];
  width: number;
  height?: number;
};

const PAD = { top: 12, right: 8, bottom: 36, left: 8 };

/**
 * Like vs dislike **frequency by day** from `getPublicFigureTrend` (same split as Flutter `personDetail_screen`).
 */
export function TrendLineChart({ data, width, height = 220 }: Props) {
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

  if (data.length === 0) {
    return (
      <View className="mx-4 mt-2 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 py-8">
        <Text className="text-sm text-neutral-500">
          {t("figureDetail.noTrend")}
        </Text>
      </View>
    );
  }

  const likeStr = likePts.map((p) => `${p.x},${p.y}`).join(" ");
  const dislikeStr = dislikePts.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <View className="mx-4 mt-2 rounded-xl border border-neutral-200 bg-white p-2">
      <Text className="mb-1 px-2 text-center text-sm font-semibold text-neutral-800">
        {t("figureDetail.trendChartTitle")}
      </Text>
      <View className="flex-row items-center justify-center gap-4 py-1">
        <View className="flex-row items-center gap-1">
          <View
            className="h-2 w-6 rounded-full"
            style={{ backgroundColor: colors.primary }}
          />
          <Text className="text-xs text-neutral-600">
            {t("figureDetail.legendLikes")}
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <View className="h-2 w-6 rounded-full bg-red-600" />
          <Text className="text-xs text-neutral-600">
            {t("figureDetail.legendDislikes")}
          </Text>
        </View>
      </View>
      <Svg width={width} height={height}>
        <Line
          x1={PAD.left}
          y1={PAD.top + innerH}
          x2={PAD.left + innerW}
          y2={PAD.top + innerH}
          stroke="#d4d4d4"
          strokeWidth={1}
        />
        <Polyline
          points={likeStr}
          fill="none"
          stroke={colors.primary}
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
            r={4}
            fill={colors.primary}
          />
        ))}
        {dislikePts.map((p, i) => (
          <Circle
            key={`d-${i}`}
            cx={p.x}
            cy={p.y}
            r={4}
            fill="#b91c1c"
          />
        ))}
        {xLabels.map((lab, i) => (
          <SvgText
            key={`t-${i}`}
            x={lab.x}
            y={height - 10}
            fontSize={10}
            fill="#737373"
            textAnchor="middle"
          >
            {lab.text}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}
