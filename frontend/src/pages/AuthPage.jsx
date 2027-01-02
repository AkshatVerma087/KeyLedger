import { useState } from "react";
import { useSearchParams } from "react-router";
import { AuthForm } from "../features/auth/AuthForm.jsx";
import { useTabTitle } from "../lib/useTabTitle.js";

const WORDS = {
  login: {
    tab: "Log in | APILedger",
    title: "Welcome back",
    text: "See your keys and who is using them.",
  },
  signup: {
    tab: "Sign up | APILedger",
    title: "Make your first key today",
    text: "You only need a username and a password.",
  },
};

export default function AuthPage() {
  // "Create your first key" on the landing page opens /auth?tab=signup.
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(
    searchParams.get("tab") === "signup" ? "signup" : "login",
  );
  const { tab, title, text } = WORDS[mode];
  useTabTitle(tab);

  return (
    // The swinging tag must not make the page scroll sideways. The gutters are
    // inside, so they are not cut off.
    <div className="-mx-gutter grid items-center gap-10 overflow-x-clip px-gutter pt-[clamp(20px,4vw,64px)] pb-2 min-[861px]:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] min-[861px]:gap-x-[clamp(40px,7vw,110px)]">
      {/* The key makes the words rise in again for the other tab. */}
      <div key={mode} className="animate-rise">
        <h1 className="text-[clamp(3.125rem,8.9vw,8rem)] leading-[.98] font-[350] tracking-[-.045em]">
          {title}
        </h1>
        <p className="mt-[clamp(20px,2.6vw,38px)] text-intro tracking-[-.02em]">
          {text}
        </p>
      </div>
      <AuthForm mode={mode} onModeChange={setMode} />
    </div>
  );
}
