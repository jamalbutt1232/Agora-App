import { AppAlertDialog } from "./AppAlertDialog";
import { useAlertStore } from "../../store/alertStore";

/** Mount once at the app root — renders the global alert dialog. */
export function AppAlertProvider() {
  const visible = useAlertStore((s) => s.visible);
  const payload = useAlertStore((s) => s.payload);
  const hide = useAlertStore((s) => s.hide);

  return (
    <AppAlertDialog visible={visible} payload={payload} onDismiss={hide} />
  );
}
