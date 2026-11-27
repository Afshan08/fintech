import React, { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RefreshCw,
  Network,
  ArrowRight,
  AlertTriangle,
  Lock,
} from "lucide-react";

interface GraphNode {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  accountNumber: string;
  balance: number;
  isFrozen: boolean;
  flaggedCount: number;
  totalVolume: number;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  amount: number;
  status: string;
  type: string;
  reference?: string;
  createdAt: string;
}

interface PositionedNode extends GraphNode {
  x: number;
  y: number;
}

const SVG_WIDTH = 760;
const SVG_HEIGHT = 480;
const CENTER_X = SVG_WIDTH / 2;
const CENTER_Y = SVG_HEIGHT / 2;

function getNodeColor(node: GraphNode): { fill: string; stroke: string; label: string } {
  if (node.isFrozen) {
    return { fill: "#ef4444", stroke: "#b91c1c", label: "Frozen" };
  }
  if (node.flaggedCount > 0) {
    return { fill: "#f59e0b", stroke: "#b45309", label: "Flagged" };
  }
  return { fill: "#10b981", stroke: "#047857", label: "Normal" };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

export const FraudNetworkGraph: React.FC = () => {
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Pan & zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const fetchGraph = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get<{ nodes: GraphNode[]; edges: GraphEdge[] }>("/transactions/graph");
      setNodes(res.data.nodes || []);
      setEdges(res.data.edges || []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to load transaction network graph.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGraph();
  }, [fetchGraph]);

  const positionedNodes = useMemo<PositionedNode[]>(() => {
    if (nodes.length === 0) return [];
    if (nodes.length === 1) {
      return [{ ...nodes[0], x: CENTER_X, y: CENTER_Y }];
    }

    const radiusX = Math.min(260, 110 + nodes.length * 16);
    const radiusY = Math.min(175, 85 + nodes.length * 10);

    return nodes.map((node, idx) => {
      const angle = (2 * Math.PI * idx) / nodes.length - Math.PI / 2;
      return {
        ...node,
        x: CENTER_X + radiusX * Math.cos(angle),
        y: CENTER_Y + radiusY * Math.sin(angle),
      };
    });
  }, [nodes]);

  const nodeMap = useMemo(() => {
    return new Map(positionedNodes.map((n) => [n.id, n]));
  }, [positionedNodes]);

  // Compute curve offsets for parallel edges between same node pairs
  const edgePaths = useMemo(() => {
    const pairCounts = new Map<string, number>();
    const pairIndex = new Map<string, number>();

    for (const edge of edges) {
      const key = [edge.source, edge.target].sort().join("::");
      pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
    }

    return edges
      .map((edge) => {
        const src = nodeMap.get(edge.source);
        const tgt = nodeMap.get(edge.target);
        if (!src || !tgt) return null;

        const key = [edge.source, edge.target].sort().join("::");
        const totalForPair = pairCounts.get(key) || 1;
        const idx = pairIndex.get(key) || 0;
        pairIndex.set(key, idx + 1);

        const isRisk = edge.status === "flagged" || edge.status === "reversed";

        if (src.id === tgt.id) {
          // Self-loop
          const loopPath = `M ${src.x} ${src.y - 22} C ${src.x - 40} ${src.y - 70}, ${
            src.x + 40
          } ${src.y - 70}, ${src.x + 8} ${src.y - 22}`;
          return { edge, d: loopPath, isRisk };
        }

        const dx = tgt.x - src.x;
        const dy = tgt.y - src.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;

        // Trim start/end to stop cleanly at node circle edge (radius 22)
        const startX = src.x + ux * 24;
        const startY = src.y + uy * 24;
        const endX = tgt.x - ux * 26;
        const endY = tgt.y - uy * 26;

        // Perpendicular normal for curve offset
        const nx = -uy;
        const ny = ux;
        const centeredIdx = idx - (totalForPair - 1) / 2;
        const curveOffset = totalForPair === 1 ? 0 : centeredIdx * 28;

        const ctrlX = (startX + endX) / 2 + nx * curveOffset;
        const ctrlY = (startY + endY) / 2 + ny * curveOffset;

        const d =
          curveOffset === 0
            ? `M ${startX} ${startY} L ${endX} ${endY}`
            : `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;

        return { edge, d, isRisk };
      })
      .filter((item): item is { edge: GraphEdge; d: string; isRisk: boolean } => item !== null);
  }, [edges, nodeMap]);

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) || null : null;
  const selectedEdge = selectedEdgeId ? edges.find((e) => e.id === selectedEdgeId) || null : null;

  const connectedTransfers = useMemo(() => {
    if (!selectedNode) return [];
    return edges
      .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
      .slice(0, 15);
  }, [edges, selectedNode]);

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest("[data-graph-interactive='true']")) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const frozenCount = nodes.filter((n) => n.isFrozen).length;
  const flaggedEdgeCount = edges.filter(
    (e) => e.status === "flagged" || e.status === "reversed"
  ).length;

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border rounded-xl bg-card p-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <Network className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Money-Flow & Fraud Network Graph
            </h2>
            <p className="text-xs text-muted-foreground">
              Click any account node or transfer edge to inspect balances, freezes, and suspicious hops.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
            className="h-8 px-2.5 text-xs cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
            className="h-8 px-2.5 text-xs cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleResetView}
            className="h-8 px-2.5 text-xs cursor-pointer space-x-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchGraph}
            disabled={loading}
            className="h-8 px-2.5 text-xs cursor-pointer space-x-1"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="px-3 py-2 text-xs rounded-lg border border-destructive/30 bg-destructive/10 text-destructive">
          {error}
        </div>
      )}

      {/* Main Split: SVG Canvas + Inspector Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* SVG Graph Canvas */}
        <div className="lg:col-span-2 border rounded-xl bg-card p-3 flex flex-col">
          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b text-[11px] text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center space-x-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span>Normal</span>
              </span>
              <span className="inline-flex items-center space-x-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span>Flagged History</span>
              </span>
              <span className="inline-flex items-center space-x-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                <span>Frozen</span>
              </span>
              <span className="inline-flex items-center space-x-1.5">
                <span className="w-4 border-t-2 border-dashed border-red-500" />
                <span>Flagged/Reversed Tx</span>
              </span>
              <span className="inline-flex items-center space-x-1.5">
                <span className="w-4 border-t-2 border-slate-500" />
                <span>Completed Tx</span>
              </span>
            </div>
            <span className="font-mono text-[10px]">Zoom: {Math.round(zoom * 100)}%</span>
          </div>

          {loading ? (
            <div className="h-[420px] flex items-center justify-center text-xs text-muted-foreground">
              Building money-flow topology...
            </div>
          ) : nodes.length === 0 ? (
            <div className="h-[420px] flex items-center justify-center text-xs text-muted-foreground">
              No wallet nodes found.
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-lg border bg-background/50">
              <svg
                viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                className={`w-full h-[420px] select-none ${
                  isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              >
                <defs>
                  <marker
                    id="arrow-normal"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                  </marker>
                  <marker
                    id="arrow-risk"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
                  </marker>
                </defs>

                <g
                  transform={`translate(${CENTER_X + pan.x}, ${CENTER_Y + pan.y}) scale(${zoom}) translate(${-CENTER_X}, ${-CENTER_Y})`}
                >
                  {/* Edges */}
                  {edgePaths.map(({ edge, d, isRisk }) => {
                    const isSelected = selectedEdgeId === edge.id;
                    return (
                      <g
                        key={edge.id}
                        data-graph-interactive="true"
                        onClick={() => {
                          setSelectedEdgeId(edge.id);
                          setSelectedNodeId(null);
                        }}
                        className="cursor-pointer"
                      >
                        {/* Invisible wider hit-target for easier clicking */}
                        <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
                        <path
                          d={d}
                          fill="none"
                          stroke={isRisk ? "#ef4444" : "#64748b"}
                          strokeWidth={isSelected ? 3.2 : isRisk ? 2 : 1.5}
                          strokeDasharray={isRisk ? "5 4" : undefined}
                          strokeOpacity={isSelected ? 1 : 0.72}
                          markerEnd={isRisk ? "url(#arrow-risk)" : "url(#arrow-normal)"}
                        />
                      </g>
                    );
                  })}

                  {/* Nodes */}
                  {positionedNodes.map((node) => {
                    const colors = getNodeColor(node);
                    const isSelected = selectedNodeId === node.id;
                    return (
                      <g
                        key={node.id}
                        data-graph-interactive="true"
                        transform={`translate(${node.x}, ${node.y})`}
                        onClick={() => {
                          setSelectedNodeId(node.id);
                          setSelectedEdgeId(null);
                        }}
                        className="cursor-pointer"
                      >
                        {isSelected && (
                          <circle
                            r={27}
                            fill="none"
                            stroke="#3b82f6"
                            strokeWidth={2.5}
                            strokeDasharray="4 2"
                          />
                        )}
                        <circle
                          r={21}
                          fill={colors.fill}
                          stroke={colors.stroke}
                          strokeWidth={2}
                        />
                        <text
                          textAnchor="middle"
                          dy="0.35em"
                          fill="#ffffff"
                          fontSize="11"
                          fontWeight="700"
                        >
                          {getInitials(node.fullName)}
                        </text>
                        <text
                          y={34}
                          textAnchor="middle"
                          className="fill-foreground text-[10px] font-medium"
                        >
                          {node.fullName.split(" ")[0]}
                        </text>
                        <text
                          y={45}
                          textAnchor="middle"
                          className="fill-muted-foreground text-[9px] font-mono"
                        >
                          ${node.balance.toLocaleString()}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
          )}
        </div>

        {/* Inspector Side Panel */}
        <div className="border rounded-xl bg-card p-4 space-y-4">
          <div className="border-b pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Graph Inspector
            </h3>
          </div>

          {selectedNode ? (
            <div className="space-y-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-foreground">{selectedNode.fullName}</div>
                  <div className="text-[11px] text-muted-foreground">{selectedNode.email}</div>
                  <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                    Acct: {selectedNode.accountNumber}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                    selectedNode.isFrozen
                      ? "bg-red-500/15 text-red-600 dark:text-red-400"
                      : selectedNode.flaggedCount > 0
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {selectedNode.isFrozen ? (
                    <Lock className="w-3 h-3" />
                  ) : selectedNode.flaggedCount > 0 ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : null}
                  <span>{getNodeColor(selectedNode).label}</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border bg-background/60">
                  <div className="text-[10px] text-muted-foreground uppercase">Balance</div>
                  <div className="text-sm font-bold font-mono text-foreground mt-0.5">
                    ${selectedNode.balance.toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border bg-background/60">
                  <div className="text-[10px] text-muted-foreground uppercase">Flagged Txs</div>
                  <div className="text-sm font-bold font-mono text-foreground mt-0.5">
                    {selectedNode.flaggedCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border bg-background/60 col-span-2">
                  <div className="text-[10px] text-muted-foreground uppercase">
                    Total Outbound Volume
                  </div>
                  <div className="text-sm font-bold font-mono text-foreground mt-0.5">
                    ${selectedNode.totalVolume.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-muted-foreground uppercase">
                  Recent Connected Transfers ({connectedTransfers.length})
                </div>
                {connectedTransfers.length === 0 ? (
                  <div className="text-[11px] text-muted-foreground py-2">
                    No recent transfers for this account.
                  </div>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                    {connectedTransfers.map((tx) => {
                      const isOutgoing = tx.source === selectedNode.id;
                      const peer = nodeMap.get(isOutgoing ? tx.target : tx.source);
                      const isRisk = tx.status === "flagged" || tx.status === "reversed";
                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => {
                            setSelectedEdgeId(tx.id);
                            setSelectedNodeId(null);
                          }}
                          className="w-full text-left p-2 rounded-lg border bg-background/60 hover:bg-muted/40 transition cursor-pointer flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center space-x-1 font-medium text-foreground truncate">
                              <span>{isOutgoing ? "To" : "From"}</span>
                              <ArrowRight className="w-3 h-3 shrink-0 text-muted-foreground" />
                              <span className="truncate">{peer?.fullName || "Unknown"}</span>
                            </div>
                            <div className="text-[10px] text-muted-foreground truncate">
                              {tx.reference || tx.type}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono font-semibold text-foreground">
                              ${tx.amount.toLocaleString()}
                            </div>
                            <div
                              className={`text-[9px] uppercase font-bold ${
                                isRisk
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            >
                              {tx.status}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : selectedEdge ? (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold font-mono text-foreground">
                  ${selectedEdge.amount.toLocaleString()}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                    selectedEdge.status === "flagged" || selectedEdge.status === "reversed"
                      ? "bg-red-500/15 text-red-600 dark:text-red-400"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {selectedEdge.status}
                </span>
              </div>

              <div className="space-y-2 p-3 rounded-lg border bg-background/60">
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase">Sender</span>
                  <div className="font-medium text-foreground">
                    {nodeMap.get(selectedEdge.source)?.fullName || selectedEdge.source}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase">Receiver</span>
                  <div className="font-medium text-foreground">
                    {nodeMap.get(selectedEdge.target)?.fullName || selectedEdge.target}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase">Reference</span>
                  <div className="text-foreground">{selectedEdge.reference || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase">Timestamp</span>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {new Date(selectedEdge.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <p className="text-muted-foreground">
                Select any account node or transfer edge in the graph to inspect risk metrics and transaction history.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-lg border bg-background/60">
                  <div className="text-[10px] text-muted-foreground uppercase">Accounts</div>
                  <div className="text-base font-bold font-mono text-foreground">
                    {nodes.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border bg-background/60">
                  <div className="text-[10px] text-muted-foreground uppercase">Transfers</div>
                  <div className="text-base font-bold font-mono text-foreground">
                    {edges.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border bg-background/60">
                  <div className="text-[10px] text-muted-foreground uppercase">Frozen</div>
                  <div className="text-base font-bold font-mono text-red-600 dark:text-red-400">
                    {frozenCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border bg-background/60">
                  <div className="text-[10px] text-muted-foreground uppercase">Risk Edges</div>
                  <div className="text-base font-bold font-mono text-amber-600 dark:text-amber-400">
                    {flaggedEdgeCount}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
