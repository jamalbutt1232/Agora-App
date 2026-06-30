import { MaterialIcons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthFieldShell } from "../auth/AuthFieldShell";
import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";

type Props = {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  minimumDate?: Date;
};

const MONTH_KEYS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
] as const;

function parseParts(value: string, fallback: Date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }
  return {
    year: fallback.getFullYear(),
    month: fallback.getMonth() + 1,
    day: fallback.getDate(),
  };
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function formatIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDisplayDate(value: string, locale: string): string {
  if (!value.trim()) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return value;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  try {
    return d.toLocaleDateString(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return value;
  }
}

type ColumnOption = { label: string; value: number };

function DateColumn({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: ColumnOption[];
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <View className="flex-1">
      <Text className="py-2 text-center text-xs font-medium uppercase" style={{ color: APP_INK_MUTED }}>
        {title}
      </Text>
      <FlatList
        data={options}
        keyExtractor={(item) => String(item.value)}
        style={{ maxHeight: 220 }}
        showsVerticalScrollIndicator
        initialScrollIndex={Math.max(
          0,
          options.findIndex((o) => o.value === value),
        )}
        getItemLayout={(_, index) => ({ length: 44, offset: 44 * index, index })}
        renderItem={({ item }) => {
          const selected = item.value === value;
          return (
            <Pressable
              onPress={() => onChange(item.value)}
              className="mx-1 min-h-[44px] items-center justify-center rounded-lg px-2"
              style={{
                backgroundColor: selected ? APP_SURFACE_LAVENDER : "transparent",
              }}
            >
              <Text
                className="text-base"
                style={{
                  color: selected ? APP_PRIMARY : "#111827",
                  fontWeight: selected ? "600" : "400",
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

export function DatePickerField({ label, value, onChange, minimumDate }: Props) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const locale = i18n.language === "it" ? "it-IT" : "en-US";

  const min = useMemo(() => {
    const d = minimumDate ? new Date(minimumDate) : new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, [minimumDate]);

  const maxYear = min.getFullYear() + 10;
  const minYear = min.getFullYear();

  const initial = parseParts(value, min);
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [day, setDay] = useState(initial.day);

  useEffect(() => {
    if (open) {
      const parts = parseParts(value, min);
      setYear(parts.year);
      setMonth(parts.month);
      setDay(parts.day);
    }
  }, [open, value, min]);

  const dayCount = daysInMonth(year, month);
  const years = useMemo(
    () => Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i),
    [maxYear, minYear],
  );
  const days = useMemo(
    () => Array.from({ length: dayCount }, (_, i) => i + 1),
    [dayCount],
  );

  const monthOptions = useMemo<ColumnOption[]>(
    () =>
      MONTH_KEYS.map((key, index) => ({
        value: index + 1,
        label: t(`politicianSubmit.months.${key}`),
      })),
    [t],
  );

  useEffect(() => {
    if (day > dayCount) {
      setDay(dayCount);
    }
  }, [day, dayCount]);

  function clampToMinimum(nextYear: number, nextMonth: number, nextDay: number) {
    const candidate = new Date(nextYear, nextMonth - 1, nextDay);
    candidate.setHours(0, 0, 0, 0);
    if (candidate >= min) {
      return { year: nextYear, month: nextMonth, day: nextDay };
    }
    return {
      year: min.getFullYear(),
      month: min.getMonth() + 1,
      day: min.getDate(),
    };
  }

  function onConfirm() {
    const clamped = clampToMinimum(year, month, day);
    onChange(formatIsoDate(clamped.year, clamped.month, clamped.day));
    setOpen(false);
  }

  return (
    <View className="mb-3">
      <Text className="mb-1.5 text-sm font-medium text-neutral-500">{label}</Text>
      <Pressable onPress={() => setOpen(true)}>
        <AuthFieldShell focusable={false}>
          <View className="flex-row items-center justify-between px-4 py-3.5">
            <Text className="text-base text-neutral-900">
              {value.trim() ? formatDisplayDate(value, locale) : t("politicianSubmit.pickDate")}
            </Text>
            <MaterialIcons name="event" size={22} color={APP_PRIMARY} />
          </View>
        </AuthFieldShell>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable
          className="flex-1 justify-end"
          style={{ backgroundColor: "rgba(49, 27, 82, 0.45)" }}
          onPress={() => setOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="overflow-hidden rounded-t-[20px]"
            style={[
              APP_CARD_SHELL,
              { paddingBottom: insets.bottom + 12, backgroundColor: "#fff" },
            ]}
          >
            <View
              className="flex-row items-center justify-between px-4 py-3"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <Pressable onPress={() => setOpen(false)} hitSlop={12}>
                <Text className="font-medium" style={{ color: APP_INK_MUTED }}>
                  {t("common.cancel")}
                </Text>
              </Pressable>
              <Text className="font-heading text-base" style={{ color: APP_PRIMARY }}>
                {label}
              </Text>
              <Pressable onPress={onConfirm} hitSlop={12}>
                <Text className="font-medium" style={{ color: APP_PRIMARY }}>
                  {t("common.ok")}
                </Text>
              </Pressable>
            </View>

            <View className="flex-row px-2 pb-2">
              <DateColumn
                title={t("politicianSubmit.dayLabel")}
                options={days.map((d) => ({ label: String(d), value: d }))}
                value={Math.min(day, dayCount)}
                onChange={setDay}
              />
              <DateColumn
                title={t("politicianSubmit.monthLabel")}
                options={monthOptions}
                value={month}
                onChange={setMonth}
              />
              <DateColumn
                title={t("politicianSubmit.yearLabel")}
                options={years.map((y) => ({ label: String(y), value: y }))}
                value={year}
                onChange={setYear}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
