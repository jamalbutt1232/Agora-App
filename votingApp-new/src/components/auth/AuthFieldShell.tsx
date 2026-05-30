import {
  Children,
  cloneElement,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { TextInput, View, type TextInputProps, type ViewStyle } from "react-native";

import {
  authFieldFocusRingStyle,
  authFieldShellStyle,
  authTextInputFocusProps,
} from "./authFieldStyles";

type Props = {
  hasError?: boolean;
  /** Password row: icon button beside the input. */
  row?: boolean;
  /** Pickers and static blocks — no focus highlight on the shell. */
  focusable?: boolean;
  style?: ViewStyle;
  className?: string;
  children: ReactNode;
};

function enhanceTextInputs(
  node: ReactNode,
  onFocus: () => void,
  onBlur: () => void,
): ReactNode {
  return Children.map(node, (child, index) => {
    if (!isValidElement(child)) return child;

    const key = child.key ?? `auth-field-${index}`;

    if (child.type === TextInput) {
      const input = child as ReactElement<TextInputProps>;
      return cloneElement(input, {
        key,
        ...authTextInputFocusProps,
        onFocus: (e) => {
          input.props.onFocus?.(e);
          onFocus();
        },
        onBlur: (e) => {
          input.props.onBlur?.(e);
          onBlur();
        },
      });
    }

    const props = child.props as { children?: ReactNode };
    if (props.children != null) {
      return cloneElement(child, {
        key,
        children: enhanceTextInputs(props.children, onFocus, onBlur),
      } as { children: ReactNode });
    }

    return cloneElement(child, { key });
  });
}

/** Rounded auth input container with brand-purple focus ring (all platforms). */
export function AuthFieldShell({
  hasError = false,
  row = false,
  focusable = true,
  style,
  className,
  children,
}: Props) {
  const [focused, setFocused] = useState(false);
  const shellFocused = focusable && focused;
  const showFocusRing = shellFocused && !hasError;

  const content = focusable
    ? enhanceTextInputs(
        children,
        () => setFocused(true),
        () => setFocused(false),
      )
    : children;

  const field = (
    <View
      className={className}
      style={[
        authFieldShellStyle(hasError, shellFocused),
        row ? { flexDirection: "row", alignItems: "center" } : null,
        style,
      ]}
    >
      {content}
    </View>
  );

  const ringStyle = authFieldFocusRingStyle(showFocusRing);
  if (!ringStyle) return field;

  return <View style={ringStyle}>{field}</View>;
}
