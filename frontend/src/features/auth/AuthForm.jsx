import { useId, useRef, useState } from "react";
import { Tag } from "../../components/ui/KeyTag.jsx";
import { ProgressButton } from "../../components/ui/ProgressButton.jsx";
import { Tabs } from "../../components/ui/Tabs.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { cx } from "../../lib/cx.js";
import { formatCountdown,useCountdown } from "../../lib/useCountdown.js";
import { checkFields, explainError } from "./authErrors.js";
import { useLogin, useSignup } from "./useAuth.js";

// The tag swings until it hangs still, and shakes when the server says no.
const TAG_MOTION = `
  @keyframes tag-settle {
    0% { transform: rotate(-7deg) translateY(-40px); opacity: 0; }
    40% { transform: rotate(3.5deg); opacity: 1; }
    70% { transform: rotate(-1.2deg); }
    100% { transform: none; }
  }
  @keyframes tag-shake {
    20% { transform: rotate(-2.2deg); }
    50% { transform: rotate(1.8deg); }
    80% { transform: rotate(-.8deg); }
  }
`;

// Where the cord meets the top of the column. It starts higher than that.
const PIVOT = "origin-[50%_30px] min-[861px]:origin-[50%_120px]";

// One form for both tabs, so what you typed stays when you switch.
// mode: "login" or "signup"
export function AuthForm({ mode, onModeChange }) {
  const panelId = useId();
  const [errors, setErrors] = useState({}); // { username, password, form }
  const [refused, setRefused] = useState(false);
  const lock = useCountdown();
  const login = useLogin();
  const signup = useSignup();
  const isLogin = mode === "login";
  const isLocked = lock.secondsLeft > 0;
  const request = isLogin ? login : signup;

  // A ref, because request.status changes a moment after the submit. A second
  // submit in that moment must be ignored too.
  const running = useRef(false);

  // The message about the timer goes when the timer ends.
  const [wasLocked, setWasLocked] = useState(false);
  if (wasLocked !== isLocked) {
    setWasLocked(isLocked);
    if (!isLocked) setErrors({});
  }

  function changeMode(next) {
    if (running.current) return;
    lock.stop();
    setErrors({}); // they are not about the other tab
    onModeChange(next);
  }

  // The message of a field goes as soon as you change that field.
  const clearError = (field) =>
    setErrors((current) => ({ ...current, [field]: undefined }));

  // The backend may have locked only the other username, so let this one try.
  function changeUsername() {
    lock.stop();
    clearError("username");
  }

  function submit(event) {
    event.preventDefault();
    if (running.current || isLocked) return;

    const form = event.currentTarget;
    const { username, password } = form.elements;
    const details = { username: username.value, password: password.value };

    const found = checkFields(mode, details);
    setErrors(found);
    setRefused(false);
    if (found.username) return username.focus();
    if (found.password) return password.focus();

    running.current = true;
    request.mutate(details, {
      onError: (error) => {
        const answer = explainError(mode, error);
        setErrors(answer);
        setRefused(true);
        if (error.code === "TOO_MANY_ATTEMPTS" && error.retryAfter)
          lock.start(error.retryAfter);
        if (answer.username) username.focus();
        else if (answer.password || error.code === "INVALID_CREDENTIALS")
          password.focus();
      },
      onSettled: () => {
        running.current = false;
      },
    });
  }

  const label = isLogin ? "Log in" : "Create account";

  return (
    // The cord reaches up past the top of the column, into the header. Only the
    // paper takes clicks, or this box would cover the link there.
    <div
      className={cx(
        PIVOT,
        "pointer-events-none -mt-7.5 animate-[tag-settle_1.4s_var(--ease-glide)] [--cord:58px] min-[861px]:-mt-30 min-[861px]:[--cord:204px]",
      )}
    >
      <style>{TAG_MOTION}</style>
      {/* Its own element: on the one above, the end of a shake would start the
          swing again. */}
      <div
        className={cx(
          PIVOT,
          refused && "animate-[tag-shake_.5s_var(--ease-glide)]",
        )}
      >
        <Tag size="lg" cord="var(--cord)" className="pointer-events-auto">
          <Tabs
            label="Log in or sign up"
            options={[
              { value: "login", label: "Log in", panelId },
              { value: "signup", label: "Sign up", panelId },
            ]}
            value={mode}
            onChange={changeMode}
            className="w-full"
          />
          <form
            id={panelId}
            role="tabpanel"
            aria-label={isLogin ? "Log in" : "Sign up"}
            // post: if this is ever sent without our code, the password must
            // not end up in the address.
            method="post"
            onSubmit={submit}
            className="mt-6 grid gap-3.5"
          >
            <TextField
              label="Username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              error={errors.username}
              onChange={changeUsername}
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
            <ProgressButton
              type="submit"
              variant="accent"
              status={request.status}
              disabled={isLocked}
            >
              {isLocked ? (
                <span className="tabular-nums">
                  Try again in {formatCountdown(lock.secondsLeft)}
                </span>
              ) : (
                label
              )}
            </ProgressButton>
          </form>
        </Tag>
      </div>
    </div>
  );
}
