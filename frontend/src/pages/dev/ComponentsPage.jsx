import { cx } from "../../lib/cx.js";
import { DataDemo } from "./DataDemo.jsx";
import { FormsDemo } from "./FormsDemo.jsx";
import { PopupsDemo } from "./PopupsDemo.jsx";

/*
  Every shared component in every state, on a dark and a light area.
  Development only: routes.jsx leaves this page out of the production build.
*/
export default function ComponentsPage() {
  return (
    <main className="lg:grid lg:grid-cols-2">
      {["dark", "light"].map((area) => (
        <div
          key={area}
          data-area={area}
          className={cx(area, "min-w-0 px-gutter py-10")}
        >
          <h1 className="mb-8 text-title">Components on {area}</h1>
          <h2 className="mb-4 text-section">1. Forms and buttons</h2>
          <FormsDemo area={area} />
          <h2 className="mt-10 mb-4 text-section">2. Pop-ups and feedback</h2>
          <PopupsDemo />
          <h2 className="mt-10 mb-4 text-section">3. Showing data</h2>
          <DataDemo area={area} />
        </div>
      ))}
    </main>
  );
}
