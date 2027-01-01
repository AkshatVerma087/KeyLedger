import { useState } from "react";
import { Button } from "../components/ui/Button.jsx";
import { Dialog } from "../components/ui/Dialog.jsx";
import { ProgressButton } from "../components/ui/ProgressButton.jsx";
import { explainLogoutError } from "../features/auth/authErrors.js";
import {
  useLogout,
  useLogoutEverywhere,
  useUser,
} from "../features/auth/useAuth.js";
import { useTabTitle } from "../lib/useTabTitle.js";

const EVERY_DEVICE =
  "Every device is logged out, including this one. Your API keys keep working.";

export default function ProfilePage() {
  const { username } = useUser();
  const logout = useLogout();
  const everywhere = useLogoutEverywhere();
  useTabTitle("Profile | APILedger");

  return (
    <div className="reveal">
      <h1
        translate="no"
        className="text-[clamp(2.875rem,6vw,5.25rem)] font-[350] tracking-[-.045em] wrap-anywhere"
      >
        {username}
      </h1>
      <div className="mt-8 min-[861px]:max-w-112">
        <ProgressButton
          status={logout.status}
          disabled={everywhere.isPending}
          onClick={() => logout.mutate()}
        >
          Log out
        </ProgressButton>
        <LogoutError error={logout.error} className="mt-2" />
      </div>
      <LogoutEverywhere request={everywhere} disabled={logout.isPending} />
    </div>
  );
}

function LogoutEverywhere({ request, disabled }) {
  const [asking, setAsking] = useState(false);

  // An old error goes when the dialog opens or closes. A request that still
  // runs is kept: Cancel does not stop it, so its error then shows on the page.
  function show(open) {
    if (!request.isPending) request.reset();
    setAsking(open);
  }

  return (
    <section
      aria-labelledby="everywhere"
      className="mt-12 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-line pt-7"
    >
      <div>
        <h2 id="everywhere">Log out everywhere</h2>
        <p className="mt-1.5 text-muted">{EVERY_DEVICE}</p>
        <LogoutError error={asking ? null : request.error} className="mt-2" />
      </div>
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => show(true)}
      >
        Log out everywhere
      </Button>
      <Dialog
        open={asking}
        onClose={() => show(false)}
        title="Log out everywhere?"
        description={EVERY_DEVICE}
        locked={request.isPending}
        action={
          <ProgressButton
            variant="accent"
            status={request.status}
            onClick={() => request.mutate()}
          >
            Log out all
          </ProgressButton>
        }
      >
        <LogoutError error={request.error} />
      </Dialog>
    </section>
  );
}

function LogoutError({ error, className }) {
  return (
    // Always on the page, so screen readers notice the message.
    <div role="alert" className={className}>
      {error && (
        <p className="text-small wrap-anywhere text-error">
          {explainLogoutError(error)}
        </p>
      )}
    </div>
  );
}
