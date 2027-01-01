import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { RESULT_UNKNOWN } from "../../lib/api.js";
import {
  createKey,
  endOldKey,
  listKeys,
  revokeKey,
  rotateKey,
} from "./keysApi.js";

const KEYS = ["keys"];
const CHANGE_KEY = ["change-key"];

export const useKeys = () => useQuery({ queryKey: KEYS, queryFn: listKeys });

// True while a key is being rotated or revoked, or its old key ended. Two at
// once could, for example, show a new key that is already revoked.
export const useIsChangingKey = () =>
  useIsMutating({ mutationKey: CHANGE_KEY }) > 0;

// Changes one key in the saved list. changes: a whole key, or only some fields
// with the id.
const putInList = (queryClient, changes) =>
  queryClient.setQueryData(KEYS, (keys) =>
    keys?.map((key) => (key.id === changes.id ? { ...key, ...changes } : key)),
  );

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

// Call mutate with the key itself. Its prefix, in "variables", then tells
// later whether the key was replaced.
export function useRotateKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: CHANGE_KEY,
    mutationFn: ({ id }) => rotateKey(id),
    // The same care with the full key as in useCreateKey.
    gcTime: 0,
    onSuccess: ({ key }) => putInList(queryClient, key),
    onSettled: (_answer, error) => {
      const loaded = queryClient.invalidateQueries({ queryKey: KEYS });
      // Without an answer only the list can tell what happened. Returning it
      // keeps the request pending until the list is there.
      if (error?.code === RESULT_UNKNOWN) return loaded;
    },
  });
}

export function useRevokeKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: CHANGE_KEY,
    mutationFn: revokeKey,
    onSuccess: (key) => putInList(queryClient, key),
    // Also after an error: without an answer, the key may have been revoked.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: KEYS });
    },
  });
}

export function useEndOldKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: CHANGE_KEY,
    mutationFn: endOldKey,
    // The answer is empty, so this says what changed.
    onSuccess: (_nothing, id) =>
      putInList(queryClient, { id, previousKeyExpiresAt: null }),
    // Also after an error: without an answer, it may have been ended.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: KEYS });
    },
  });
}
