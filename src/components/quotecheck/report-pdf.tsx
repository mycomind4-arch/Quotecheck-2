import { Document, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { Analysis, Finding, LedgerRow } from "@/lib/quotecheck-engine/types";

const styles = StyleSheet.create({
  page: {
    paddingTop: 42,
    paddingBottom: 48,
    paddingHorizontal: 42,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#1f2937",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    marginBottom: 22,
  },
  brand: { fontSize: 14, fontFamily: "Helvetica-Bold", color: "#172f3a" },
  eyebrow: { fontSize: 7, color: "#64748b", letterSpacing: 1.1, textTransform: "uppercase" },
  title: { fontSize: 24, fontFamily: "Helvetica-Bold", color: "#172f3a", marginBottom: 5 },
  muted: { color: "#64748b", lineHeight: 1.45 },
  summary: {
    padding: 16,
    borderWidth: 1,
    borderColor: "#d9e2e6",
    borderRadius: 7,
    marginTop: 16,
    marginBottom: 18,
  },
  statRow: { flexDirection: "row", marginTop: 14, gap: 12 },
  stat: { flexGrow: 1, flexBasis: 0, borderTopWidth: 1, borderTopColor: "#e5e7eb", paddingTop: 8 },
  statValue: { marginTop: 4, fontSize: 15, fontFamily: "Helvetica-Bold", color: "#172f3a" },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: "#172f3a",
    marginTop: 16,
    marginBottom: 9,
  },
  finding: {
    padding: 11,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 6,
    marginBottom: 8,
  },
  findingTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", marginBottom: 5, color: "#172f3a" },
  findingMeta: { color: "#64748b", fontSize: 7, marginBottom: 6, textTransform: "uppercase" },
  quote: {
    padding: 8,
    backgroundColor: "#f7f5ef",
    borderLeftWidth: 2,
    borderLeftColor: "#b68d49",
    marginTop: 7,
    marginBottom: 7,
    lineHeight: 1.4,
  },
  question: { marginTop: 5, color: "#334155", lineHeight: 1.4 },
  ledgerHeader: { flexDirection: "row", backgroundColor: "#f1f5f9", padding: 7, marginTop: 5 },
  ledgerRow: {
    flexDirection: "row",
    paddingVertical: 7,
    paddingHorizontal: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#eef2f7",
  },
  desc: { flexGrow: 1, flexBasis: 0, paddingRight: 8 },
  type: { width: 88, color: "#64748b", fontSize: 7, textTransform: "uppercase" },
  amount: { width: 86, textAlign: "right", fontFamily: "Courier", fontSize: 8 },
  rec: { padding: 9, borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 5, marginBottom: 7 },
  recTitle: { fontSize: 9, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 42,
    right: 42,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    flexDirection: "row",
    justifyContent: "space-between",
    color: "#94a3b8",
    fontSize: 7,
  },
  warning: { marginTop: 13, fontSize: 7, lineHeight: 1.45, color: "#64748b" },
});

const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

function Header() {
  return (
    <View style={styles.header} fixed>
      <Text style={styles.brand}>QuoteCheck.</Text>
      <Text style={styles.eyebrow}>Contractor quote investigation</Text>
    </View>
  );
}

function Footer() {
  return (
    <View style={styles.footer} fixed>
      <Text>Prepared by QuoteCheck · Local-first document analysis</Text>
      <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  );
}

function FindingBlock({ finding }: { finding: Finding }) {
  return (
    <View style={styles.finding} wrap={false}>
      <Text style={styles.findingTitle}>{finding.title}</Text>
      <Text style={styles.findingMeta}>
        {finding.severity} · {finding.kind.replaceAll("_", " ")}
        {finding.page ? ` · page ${finding.page}` : ""}
        {finding.ai ? " · AI-assisted, source quote verified" : ""}
      </Text>
      {finding.quote ? <Text style={styles.quote}>“{finding.quote}”</Text> : null}
      <Text style={{ lineHeight: 1.4 }}>{finding.why}</Text>
      {finding.ask ? <Text style={styles.question}>Question to ask: {finding.ask}</Text> : null}
    </View>
  );
}

function LedgerLine({ row }: { row: LedgerRow }) {
  return (
    <View style={styles.ledgerRow} wrap={false}>
      <Text style={styles.desc}>
        {row.description} · p.{row.evidence.page}
      </Text>
      <Text style={styles.type}>{row.type.replaceAll("_", " ")}</Text>
      <Text style={styles.amount}>{money(row.cents)}</Text>
    </View>
  );
}

