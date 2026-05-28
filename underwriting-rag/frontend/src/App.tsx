import { useState, useCallback } from "react";
import { FileText, MessageSquare, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UploadView } from "@/components/UploadView";
import { DriverForm } from "@/components/DriverForm";
import { ChatView } from "@/components/ChatView";

type Tab = "upload" | "driver" | "chat";

function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function App() {
  const [tab, setTab] = useState<Tab>("upload");
  const [driverId, setDriverId] = useState<number | null>(null);
  const [sessionId] = useState(generateSessionId);

  const handleDriverCreated = useCallback((id: number) => {
    setDriverId(id);
    setTab("chat");
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-56 border-r flex flex-col bg-muted/30">
        <div className="p-4 border-b">
          <h1 className="font-semibold text-sm leading-tight">Auto Insurance<br />Underwriting RAG</h1>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          <NavButton
            active={tab === "upload"}
            icon={<FileText className="h-4 w-4" />}
            label="Documents"
            onClick={() => setTab("upload")}
          />
          <NavButton
            active={tab === "driver"}
            icon={<UserPlus className="h-4 w-4" />}
            label={driverId ? `Driver #${driverId}` : "Driver Info"}
            onClick={() => setTab("driver")}
          />
          <NavButton
            active={tab === "chat"}
            icon={<MessageSquare className="h-4 w-4" />}
            label="Chat"
            onClick={() => setTab("chat")}
          />
        </nav>
        {driverId && (
          <div className="p-3 border-t text-xs text-muted-foreground">
            Driver #{driverId} loaded
          </div>
        )}
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-hidden">
        {tab === "upload" && <UploadView />}
        {tab === "driver" && (
          <div className="p-6 max-w-2xl mx-auto overflow-y-auto h-full">
            <h2 className="text-lg font-semibold mb-4">Driver Information</h2>
            <DriverForm onDriverCreated={handleDriverCreated} />
          </div>
        )}
        {tab === "chat" && (
          <ChatView driverId={driverId} sessionId={sessionId} />
        )}
      </main>
    </div>
  );
}

interface NavButtonProps {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

function NavButton({ active, icon, label, onClick }: NavButtonProps) {
  return (
    <Button
      variant={active ? "secondary" : "ghost"}
      className="w-full justify-start gap-2 h-9"
      onClick={onClick}
    >
      {icon}
      {label}
    </Button>
  );
}
