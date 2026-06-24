import { Text, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";

import { APP_INK_MUTED, APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";

export type LineChartPoint = {
  label: string;
  value: number;
  suppressed?: boolean;
};

type Props = {
  title: string;
  points: LineChartPoint[];
  emptyLabel: string;
  height?: number;
  hideWhenEmpty?: boolean;
};

export function SimpleLineChart({
  title,
  points,
  emptyLabel,
  height = 140,
  hideWhenEmpty = false,
}: Props) {
  const visible = (points ?? []).filter((p) => !p.suppressed && p.value > 0);
  if (hideWhenEmpty && visible.length === 0) {
    return null;
  }

  const maxVal = Math.max(1, ...visible.map((p) => p.value));
  const width = 300;
  const padding = 16;

  const coords =
    visible.length === 1
      ? [
          {
            ...visible[0],
            x: width / 2,
            y: height - padding - (visible[0].value / maxVal) * (height - padding * 2),
          },
        ]
      : visible.map((point, index) => {
          const x =
            padding +
            (index / Math.max(visible.length - 1, 1)) * (width - padding * 2);
          const y = height - padding - (point.value / maxVal) * (height - padding * 2);
          return { ...point, x, y };
        });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <View className="mt-3">
      <Text className="mb-2 font-heading text-[15px]">{title}</Text>
      {visible.length === 0 ? (
        <View className="rounded-[12px] px-4 py-6" style={{ backgroundColor: APP_SURFACE_LAVENDER }}>
          <Text className="text-center text-sm" style={{ color: APP_INK_MUTED }}>
            {emptyLabel}
          </Text>
        </View>
      ) : visible.length === 1 ? (
        <View
          className="items-center rounded-[12px] px-4 py-5"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <Text className="font-heading text-3xl" style={{ color: APP_PRIMARY }}>
            {visible[0].value}
          </Text>
          <Text className="mt-2 text-center text-sm" style={{ color: APP_INK_MUTED }}>
            {visible[0].label}
          </Text>
        </View>
      ) : (
        <>
          <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
            <Line
              x1={padding}
              y1={height - padding}
              x2={width - padding}
              y2={height - padding}
              stroke="#e5e7eb"
              strokeWidth={1}
            />
            {coords.length > 1 ? (
              <Polyline
                points={polyline}
                fill="none"
                stroke={APP_PRIMARY}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}
            {coords.map((c) => (
              <Circle key={`${c.label}-${c.value}`} cx={c.x} cy={c.y} r={5} fill={APP_PRIMARY} />
            ))}
          </Svg>
          <View className="mt-2 flex-row flex-wrap gap-x-3 gap-y-1">
            {visible.slice(0, 8).map((p) => (
              <Text key={p.label} className="text-xs" style={{ color: APP_INK_MUTED }}>
                {p.label}: {p.value}
              </Text>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
