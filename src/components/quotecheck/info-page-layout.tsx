import { Brand } from "@/components/quotecheck/report";

const links = [
  ["How it works", "/how-it-works"],
  ["What we check", "/what-we-check"],
  ["Samples", "/samples"],
  ["FAQ", "/faq"],
];

export function InfoPageLayout({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <div className="site min-h-screen">
      <header className="site-header">
        <div className="page-width nav-inner">
          <a href="/" aria-label="QuoteCheck home">
            <Brand />
          </a>
          <nav className="nav-links" aria-label="Main navigation">
            {links.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <a className="btn-primary" href="/#check-quote">
            Check my quote
          </a>
        </div>
      </header>
      <main className="page-width py-12 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-ink sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft">{intro}</p>
          <div className="mt-10 space-y-8">{children}</div>
        </div>
      </main>
      <footer className="page-width footer">
        <div>
          <a href="/" aria-label="QuoteCheck home">
            <Brand />
          </a>
          <p>Read the quote. Not just the number.</p>
        </div>
        <nav className="footer-notes flex flex-wrap gap-x-5 gap-y-2" aria-label="Footer navigation">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/contact">Contact</a>
          <a href="/what-we-check">What we check</a>
        </nav>
      </footer>
    </div>
  );
}

export function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-6">
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">{children}</div>
    </section>
  );
}
