import { useState } from "react";
import { PageTitle } from "../components/layout/PageTitle.jsx";
import { Button } from "../components/ui/Button.jsx";
import { ErrorState } from "../components/ui/ErrorState.jsx";
import { Menu } from "../components/ui/Menu.jsx";
import { SearchField } from "../components/ui/SearchField.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { Tabs } from "../components/ui/Tabs.jsx";
import { useToast } from "../components/ui/Toast.jsx";
import { CreateKey } from "../features/keys/CreateKey.jsx";
import { KeyList } from "../features/keys/KeyList.jsx";
import { KeyRack } from "../features/keys/KeyRack.jsx";
import {
  countText,
  findKeys,
  nothingFoundTitle,
  SHOW,
} from "../features/keys/keyText.js";
import { NoKeys } from "../features/keys/NoKeys.jsx";
import { useHeldKeys } from "../features/keys/useHold.js";
import { useIsChangingKey, useKeys } from "../features/keys/useKeys.js";
import { focusPageHeading } from "../lib/focus.js";
import { useLoadState } from "../lib/useLoadState.js";
import { useNow } from "../lib/useNow.js";

const ALL = { show: "all", search: "" };
const VIEWS = [
  { value: "tags", label: "Tags" },
  { value: "list", label: "List" },
];

// Hidden behind the skeletons, so only their length matters.
const STAND_INS = ["Rahul’s travel app", "Farming app", "Old test key"].map(
  (name) => ({
    name,
    prefix: "al_live_Tcvu",
    scopes: ["read"],
    limitPerMinute: 60,
    status: "active",
  }),
);

export default function KeysPage() {
  const query = useKeys();
  const { data: keys, isFetching } = query;
  const { loading, failed, lastError, retry } = useLoadState(query);
  const [creating, setCreating] = useState(false);
  const [view, setView] = useState("tags");
  const [filter, setFilter] = useState(ALL);
  const [timesCleared, setTimesCleared] = useState(0);
  const now = useNow();

  const { heldIds, hold } = useHeldKeys();
  const changing = useIsChangingKey();
  const showToast = useToast();

  const found = keys && findKeys(keys, filter, now);
  const shown = keys
    ? keys.filter((key) => found.includes(key) || heldIds.includes(key.id))
    : STAND_INS;
  const isFiltered = filter.show !== "all" || filter.search.trim() !== "";
  // Without keys there is nothing to filter.
  const hasControls = !failed && keys?.length !== 0;

  function showAll() {
    setFilter(ALL);
    setTimesCleared((times) => times + 1);
  }

  // The other view has its own dialogs, so a new full key would be lost.
  function changeView(next) {
    if (changing) showToast("Wait until your key has changed");
    else setView(next);
  }

  return (
    // grid-cols-1: the open search or a long name must not widen the page.
    <div className="grid grid-cols-1 gap-7" aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <PageTitle>API Keys</PageTitle>
          <p className="mt-1 min-h-6 text-muted">
            {!failed && (
              <Skeleton loading={loading}>
                {keys ? countText(keys, now) : "2 working"}
              </Skeleton>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2.5 max-[860px]:w-full max-[860px]:gap-2">
          {hasControls && (
            <Menu
              label="Show keys"
              options={SHOW}
              value={filter.show}
              onChange={(show) => setFilter({ ...filter, show })}
              openWidth="100%"
              className="max-[860px]:w-36.5!"
            />
          )}
          <CreateKey
            open={creating}
            onOpenChange={setCreating}
            onCreated={showAll}
          />
        </div>
      </div>
      {hasControls && (
        <div className="flex items-center justify-between gap-4">
          <Tabs
            label="Layout"
            options={VIEWS}
            value={view}
            onChange={changeView}
            className="w-48 shrink-0"
          />
          <SearchField
            // A new one is closed again.
            key={timesCleared}
            label="Search keys"
            placeholder="Search keys…"
            value={filter.search}
            onChange={(search) => setFilter({ ...filter, search })}
          />
        </div>
      )}
      <p role="status" className="sr-only">
        {loading && "Loading your keys"}
        {keys && isFiltered && `${shown.length} of ${keys.length} keys shown`}
      </p>
      {failed ? (
        <ErrorState
          title="We couldn’t load your keys"
          requestId={lastError.requestId}
          retrying={isFetching}
          onRetry={retry}
        />
      ) : keys?.length === 0 ? (
        <NoKeys onCreate={() => setCreating(true)} />
      ) : (
        // At least as high as a row of tags, so the page does not jump when a
        // search finds nothing.
        <div className="min-h-117.5">
          {view === "tags" ? (
            <KeyRack
              keys={keys ?? STAND_INS}
              shown={shown}
              loading={loading}
              now={now}
              hold={hold}
            />
          ) : (
            <KeyList keys={shown} loading={loading} now={now} hold={hold} />
          )}
          {shown.length === 0 && (
            <div className="pt-8">
              <h2 className="text-heading wrap-anywhere">
                {nothingFoundTitle(filter.search)}
              </h2>
              <p className="mt-2 mb-3 text-muted">
                Try another name, or show every key.
              </p>
              <Button
                variant="link"
                onClick={() => {
                  showAll();
                  focusPageHeading(); // the button goes away
                }}
              >
                Show all keys
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}