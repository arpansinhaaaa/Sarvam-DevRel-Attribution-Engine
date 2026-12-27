"use client";

import { useMemo, useState } from "react";
import { ProvenanceBadge } from "@/components/ui";
import type {
  ReferralGraph,
  ReferralGraphEdge,
  ReferralGraphNode,
} from "@/db/services/referrals";

const NODE_W = 210;
const NODE_H = 58;
const ROW_GAP = 78;
const COLUMN_X = [30, 520];
const SVG_WIDTH = 760;

function truncate(value: string, max = 26): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function outcomeSummary(node: ReferralGraphNode): string {
  if (node.type !== "developer") return "Ambassador";
  const badges: string[] = [];
  if (node.outcomes.activated) badges.push("Activated");
  if (node.outcomes.verifiedBuilder) badges.push("Verified builder");
  if (node.outcomes.retained) badges.push("Retained");
  return badges.length > 0 ? badges.join(" · ") : "No outcome yet";
}

function nodeFill(node: ReferralGraphNode): string {
  return node.type === "ambassador"
    ? "color-mix(in srgb, var(--accent-1) 14%, var(--ds-surface))"
    : "color-mix(in srgb, var(--accent-3) 28%, var(--ds-surface))";
}

export default function ReferralGraphView({
  graph,
}: {
  graph: ReferralGraph;
}) {
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const layout = useMemo(() => {
    const referrerIds = new Set(graph.edges.map((edge) => edge.fromId));
    const referredIds = new Set(graph.edges.map((edge) => edge.toId));
    const referrers = graph.nodes.filter((node) => referrerIds.has(node.id));
    const referred = graph.nodes.filter((node) => referredIds.has(node.id));
    const positions = new Map<string, { x: number; y: number }>();
    referrers.forEach((node, index) => {
      positions.set(node.id, {
        x: COLUMN_X[0],
        y: 40 + index * ROW_GAP,
      });
    });
    referred.forEach((node, index) => {
      positions.set(node.id, {
        x: COLUMN_X[1],
        y: 40 + index * ROW_GAP,
      });
    });
    return {
      positions,
      height: Math.max(240, Math.max(referrers.length, referred.length) * ROW_GAP + 80),
    };
  }, [graph.nodes, graph.edges]);

  const nodeById = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes],
  );
  const selectedEdge: ReferralGraphEdge | null =
    graph.edges.find((edge) => edge.id === selectedEdgeId) ?? null;

  function center(nodeId: string): { x: number; y: number } {
    const position = layout.positions.get(nodeId);
    if (!position) return { x: 0, y: 0 };
    return {
      x: position.x + NODE_W / 2,
      y: position.y + NODE_H / 2,
    };
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-panel border border-line bg-surface p-2 shadow-panel">
        <svg
          width={SVG_WIDTH}
          height={layout.height}
          viewBox={`0 0 ${SVG_WIDTH} ${layout.height}`}
          role="img"
          aria-label="Referral graph showing who referred whom"
          className="max-w-none"
        >
          {graph.edges.map((edge) => {
            const from = center(edge.fromId);
            const to = center(edge.toId);
            const selected = edge.id === selectedEdgeId;
            return (
              <g key={edge.id}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  style={{
                    stroke: selected ? "var(--accent-1)" : "var(--ds-border)",
                  }}
                  strokeWidth={selected ? 2.5 : 1.5}
                />
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="transparent"
                  strokeWidth={14}
                  className="cursor-pointer"
                  onClick={() => setSelectedEdgeId(edge.id)}
                >
                  <title>{`${edge.method.replaceAll("_", " ")} referral`}</title>
                </line>
              </g>
            );
          })}

          {graph.nodes.map((node) => {
            const position = layout.positions.get(node.id);
            if (!position) return null;
            return (
              <g key={node.id}>
                <rect
                  x={position.x}
                  y={position.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={8}
                  style={{
                    fill: nodeFill(node),
                    stroke: "var(--ds-border)",
                  }}
                  strokeWidth={1}
                />
                <text
                  x={position.x + NODE_W / 2}
                  y={position.y + 22}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  style={{ fill: "var(--ds-text)" }}
                >
                  {truncate(node.label)}
                </text>
                <text
                  x={position.x + NODE_W / 2}
                  y={position.y + 40}
                  textAnchor="middle"
                  fontSize={9}
                  style={{ fill: "var(--ds-muted)" }}
                >
                  {truncate(outcomeSummary(node), 34)}
                </text>
                <title>{`${node.type === "ambassador" ? "Ambassador" : "Developer"}: ${node.label} (${outcomeSummary(node)})`}</title>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-page px-3 py-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded border border-line"
            style={{ backgroundColor: nodeFill({ type: "ambassador" } as ReferralGraphNode) }}
          />
          Ambassador
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded border border-line"
            style={{ backgroundColor: nodeFill({ type: "developer" } as ReferralGraphNode) }}
          />
          Developer
        </span>
        <span>Click a connection line to see the referral details.</span>
      </div>

      {selectedEdge ? (
        <div className="rounded-control border border-line bg-page p-3 text-sm">
          <p className="font-semibold text-ink">
            {nodeById.get(selectedEdge.fromId)?.label ?? "Referrer"} →{" "}
            {nodeById.get(selectedEdge.toId)?.label ?? "Developer"}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
            <ProvenanceBadge
              label={selectedEdge.method.replaceAll("_", " ")}
            />
            {selectedEdge.referralCode ? (
              <span>Code: {selectedEdge.referralCode}</span>
            ) : null}
            <span>Recorded {selectedEdge.createdAt.slice(0, 10)}</span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
