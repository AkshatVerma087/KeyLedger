import { useState } from "react";
import { PageTitle } from "../components/layout/PageTitle.jsx";
import { AuthForm } from "../features/auth/AuthForm.jsx";

export default function AuthPage() {
  const [mode, setMode] = useState("login");

  return (
    <div className="grid gap-6">
      {mode === "login" ? (
        <PageTitle tab="Log in | APILedger">Welcome back</PageTitle>
      ) : (
        <PageTitle tab="Sign up | APILedger">Create your account</PageTitle>
      )}
      <AuthForm mode={mode} onModeChange={setMode} />
    </div>
  );
}
