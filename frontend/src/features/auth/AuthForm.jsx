import { useId, useRef, useState } from "react";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { checkFields, explainError } from "./authErrors.js";
import { useLogin, useSignup } from "./useAuth.js";

// One form for both tabs, so what you typed stays when you switch.
// mode: "login" or "signup"
export function AuthForm({ mode, onModeChange }) {
  const panelId = useId();
  const [errors, setErrors] = useState({}); // { username, password, form }
  const login = useLogin();
  const signup = useSignup();
  const isLogin = mode === "login";
  const request = isLogin ? login : signup;

  // A ref, because request.status changes a moment after the submit. A second
  // submit in that moment must be ignored too.
  const running = useRef(false);

  function changeMode(next) {
    if (running.current) return;
    setErrors({}); // they are not about the other tab
    onModeChange(next);
  }

  // The message of a field goes as soon as you change that field.
  const clearError = (field) =>
    setErrors((current) => ({ ...current, [field]: undefined }));

  function submit(event) {
    event.preventDefault();
    if (running.current) return;

    const form = event.currentTarget;
    const { username, password } = form.elements;
    const details = { username: username.value, password: password.value };

    const found = checkFields(mode, details);
    setErrors(found);
    if (found.username) return username.focus();
    if (found.password) return password.focus();

    running.current = true;
    request.mutate(details, {
      onError: (error) => {
        const answer = explainError(mode, error);
        setErrors(answer);
        if (answer.username) username.focus();
        else if (answer.password || error.code === "INVALID_CREDENTIALS")
          password.focus();
      },
      onSettled: () => {
        running.current = false;
      },
    });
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
          error={errors.username}
          onChange={() => clearError("username")}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          revealLabel="Show password"
          error={errors.password}
          onChange={() => clearError("password")}
        />
        {/* Room for two lines, so a message does not move the button. */}
        <p
          role="alert"
          className="min-h-11 text-small leading-5.5 wrap-anywhere text-error"
        >
          {errors.form}
        </p>
        <ProgressButton type="submit" status={request.status}>
          {isLogin ? "Log in" : "Sign up"}
        </ProgressButton>
      </form>
    </div>
  );
}
