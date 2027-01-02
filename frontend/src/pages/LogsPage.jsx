import { useEffect } from "react";
import { useSearchParams } from "react-router";
import { PageTitle } from "../components/layout/PageTitle.jsx";
import { Button } from "../components/ui/Button.jsx";
import { ErrorState } from "../components/ui/ErrorState.jsx";
import { Menu } from "../components/ui/Menu.jsx";
import { Pagination } from "../components/ui/Pagination.jsx";
import { RefreshButton } from "../components/ui/RefreshButton.jsx";
import { Tabs } from "../components/ui/Tabs.jsx";
import { useKeys } from "../features/keys/useKeys.js";
import {
  ALL,
  givenFilters,
  isFiltered,
  keyOptions,
  readFilters,
  RESULTS,
  UNKNOWN_KEY,
} from "../features/logs/logFilters.js";
import { LogTable } from "../features/logs/LogTable.jsx";
import { NoRequests } from "../features/logs/NoRequests.jsx";
import { useLogs } from "../features/logs/useLogs.js";
import { focusPageHeading } from "../lib/focus.js";
import { useLoadState } from "../lib/useLoadState.js";
import { useNow } from "../lib/useNow.js";

const NO_FILTERS = { keyId: ALL, result: ALL };

export default function LogsPage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const query = useLogs(givenFilters(filters), { keepRows: true });
  const { data, isFetching, isPlaceholderData } = query;
  const { loading, failed, lastError, retry } = useLoadState(query);
  const keysQuery = useKeys();
  const now = useNow();

  // The logs have only the id of a key. Without the list of keys, the requests
  // still show.
  const keys = keysQuery.data ?? [];
  const keyName = (id) =>
    keys.find((key) => key.id === id)?.name ??
    (keysQuery.isPending ? undefined : UNKNOWN_KEY);

  // Another filter starts at page 1 again. The page stays where it is, so
  // "Next" can be pressed again.
  function change(changes, options) {
    setParams(givenFilters({ ...filters, page: 1, ...changes }), {
      preventScrollReset: true,
      ...options,
    });
  }

  // A page after the last one, for example from an old link, has no rows.
  const lastPage = isPlaceholderData ? undefined : data?.totalPages;
  const isTooFar = lastPage > 0 && filters.page > lastPage;
  useEffect(() => {
    if (isTooFar) change({ page: lastPage }, { replace: true });
  });

  const isEmpty = data?.logs.length === 0 && !isPlaceholderData && !isTooFar;

  return (
    <div
      className="grid grid-cols-1 gap-7"
      aria-busy={loading || isPlaceholderData}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <PageTitle>Logs</PageTitle>
          <p className="mt-1 text-muted">
            Every request from the last 30 days, newest first
          </p>
        </div>
        <div className="flex items-center gap-2.5 max-[860px]:w-full max-[860px]:gap-2">
          <Menu
            label="Show key"
            options={keyOptions(keys, filters.keyId)}
            value={filters.keyId}
            onChange={(keyId) => change({ keyId })}
            width={230}
            openWidth="max(100%, 230px)"
            className="max-[860px]:w-36.5!"
          />
          <RefreshButton
            loading={isFetching}
            onClick={() => {
              query.refetch();
              keysQuery.refetch();
            }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Tabs
          label="Result"
          options={RESULTS}
          value={filters.result}
          onChange={(result) => change({ result })}
          className="w-86 max-[860px]:w-full"
        />
        <p role="status" className="min-h-6 text-muted">
          {isFetching && "Loading…"}
        </p>
      </div>
      {failed ? (
        <ErrorState
          title="We couldn’t load the logs"
          requestId={lastError.requestId}
          retrying={isFetching}
          onRetry={retry}
        />
      ) : isEmpty ? (
        isFiltered(filters) ? (
          <div className="border-t border-line pt-8">
            <h2>No requests match</h2>
            <p className="mt-2 mb-3 text-muted">
              Try another key or result, or show every request.
            </p>
            <Button
              variant="link"
              onClick={() => {
                change(NO_FILTERS);
                focusPageHeading(); // the button goes away
              }}
            >
              Show all requests
            </Button>
          </div>
        ) : (
          <NoRequests />
        )
      ) : (
        <div className="grid grid-cols-1 gap-6">
          <LogTable
            logs={data?.logs}
            loading={loading || isPlaceholderData}
            keyName={keyName}
            now={now}
          />
          {data && (
            <Pagination
              page={Math.min(filters.page, data.totalPages)}
              pages={data.totalPages}
              onChange={(page) => change({ page })}
            />
          )}
        </div>
      )}
    </div>
  );
}
