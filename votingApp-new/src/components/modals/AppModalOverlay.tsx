import type { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  placement?: "center" | "bottom";
  animationType?: "none" | "slide" | "fade";
};

export function AppModalOverlay({
  visible,
  onClose,
  children,
  placement = "center",
  animationType = "fade",
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={animationType}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        className={`flex-1 ${placement === "center" ? "items-center justify-center" : "justify-end"}`}
        style={{ backgroundColor: "rgba(49, 27, 82, 0.58)" }}
        onPress={onClose}
      >
        <Pressable
          className={
            placement === "bottom"
              ? "w-full overflow-hidden rounded-t-[24px]"
              : "w-full max-w-[380px] px-5"
          }
          style={
            placement === "bottom"
              ? { paddingBottom: Math.max(insets.bottom, 12) }
              : undefined
          }
          onPress={(e) => e.stopPropagation()}
        >
          {placement === "bottom" ? (
            <View className="items-center pt-2">
              <View
                className="mb-1 h-1 w-10 rounded-full"
                style={{ backgroundColor: "rgba(255,255,255,0.5)" }}
              />
            </View>
          ) : null}
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}