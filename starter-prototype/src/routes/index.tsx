import { createFileRoute } from "@tanstack/react-router";
import { appConfig } from "../app-config";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <main className="page">
      <p className="eyebrow">MYCOMIND STARTER</p>
      <h1>{appConfig.name}</h1>
      <p>{appConfig.description}</p>
      <section className="status" aria-label="Starter status">
        <span className="status-dot" />
        <span>TanStack Start application shell loaded</span>
      </section>
    </main>
  );
}
