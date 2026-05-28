import { useTranslation } from "react-i18next";

import { AppModalOverlay } from "./AppModalOverlay";
import { AppModalShell } from "./AppModalShell";
import { PrimaryCta } from "../ui/PrimaryCta";

type Props = {
  visible: boolean;
  title?: string;
  message: string;
  onClose: () => void;
  buttonLabel?: string;
};

/** Standalone error popup — same look as global `appAlert` error variant. */
export function ErrorModal({
  visible,
  title,
  message,
  onClose,
  buttonLabel,
}: Props) {
  const { t } = useTranslation();
  const dialogTitle = title ?? t("common.errorTitle");

  return (
    <AppModalOverlay visible={visible} onClose={onClose} placement="center">
      <AppModalShell
        variant="error"
        title={dialogTitle}
        message={message}
        onClose={onClose}
      >
        <PrimaryCta
          label={buttonLabel ?? t("common.ok")}
          onPress={onClose}
          className="h-[50px] w-full"
        />
      </AppModalShell>
    </AppModalOverlay>
  );
}