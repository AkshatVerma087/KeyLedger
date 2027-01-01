import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createKey, listKeys, revokeKey } from "./keysApi.js";

const KEYS = ["keys"];

export const useKeys = () => useQuery({ queryKey: KEYS, queryFn: listKeys });

export function useCreateKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createKey,
    // The answer has the full key. Do not keep it in memory afterwards.
    gcTime: 0,
    // Only the key without its secret goes into the saved list.
    onSuccess: ({ key }) =>
      queryClient.setQueryData(KEYS, (keys) => keys && [key, ...keys]),
    // Also after an error: without an answer, the key may have been made.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: KEYS });
    },
  });
}

export function useRevokeKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeKey,
    onSuccess: (revoked) =>
      queryClient.setQueryData(KEYS, (keys) =>
        keys?.map((key) => (key.id === revoked.id ? revoked : key)),
      ),
    // Also after an error: without an answer, the key may have been revoked.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: KEYS });
    },
  });
}
