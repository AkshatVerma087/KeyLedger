import { useState } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { Card } from "../../components/ui/Card.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { ErrorState } from "../../components/ui/ErrorState.jsx";
import { KeyTag, Tag } from "../../components/ui/KeyTag.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { RefreshButton } from "../../components/ui/RefreshButton.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { StatusLabel } from "../../components/ui/StatusLabel.jsx";
import { Toggle } from "../../components/ui/Toggle.jsx";
import { Example, useFakeRequest } from "./Example.jsx";

const facts = (status) => [
  { label: "Status", value: status },
  { label: "Can", value: "Read" },
  { label: "Limit", value: "60 a minute" },
];

export function DataDemo({ area }) {
  return (
    <>
      <Example title="Card">
        {["light", "dark", "accent"].map((tone) => (
          <Card key={tone} tone={tone} className="w-full sm:w-auto sm:flex-1">
            <h4 className="text-heading">Card, {tone}</h4>
            <p className="mt-2 text-muted">Muted text on the card.</p>
          </Card>
        ))}
      </Example>

      <Example title="KeyTag">
        <div className="grid w-full gap-6 sm:grid-cols-2">
          <KeyTag
            heading="h4"
            tone={area === "light" ? "dark" : "light"}
            cord={44}
            name="Travel app"
            prefix="al_live_Tcvu…"
            facts={facts(<StatusLabel>Active</StatusLabel>)}
          >
            <Button variant="outline">Rotate</Button>
            <Button variant="outline">Revoke</Button>
          </KeyTag>
          <KeyTag
            heading="h4"
            tone={area === "light" ? "dark" : "light"}
            cord={84}
            name="Farming app"
            prefix="al_live_m8Qz…"
            facts={facts(<StatusLabel attention>Expires 10 Jan</StatusLabel>)}
          />
          <KeyTag
            heading="h4"
            tone="dark"
            cord={24}
            name="Old test key"
            prefix="al_live_4hRw…"
            facts={facts(<StatusLabel>Revoked</StatusLabel>)}
          >
            <p className="text-muted">This key can’t be used again.</p>
          </KeyTag>
        </div>
      </Example>

      <Example title="Tag, large">
        <div className="w-full max-w-115">
          <Tag
            size="lg"
            tone={area === "light" ? "dark" : "light"}
            cord="2.75rem"
          >
            A form goes here.
          </Tag>
        </div>
      </Example>

      <Example title="Tag, small">
        <div className="w-full max-w-100">
          <Tag size="sm" tone={area === "light" ? "dark" : "light"}>
            A short message goes here.
          </Tag>
        </div>
      </Example>

      <Example title="StatusLabel">
        <StatusLabel>Active</StatusLabel>
        <StatusLabel>Revoked</StatusLabel>
        <StatusLabel attention>Expires 10 Jan</StatusLabel>
      </Example>

      <SkeletonExample />

      <Example title="RefreshButton">
        <RefreshButton loading={false} onClick={() => {}} />
        <RefreshButton loading onClick={() => {}} />
      </Example>

      <Example title="Pagination">
        <PaginationExample />
      </Example>

      <Example title="EmptyState">
        <EmptyState
          heading="h4"
          title="Nothing here yet"
          text="One line about what will show up here."
          action={<Button variant="accent">What to do next</Button>}
        />
      </Example>

      <Example title="ErrorState">
        <ErrorExample />
      </Example>

      <Example title="EmptyState and ErrorState, compact">
        <div className="grid w-full max-w-115 gap-6">
          <EmptyState
            compact
            heading="h4"
            title="Nothing here yet"
            text="For a part of a page."
          />
          <ErrorExample compact />
        </div>
      </Example>
    </>
  );
}

function SkeletonExample() {
  const [loading, setLoading] = useState(true);
  return (
    <Example title="Skeleton">
      <div className="w-full">
        <Toggle
          label="Loading"
          checked={loading}
          onChange={setLoading}
          className="mb-4 max-w-90"
        />
        <div aria-busy={loading} data-test="skeleton-area">
          <p className="font-wide text-figure">
            <Skeleton loading={loading}>{loading ? "10,000" : "8,412"}</Skeleton>
          </p>
          <p className="mt-2 text-muted">
            <Skeleton loading={loading}>
              {loading ? "requests this week" : "requests this month"}
            </Skeleton>
          </p>
          <Card tone="light" className="mt-4">
            <Skeleton loading={loading}>
              {loading ? "Text on a light card" : "Weather app"}
            </Skeleton>
          </Card>
        </div>
      </div>
    </Example>
  );
}

function PaginationExample() {
  const [page, setPage] = useState(1);
  return <Pagination page={page} pages={3} onChange={setPage} />;
}

function ErrorExample({ compact }) {
  const request = useFakeRequest(1500, "error");
  return (
    <ErrorState
      compact={compact}
      heading="h4"
      requestId="9f1c2e4a"
      retrying={request.status === "pending"}
      onRetry={request.run}
    />
  );
}
