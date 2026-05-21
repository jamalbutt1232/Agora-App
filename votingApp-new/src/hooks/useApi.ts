import { useQueryClient } from "@tanstack/react-query";

/** Access TanStack Query client from hooks — extend with domain helpers as needed. */
export function useApi() {
  return useQueryClient();
}
