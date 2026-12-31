import { useMutation } from "@tanstack/react-query";
import { useNavigate, useRevalidator, useRouteLoaderData } from "react-router";
import { login, logout, logoutEverywhere, signup } from "./authApi.js";
import { endSession, startSession } from "./session.js";

export const LOGGED_IN_ROUTE = "logged-in";

// The current user, on the pages that need a login. It is the saved user that
// the login check found, so it is always there, also in the moment of logout.
export const useUser = () => useRouteLoaderData(LOGGED_IN_ROUTE).user;

// Afterwards the check on /auth runs again and opens the page they wanted.
function useEnter(enter) {
  const { revalidate } = useRevalidator();
  return useMutation({
    mutationFn: enter,
    // Do not keep the password in memory after the form is gone.
    gcTime: 0,
    onSuccess: (user) => {
      startSession(user);
      return revalidate();
    },
  });
}

export const useLogin = () => useEnter(login);
export const useSignup = () => useEnter(signup);

// If the logout fails the session is still active, so the user stays logged
// in and the page shows the error.
function useLeave(leave) {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: leave,
    onSuccess: () => {
      endSession();
      return navigate("/auth");
    },
  });
}

export const useLogout = () => useLeave(logout);
export const useLogoutEverywhere = () => useLeave(logoutEverywhere);
