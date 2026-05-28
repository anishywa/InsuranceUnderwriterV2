import type { CitationMap, Document, DriverFormData, UploadStatus } from "./types";

const BASE = "/api";

export async function createDriver(data: DriverFormData): Promise<number> {
  const resp = await fetch(`${BASE}/driver`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error((err as { detail?: string }).detail ?? "Failed to create driver");
  }
  const json = (await resp.json()) as { driver_id: number };
  return json.driver_id;
}

export async function getDriver(id: number): Promise<DriverFormData & { id: number }> {
  const resp = await fetch(`${BASE}/driver/${id}`);
  if (!resp.ok) throw new Error("Driver not found");
  return resp.json();
}

export async function listDocuments(): Promise<Document[]> {
  const resp = await fetch(`${BASE}/documents`);
  if (!resp.ok) throw new Error("Failed to list documents");
  return resp.json();
}

export async function deleteDocument(docSlug: string): Promise<void> {
  const resp = await fetch(`${BASE}/documents/${encodeURIComponent(docSlug)}`, {
    method: "DELETE",
  });
  if (!resp.ok) throw new Error("Failed to delete document");
}

export async function uploadDocument(file: File): Promise<UploadStatus> {
  const form = new FormData();
  form.append("file", file);
  const resp = await fetch(`${BASE}/upload`, { method: "POST", body: form });
  if (!resp.ok) throw new Error("Upload failed");
  return resp.json();
}

export async function pollUploadStatus(jobId: string): Promise<UploadStatus> {
  const resp = await fetch(`${BASE}/upload/${jobId}`);
  if (!resp.ok) throw new Error("Failed to poll status");
  return resp.json();
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onCitations: (citations: CitationMap) => void;
  onDone: () => void;
  onError: (err: Error) => void;
}

export function streamChat(
  message: string,
  sessionId: string,
  history: Array<{ role: string; content: string }>,
  driverId: number | null,
  callbacks: StreamCallbacks,
): () => void {
  const controller = new AbortController();

  fetch(`${BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      session_id: sessionId,
      history,
      driver_id: driverId,
    }),
    signal: controller.signal,
  })
    .then(async (resp) => {
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error((err as { detail?: string }).detail ?? "Chat request failed");
      }
      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        let eventType = "";
        for (const line of lines) {
          if (line.startsWith("event:")) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const data = line.slice(5).trim();
            if (eventType === "token") {
              callbacks.onToken(data);
            } else if (eventType === "citations") {
              try {
                callbacks.onCitations(JSON.parse(data) as CitationMap);
              } catch {
                // malformed citation payload — ignore
              }
            }
            eventType = "";
          }
        }
      }
      callbacks.onDone();
    })
    .catch((err: unknown) => {
      if (err instanceof Error && err.name !== "AbortError") {
        callbacks.onError(err);
      }
    });

  return () => controller.abort();
}
