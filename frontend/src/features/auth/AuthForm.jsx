import { useId, useRef } from "react";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { useLogin, useSignup } from "./useAuth.js";

// One form for both tabs, so what you typed stays when you switch.
// mode: "login" or "signup"
export function AuthForm({ mode, onModeChange }) {
  const panelId = useId();
  const login = useLogin();
  const signup = useSignup();
  const isLogin = mode === "login";
  const request = isLogin ? login : signup;

  // A ref, because request.status changes a moment after the submit. A second
  // submit in that moment must be ignored too.
  const running = useRef(false);

  function changeMode(next) {
    if (running.current) return;
    request.reset(); // its error is not about the other tab
    onModeChange(next);
  }

  function submit(event) {
    event.preventDefault();
    if (running.current) return;
    running.current = true;

    const fields = new FormData(event.currentTarget);
    request.mutate(
      { username: fields.get("username"), password: fields.get("password") },
      {
        onSettled: () => {
          running.current = false;
        },
      },
    );
  }

  return (
    <div className="grid max-w-90 gap-6">
      <Tabs
        label="Log in or sign up"
        options={[
          { value: "login", label: "Log in", panelId },
          { value: "signup", label: "Sign up", panelId },
        ]}
        value={mode}
        onChange={changeMode}
      />
      <form
        id={panelId}
        role="tabpanel"
        aria-label={isLogin ? "Log in" : "Sign up"}
        // post: if this is ever sent without our code, the password must not
        // end up in the address.
        method="post"
        onSubmit={submit}
        className="grid gap-3"
      >
        <TextField
          label="Username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          revealLabel="Show password"
        />
        <ProgressButton type="submit" status={request.status}>
          {isLogin ? "Log in" : "Sign up"}
        </ProgressButton>
        <p role="alert" className="min-h-5.5 text-small text-error">
          {request.error?.message}
        </p>
      </form>
    </div>
  );
}
