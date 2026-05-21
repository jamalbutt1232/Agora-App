export type AppAlertButtonStyle = "default" | "cancel" | "destructive";

export type AppAlertButton = {
  text: string;
  onPress?: () => void;
  style?: AppAlertButtonStyle;
};

export type AppAlertPayload = {
  title: string;
  message?: string;
  buttons?: AppAlertButton[];
  variant?: "info" | "success" | "error";
};