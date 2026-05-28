import { useCallback, useState } from "react";

/** Minimal controlled-field helper — replace with `react-hook-form` if you standardize on it. */
export function useForm<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial);

  const set =
    (key: keyof T) =>
    (text: string): void => {
      setValues((prev) => ({ ...prev, [key]: text }));
    };

  const reset = useCallback(() => {
    setValues(initial);
  }, [initial]);

  return { values, setValues, set, reset };
}
