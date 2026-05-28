import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CitationBadge } from "./CitationBadge";
import { CitationPanel } from "./CitationPanel";
import { streamChat } from "@/lib/api";
import type { ChatMessage, Citation, CitationMap } from "@/lib/types";

interface Props {
  driverId: number | null;
  sessionId: string;
}

function parseMessageParts(content: string, citations: CitationMap | undefined) {
  if (!citations) return [{ type: "text" as const, value: content }];

  const parts: Array<{ type: "text" | "citation"; value: string }> = [];
  const regex = /\[chunk_(\d+)\]/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > last) {
      parts.push({ type: "text", value: content.slice(last, match.index) });
    }
    parts.push({ type: "citation", value: match[0] });
    last = match.index + match[0].length;
  }
  if (last < content.length) {
    parts.push({ type: "text", value: content.slice(last) });
  }
  return parts;
}

export function ChatView({ driverId, sessionId }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [panelCitation, setPanelCitation] = useState<{ label: string; data: Citation } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    setStreaming(true);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };

    const assistantId = crypto.randomUUID();
    const assistantMsg: ChatMessage = { id: assistantId, role: "assistant", content: "" };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    const history = messages.map((m) => ({ role: m.role, content: m.content }));

    cancelRef.current = streamChat(text, sessionId, history, driverId, {
      onToken(token) {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + token } : m)),
        );
      },
      onCitations(citations: CitationMap) {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, citations } : m)),
        );
      },
      onDone() {
        setStreaming(false);
      },
      onError(err) {
        setStreaming(false);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `[Error: ${err.message}]` }
              : m,
          ),
        );
      },
    });
  }

  function openCitation(label: string, citation: Citation) {
    setPanelCitation({ label, data: citation });
  }

  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1 p-4 space-y-4 overflow-y-auto">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            Ask a question about auto insurance underwriting…
          </div>
        )}
        {messages.map((msg) => {
          const parts = parseMessageParts(msg.content, msg.citations);
          return (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-lg px-4 py-2 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                {parts.map((part, idx) => {
                  if (part.type === "text") {
                    return <span key={idx}>{part.value}</span>;
                  }
                  const key = part.value.slice(1, -1); // strip [ ]
                  const citation = msg.citations?.[key];
                  if (!citation) return <span key={idx}>{part.value}</span>;
                  return (
                    <CitationBadge
                      key={idx}
                      label={part.value}
                      onClick={() => openCitation(part.value, citation)}
                    />
                  );
                })}
                {msg.role === "assistant" && streaming && msg.content === "" && (
                  <span className="inline-block w-2 h-4 bg-foreground/40 animate-pulse" />
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </ScrollArea>

      <div className="border-t p-4 flex gap-2">
        <Input
          placeholder="Ask about coverage, risk factors, regulations…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          disabled={streaming}
          className="flex-1"
        />
        <Button onClick={handleSend} disabled={streaming || !input.trim()} size="icon">
          <Send className="h-4 w-4" />
        </Button>
      </div>

      <CitationPanel
        open={panelCitation !== null}
        onClose={() => setPanelCitation(null)}
        label={panelCitation?.label ?? ""}
        citation={panelCitation?.data ?? null}
      />
    </div>
  );
}
