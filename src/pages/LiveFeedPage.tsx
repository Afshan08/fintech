import React from "react";
import { Link } from "react-router-dom";
import { Radio, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiveThreatTicker } from "@/components/analyst/LiveThreatTicker";

export const LiveFeedPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/analyst">
          <Button variant="outline" size="sm" className="h-8 text-xs cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            Back to Console
          </Button>
        </Link>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">Live Threat Feed</h1>
          <p className="text-xs text-muted-foreground">
            Real-time Server-Sent Events stream from the fraud detection engine.
          </p>
        </div>
      </div>

      <div className="p-3.5 rounded-lg border bg-card/50 flex items-center gap-2 text-xs text-muted-foreground">
        <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse shrink-0" />
        <span>Events are pushed by the server in real time. Keep this page open during a simulation to see each step as it happens.</span>
      </div>

      <LiveThreatTicker onThreatEvent={() => {}} />
    </div>
  );
};
