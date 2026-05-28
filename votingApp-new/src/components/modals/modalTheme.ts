import type { ComponentProps } from "react";
import { MaterialIcons } from "@expo/vector-icons";

import {
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { AppAlertPayload } from "./types";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

export type ModalVariant = NonNullable<AppAlertPayload["variant"]>;

export const MODAL_VARIANT_THEME: Record<
  ModalVariant,
  {
    name: IconName;
    iconColor: string;
    iconRing: string;
    iconBg: string;
    headerBg: string;
    accent: string;
  }
> = {
  info: {
    name: "info-outline",
    iconColor: APP_PRIMARY,
    iconRing: `${APP_PRIMARY}22`,
    iconBg: "#FFFFFF",
    headerBg: APP_SURFACE_LAVENDER,
    accent: APP_PRIMARY,
  },
  success: {
    name: "check-circle",
    iconColor: "#15803d",
    iconRing: "rgba(21, 128, 61, 0.2)",
    iconBg: "#FFFFFF",
    headerBg: "#ECFDF5",
    accent: "#15803d",
  },
  error: {
    name: "error-outline",
    iconColor: "#b91c1c",
    iconRing: "rgba(220, 38, 38, 0.2)",
    iconBg: "#FFFFFF",
    headerBg: "#FEF2F2",
    accent: "#b91c1c",
  },
};

export function inferModalVariant(title: string): ModalVariant {
  const lower = title.toLowerCase();
  if (
    lower.includes("error") ||
    lower.includes("fail") ||
    lower.includes("errore") ||
    lower.includes("invalid") ||
    lower.includes("connection") ||
    lower.includes("connessione") ||
    lower.includes("server") ||
    lower.includes("wrong")
  ) {
    return "error";
  }
  if (
    lower.includes("success") ||
    lower.includes("successo") ||
    lower.includes("verified") ||
    lower.includes("verificat") ||
    lower.includes("sent") ||
    lower.includes("inviat") ||
    lower.includes("created") ||
    lower.includes("creato") ||
    lower.includes("saved") ||
    lower.includes("salvat")
  ) {
    return "success";
  }
  return "info";
}