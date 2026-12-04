import { useRef, useState } from "react";
import { ArrowRight, FileText, LockKeyhole, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { validateFiles } from "@/lib/quotecheck-samples";
export function QuoteInput() {
  const [mode, setMode] = useState<"pdf" | "text">("pdf");
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  function addFiles(incoming: File[]) {
    const next = [...files, ...incoming];
    const error = validateFiles(next);
    if (error) {
      setMessage(error);
      return;
    }
    setFiles(next);
    setMessage("");
  }
  function submit() {
    if (mode === "text" && !text.trim()) {
      setMessage("Paste your quote text first.");
      return;
    }
    if (mode === "pdf" && !files.length) {
      setMessage("Choose at least one PDF first.");
      return;
    }
    setMessage(
      "Your quote stays on this device. Live quote analysis is not connected in this frontend; you can explore the sample reports below.",
    );
  }
  return (
    <section id="check-quote" className="quote-input-section page-width">
      <div className="upload-intro">
        <span className="eyebrow">YOUR QUOTE. YOUR CALL.</span>
        <h2>
          Before you sign,
          <br />
          read between the lines.
        </h2>
        <p>PDF or pasted text. Add up to four quotes to compare side by side.</p>
        <span className="privacy">
          <LockKeyhole size={13} /> Nothing is uploaded. Ever.
        </span>
      </div>
      <div className="upload-tool">
        <div className="input-tabs" role="tablist" aria-label="Quote input method">
          <Button
            variant="ghost"
            role="tab"
            aria-selected={mode === "pdf"}
            onClick={() => {
              setMode("pdf");
              setMessage("");
            }}
          >
            <Upload size={15} /> Upload PDF
          </Button>
          <Button
            variant="ghost"
            role="tab"
            aria-selected={mode === "text"}
            onClick={() => {
              setMode("text");
              setMessage("");
            }}
          >
            <FileText size={15} /> Paste text
          </Button>
        </div>
        {mode === "pdf" ? (
          <div
            className={`drop-zone ${dragging ? "is-dragging" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              addFiles(Array.from(event.dataTransfer.files));
            }}
          >
            <Upload size={25} strokeWidth={1.4} />
            <h3>Drop your quote here</h3>
            <p>or choose up to four PDF files</p>
            <Button variant="outline" onClick={() => input.current?.click()}>
              Choose PDF files <ArrowRight size={15} />
            </Button>
            <input
              type="file"
              ref={input}
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(event) => {
                addFiles(Array.from(event.target.files ?? []));
                event.target.value = "";
              }}
            />
            {files.map((file, index) => (
              <div className="selected-file" key={`${file.name}-${index}`}>
                <FileText size={15} />
                <span>{file.name}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => setFiles(files.filter((_, i) => i !== index))}
                >
                  <X size={14} />
                </Button>
              </div>
            ))}
            {files.length > 0 && (
              <Button onClick={submit}>
                Check my quote <ArrowRight />
              </Button>
            )}
          </div>
        ) : (
          <div className="paste-area">
            <textarea
              aria-label="Quote text"
              placeholder="Paste your contractor quote here…"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <Button onClick={submit}>
              Check my quote <ArrowRight />
            </Button>
          </div>
        )}
        {message && (
          <p className="input-message" role="status">
            {message}
          </p>
        )}
        <div className="upload-privacy">
          <LockKeyhole size={12} /> Processed entirely in your browser. Nothing is uploaded.
        </div>
      </div>
    </section>
  );
}
