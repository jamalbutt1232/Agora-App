import { vi } from "vitest";

vi.mock("nativewind", () => ({}));

vi.mock("react-native-reanimated", () => {
  const React = require("react");
  const View = ({ children, style }: { children?: React.ReactNode; style?: object }) =>
    React.createElement("View", { style }, children);
  return {
    default: {
      View,
      createAnimatedComponent: (Comp: unknown) => Comp,
    },
    useSharedValue: (init: unknown) => ({ value: init }),
    useAnimatedStyle: (fn: () => object) => fn(),
    withRepeat: (v: unknown) => v,
    withTiming: (v: unknown) => v,
    withSpring: (v: unknown) => v,
  };
});

vi.mock("@react-native-google-signin/google-signin", () => ({
  GoogleSignin: {
    configure: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(async () => undefined),
    hasPreviousSignIn: vi.fn(() => false),
    hasPlayServices: vi.fn(async () => true),
  },
  isSuccessResponse: (response: { data?: { idToken?: string }; type?: string }) =>
    Boolean(response?.data?.idToken) || response?.type === "success",
}));

/** Minimal React Native mock for Vitest (node environment). */
vi.mock("react-native", () => {
  const React = require("react");

  const mockComponent = (name: string) => {
    const Comp = React.forwardRef(
      ({ children, testID, accessibilityLabel, ...rest }: Record<string, unknown>, ref: unknown) =>
        React.createElement(
          name,
          {
            ...rest,
            ref,
            "data-testid": testID ?? accessibilityLabel,
          },
          children,
        ),
    );
    Comp.displayName = name;
    return Comp;
  };

  return {
    Platform: { OS: "ios", select: (obj: Record<string, unknown>) => obj.ios ?? obj.default },
    Alert: { alert: vi.fn() },
    ActivityIndicator: mockComponent("ActivityIndicator"),
    Image: mockComponent("Image"),
    Keyboard: { dismiss: vi.fn() },
    KeyboardAvoidingView: mockComponent("KeyboardAvoidingView"),
    Pressable: mockComponent("Pressable"),
    ScrollView: mockComponent("ScrollView"),
    TouchableWithoutFeedback: mockComponent("TouchableWithoutFeedback"),
    Text: mockComponent("Text"),
    TextInput: mockComponent("TextInput"),
    View: mockComponent("View"),
    useWindowDimensions: () => ({ width: 390, height: 844 }),
    StyleSheet: { create: (s: object) => s, flatten: (s: object) => s },
    Animated: {
      View: mockComponent("Animated.View"),
      Value: class {
        value: number;
        constructor(v: number) {
          this.value = v;
        }
      },
      timing: () => ({ start: (cb?: () => void) => cb?.() }),
      sequence: (arr: unknown[]) => arr[0],
      loop: (anim: unknown) => ({ start: () => undefined, stop: () => undefined }),
    },
    Easing: {
      inOut: (v: unknown) => v,
      ease: "ease",
    },
  };
});

vi.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("@react-navigation/elements", () => ({
  useHeaderHeight: () => 56,
}));

vi.mock("react-native-keyboard-aware-scroll-view", () => {
  const React = require("react");
  const KeyboardAwareScrollView = ({
    children,
    ...props
  }: {
    children?: React.ReactNode;
  }) => React.createElement("ScrollView", props, children);
  return { KeyboardAwareScrollView };
});

vi.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

vi.mock("@react-native-picker/picker", () => {
  const React = require("react");
  const Picker = ({ children }: { children?: React.ReactNode }) =>
    React.createElement("Picker", null, children);
  Picker.Item = () => null;
  return { Picker };
});

vi.mock("expo-constants", () => ({
  default: {
    expoConfig: { extra: {} },
    isDevice: true,
  },
}));

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async () => null),
    setItem: vi.fn(async () => undefined),
    removeItem: vi.fn(async () => undefined),
  },
}));

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
  deleteItemAsync: vi.fn(async () => undefined),
}));