function ReportDocument({ analysis }: { analysis: Analysis }) {
  const total = analysis.ledger.printedTotalCents ?? analysis.ledger.calculatedTotalCents;
  const vendor = analysis.meta.vendor ?? analysis.fileName;
  const findings = [...analysis.findings].sort((a, b) => {
    const order = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
    return order[a.severity] - order[b.severity];
  });

  return (
    <Document
      title={`QuoteCheck report - ${vendor}`}
      author="QuoteCheck"
      subject="Contractor quote analysis and evidence report"
    >
      <Page size="LETTER" style={styles.page} wrap>
        <Header />
        <Text style={styles.eyebrow}>Investigation report</Text>
        <Text style={styles.title}>
          {analysis.meta.project ?? `${analysis.meta.tradeLabel} estimate`}
        </Text>
        <Text style={styles.muted}>
          {vendor}
          {analysis.meta.quoteNumber ? ` · Quote ${analysis.meta.quoteNumber}` : ""}
          {analysis.meta.date ? ` · ${analysis.meta.date}` : ""}
        </Text>

        <View style={styles.summary}>
          <Text style={styles.eyebrow}>QuoteCheck trust score</Text>
          <Text
            style={{ fontSize: 30, fontFamily: "Helvetica-Bold", marginTop: 5, color: "#172f3a" }}
          >
            {analysis.score.value}/100 · Grade {analysis.score.grade}
          </Text>
          <Text style={{ marginTop: 7, lineHeight: 1.45 }}>{analysis.score.verdict}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.eyebrow}>Quoted total</Text>
              <Text style={styles.statValue}>{money(total)}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.eyebrow}>Pre-tax amount</Text>
              <Text style={styles.statValue}>{money(analysis.ledger.pretaxCents)}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.eyebrow}>Findings</Text>
              <Text style={styles.statValue}>
                {findings.filter((f) => f.severity !== "info").length}
              </Text>
            </View>
          </View>
        </View>

        {analysis.warnings.length ? (
          <View
            style={{ padding: 9, backgroundColor: "#fff8e7", borderRadius: 5, marginBottom: 10 }}
          >
            {analysis.warnings.map((warning) => (
              <Text key={warning} style={{ color: "#805c16", marginBottom: 3 }}>
                {warning}
              </Text>
            ))}
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Investigation findings</Text>
        {findings.length ? (
          findings.map((finding) => <FindingBlock key={finding.id} finding={finding} />)
        ) : (
          <Text style={styles.muted}>
            No findings were flagged by the current checks. This does not guarantee that the quote
            is complete or correct.
          </Text>
        )}

        <Text style={styles.sectionTitle}>Line-item ledger</Text>
        <Text style={styles.muted}>
          Every amount is classified before reconciliation. Subtotals, taxes, totals and payments
          are checkpoints, not additional charges.
        </Text>
        <View style={styles.ledgerHeader} minPresenceAhead={24}>
          <Text style={[styles.desc, styles.eyebrow]}>Description</Text>
          <Text style={[styles.type, styles.eyebrow]}>Type</Text>
          <Text style={[styles.amount, styles.eyebrow]}>Amount</Text>
        </View>
        {analysis.rows.map((row) => (
          <LedgerLine key={row.evidence.id} row={row} />
        ))}

        <Text style={styles.sectionTitle}>Reconciliation checks</Text>
        {analysis.ledger.reconciliations.map((item) => (
          <View key={item.id} style={styles.rec} wrap={false}>
            <Text style={styles.recTitle}>
              {item.label} · {item.status.toUpperCase()}
            </Text>
            <Text style={styles.muted}>{item.detail}</Text>
            <Text style={{ marginTop: 5, fontFamily: "Courier", fontSize: 8 }}>
              Expected {money(item.expectedCents)} Observed {money(item.actualCents)} Difference{" "}
              {money(item.deltaCents)}
            </Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Questions to ask the contractor</Text>
        {analysis.questions.length ? (
          analysis.questions.map((question, index) => (
            <Text key={question} style={{ marginBottom: 7, lineHeight: 1.4 }}>
              {String(index + 1).padStart(2, "0")}. {question}
            </Text>
          ))
        ) : (
          <Text style={styles.muted}>
            No follow-up questions were generated from the current findings.
          </Text>
        )}

        <Text style={styles.warning}>
          QuoteCheck is a document-reading aid, not legal, financial, construction, or professional
          inspection advice. Verify all amounts and source quotations against the original signed
          document. AI-assisted findings are supplemental and never modify the deterministic ledger
          or score.
        </Text>
        <Footer />
      </Page>
    </Document>
  );
}

export async function downloadAnalysisPdf(analysis: Analysis): Promise<void> {
  const blob = await pdf(<ReportDocument analysis={analysis} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName =
    (analysis.meta.vendor ?? analysis.fileName)
      .replace(/[^a-z0-9-_]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "quote";
  link.href = url;
  link.download = `QuoteCheck-${safeName}-report.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
