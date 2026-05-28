import { inferModalVariant } from "../components/modals/modalTheme";
import type { AppAlertButton, AppAlertPayload } from "../components/modals/types";
import { useAlertStore } from "../store/alertStore";

type AlertOptions = Pick<AppAlertPayload, "variant">;

/**
 * Drop-in replacement for `Alert.alert` using themed in-app modals.
 */
export function appAlert(
  title: string,
  message?: string,
  buttons?: AppAlertButton[],
  options?: AlertOptions,
) {
  useAlertStore.getState().show({
    title,
    message,
    buttons,
    variant: options?.variant ?? inferModalVariant(title),
  });
}
