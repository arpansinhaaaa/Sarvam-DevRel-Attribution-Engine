"use client";

import { useMemo, useState } from "react";
import { ProvenanceBadge } from "@/components/ui";
import type {
  EvidenceEdge,
  EvidenceGraph,
  EvidenceNode,
} from "@/lib/evidence-graph";

const COLUMN_BY_TYPE: Record<EvidenceNode["type"], number> = {
  campaign: 0,
  source: 1,
  developer: 2,
  api_event: 3,
  repository: 3,
  project: 3,
  outcome: 4,
};

const TYPE_LABEL: Record<EvidenceNode["type"], string> = {
  campaign: "Campaign",
  source: "Source",
  developer: "Developer",
  api_event: "API event",
  repository: "Repository",
  project: "Project",
  outcome: "Outcome",
};

const TYPE_FILL: Record<EvidenceNode["type"], string> = {
  campaign: "color-mix(in srgb, var(--accent-1) 14%, var(--ds-surface))",
  source: "color-mix(in srgb, var(--accent-2) 14%, var(--ds-surface))",
  developer: "color-mix(in srgb, var(--accent-3) 28%, var(--ds-surface))",
  api_event: "var(--ds-success-bg)",
  repository: "var(--ds-neutral-bg)",
  project: "var(--ds-warning-bg)",
  outcome: "color-mix(in srgb, var(--ds-success) 16%, var(--ds-surface))",
};

const COLUMN_X = [40, 200, 360, 520, 680];
const NODE_W = 140;
const NODE_H = 46;
const ROW_GAP = 66;
const SVG_WIDTH = 860;

function truncate(value: string, max = 20): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export default function EvidenceGraphView({
  graph,
}: {
  graph: EvidenceGraph;
}) {
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const layout = useMemo(() => {
    const columns: EvidenceNode[][] = [[], [], [], [], []];
    for (const node of graph.nodes) {
      columns[COLUMN_BY_TYPE[node.type]].push(node);
    }
    const positions = new Map<string, { x: number; y: number }>();
    let maxRows = 0;
    columns.forEach((columnNodes, columnIndex) => {
      maxRows = Math.max(maxRows, columnNodes.length);
      columnNodes.forEach((node, rowIndex) => {
        positions.set(node.id, {
          x: COLUMN_X[columnIndex],
          y: 40 + rowIndex * ROW_GAP,
        });
      });
    });
    return {
      positions,
      height: Math.max(260, maxRows * ROW_GAP + 80),
    };
  }, [graph.nodes]);

  const nodeById = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes],
  );
  const selectedEdge: EvidenceEdge | null =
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
          aria-label="Attribution evidence graph"
          className="max-w-none"
        >
          {graph.edges.map((edge) => {
            const from = center(edge.from);
            const to = center(edge.to);
            const selected = edge.id === selectedEdgeId;
            return (
              <g key={edge.id}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  style={{
                    stroke: selected
                      ? "var(--accent-1)"
                      : edge.simulated
                        ? "var(--ds-warning)"
                        : "var(--ds-border)",
                  }}
                  strokeWidth={selected ? 2.5 : 1.5}
                  strokeDasharray={edge.simulated ? "5 4" : undefined}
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
                  <title>{edge.label}</title>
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
                    fill: TYPE_FILL[node.type],
                    stroke: node.simulated
                      ? "var(--ds-warning)"
                      : "var(--ds-border)",
                  }}
                  strokeWidth={node.simulated ? 2 : 1}
                />
                <text
                  x={position.x + NODE_W / 2}
                  y={position.y + 19}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  style={{ fill: "var(--ds-text)" }}
                >
                  {truncate(node.label)}
                </text>
                <text
                  x={position.x + NODE_W / 2}
                  y={position.y + 34}
                  textAnchor="middle"
                  fontSize={9}
                  style={{ fill: "var(--ds-muted)" }}
                >
                  {truncate(node.sublabel ?? TYPE_LABEL[node.type], 24)}
                </text>
                <title>{`${TYPE_LABEL[node.type]}: ${node.label}`}</title>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-page px-3 py-2 text-xs text-muted">
        {Object.entries(TYPE_LABEL).map(([type, label]) => (
          <span key={type} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded border border-line"
              style={{ backgroundColor: TYPE_FILL[type as EvidenceNode["type"]] }}
            />
            {label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-warning" />
          Simulated
        </span>
      </div>

      <div className="rounded-panel border border-line bg-page p-4">
        {selectedEdge ? (
          <div>
            <p className="text-sm font-semibold text-ink">
              {nodeById.get(selectedEdge.from)?.label ?? selectedEdge.from} →{" "}
              {nodeById.get(selectedEdge.to)?.label ?? selectedEdge.to}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted">
                {selectedEdge.label}
              </span>
              {selectedEdge.evidence.provenanceLabel ? (
                <ProvenanceBadge
                  label={selectedEdge.evidence.provenanceLabel}
                  tone={
                    selectedEdge.evidence.verificationStatus ===
                      "integration_verified" ||
                    selectedEdge.evidence.verificationStatus === "admin_verified"
                      ? "green"
                      : selectedEdge.evidence.verificationStatus === "simulated"
                        ? "amber"
                        : "neutral"
                  }
                />
              ) : null}
              {selectedEdge.simulated ? (
                <ProvenanceBadge label="Simulated" tone="amber" />
              ) : null}
            </div>
            <p className="mt-2 text-sm text-ink">
              {selectedEdge.evidence.detail}
            </p>
            <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <div>
                <dt className="inline font-medium">Evidence kind: </dt>
                <dd className="inline">
                  {selectedEdge.evidence.kind.replaceAll("_", " ")}
                </dd>
              </div>
              <div>
                <dt className="inline font-medium">Record: </dt>
                <dd className="inline font-mono">
                  {selectedEdge.evidence.recordId}
                </dd>
              </div>
              {selectedEdge.evidence.occurredAt ? (
                <div>
                  <dt className="inline font-medium">Occurred: </dt>
                  <dd className="inline">
                    {new Date(
                      selectedEdge.evidence.occurredAt,
                    ).toLocaleString()}
                  </dd>
                </div>
              ) : null}
              {selectedEdge.evidence.sourceType ? (
                <div>
                  <dt className="inline font-medium">Source type: </dt>
                  <dd className="inline">
                    {selectedEdge.evidence.sourceType.replaceAll("_", " ")}
                  </dd>
                </div>
              ) : null}
              {selectedEdge.evidence.verificationStatus ? (
                <div>
                  <dt className="inline font-medium">Verification: </dt>
                  <dd className="inline">
                    {selectedEdge.evidence.verificationStatus.replaceAll(
                      "_",
                      " ",
                    )}
                  </dd>
                </div>
              ) : null}
              {Object.entries(selectedEdge.evidence.metadata).map(
                ([key, value]) =>
                  value === null || value === "" ? null : (
                    <div key={key}>
                      <dt className="inline font-medium">
                        {key.replaceAll("_", " ")}:{" "}
                      </dt>
                      <dd className="inline">{String(value)}</dd>
                    </div>
                  ),
              )}
            </dl>
          </div>
        ) : (
          <p className="text-sm text-muted">
            Click a connection line in the graph to see the stored record that
            proves it.
          </p>
        )}
      </div>
    </div>
  );
}
