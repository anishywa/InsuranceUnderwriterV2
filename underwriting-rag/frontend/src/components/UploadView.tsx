import { useCallback, useEffect, useRef, useState } from "react";
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteDocument, listDocuments, pollUploadStatus, uploadDocument } from "@/lib/api";
import type { Document, UploadStatus } from "@/lib/types";

interface ActiveJob {
  jobId: string;
  filename: string;
  status: UploadStatus["status"];
  chunkCount: number;
  error?: string;
}

export function UploadView() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [jobs, setJobs] = useState<ActiveJob[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadDocs = useCallback(async () => {
    try {
      setDocs(await listDocuments());
    } catch {
      // non-critical
    }
  }, []);

  useEffect(() => { void loadDocs(); }, [loadDocs]);

  async function handleFiles(files: FileList) {
    for (const file of Array.from(files)) {
      const status = await uploadDocument(file).catch(() => null);
      if (!status) continue;
      setJobs((prev) => [...prev, { jobId: status.job_id, filename: file.name, status: "pending", chunkCount: 0 }]);
      void pollJob(status.job_id);
    }
  }

  async function pollJob(jobId: string) {
    const interval = setInterval(async () => {
      const status = await pollUploadStatus(jobId).catch(() => null);
      if (!status) return;
      setJobs((prev) =>
        prev.map((j) =>
          j.jobId === jobId
            ? { ...j, status: status.status, chunkCount: status.chunk_count, error: status.error }
            : j,
        ),
      );
      if (status.status === "done" || status.status === "error") {
        clearInterval(interval);
        if (status.status === "done") void loadDocs();
      }
    }, 1500);
  }

  async function handleDelete(docSlug: string) {
    await deleteDocument(docSlug).catch(() => null);
    void loadDocs();
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-1">Reference Documents</h2>
        <p className="text-sm text-muted-foreground">Upload PDFs, HTML pages, or TXT files to add to the knowledge base.</p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-10 flex flex-col items-center justify-center cursor-pointer transition-colors ${
          dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30"
        }`}
      >
        <Upload className="h-8 w-8 text-muted-foreground mb-2" />
        <p className="text-sm font-medium">Drop files here or click to browse</p>
        <p className="text-xs text-muted-foreground mt-1">.pdf, .html, .htm, .txt</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.html,.htm,.txt"
          className="hidden"
          onChange={(e) => { if (e.target.files) void handleFiles(e.target.files); }}
        />
      </div>

      {/* Active jobs */}
      {jobs.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Upload Jobs</h3>
          {jobs.map((job) => (
            <div key={job.jobId} className="flex items-center gap-3 p-3 rounded-md border text-sm">
              {job.status === "done" && <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />}
              {job.status === "error" && <AlertCircle className="h-4 w-4 text-destructive shrink-0" />}
              {(job.status === "pending" || job.status === "processing") && (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              )}
              <span className="flex-1 truncate">{job.filename}</span>
              <span className="text-muted-foreground text-xs">
                {job.status === "done" ? `${job.chunkCount} chunks` : job.status}
              </span>
              {job.error && <span className="text-destructive text-xs truncate max-w-[160px]">{job.error}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Indexed docs */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Indexed Documents ({docs.length})</h3>
        {docs.length === 0 && (
          <p className="text-sm text-muted-foreground">No documents indexed yet.</p>
        )}
        {docs.map((doc) => (
          <div key={doc.doc} className="flex items-center gap-3 p-3 rounded-md border text-sm">
            <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="flex-1 font-mono text-xs truncate">{doc.doc}</span>
            <span className="text-muted-foreground text-xs">{doc.chunk_count} chunks</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => void handleDelete(doc.doc)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
