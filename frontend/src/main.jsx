import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { Providers } from "./app/providers.jsx";
import { router } from "./app/routes.jsx";
import { whenStyled } from "./lib/startup.js";
import "./styles/index.css";

whenStyled(() => {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    </StrictMode>,
  );
});
