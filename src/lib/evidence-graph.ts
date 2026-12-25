import { describeCanonicalEvent, provenanceLabel } from "@/lib/journey";

export type EvidenceNodeType =
  | "campaign"
  | "source"
  | "developer"
  | "api_event"
  | "repository"
  | "project"
  | "outcome";

export type EvidenceNode = {
  id: string;
  type: EvidenceNodeType;
  label: string;
  sublabel: string | null;
  simulated: boolean;
};

export type EvidenceEdgeEvidence = {
  kind:
    | "canonical_event"
    | "registration"
    | "attribution"
    | "project_submission"
    | "github_repository"
    | "project_repository_url"
    | "source_link";
  recordId: string;
  occurredAt: string | null;
  sourceType: string | null;
  verificationStatus: string | null;
  provenanceLabel: string | null;
  detail: string;
  metadata: Record<string, string | number | boolean | null>;
};

export type EvidenceEdge = {
  id: string;
  from: string;
  to: string;
  label: string;
  evidence: EvidenceEdgeEvidence;
  simulated: boolean;
};

export type EvidenceGraph = {
  focus: { type: "developer" | "campaign"; id: string; label: string };
  nodes: EvidenceNode[];
  edges: EvidenceEdge[];
  summary: {
    nodeCount: number;
    edgeCount: number;
    simulatedEdges: number;
  };
};

export type EvidenceGraphInput = {
  focus: { type: "developer" | "campaign"; id: string; label: string };
  campaigns: Array<{ id: string; name: string; status: string }>;
  sources: Array<{
    id: string;
    campaignId: string;
    label: string;
    channel: string | null;
  }>;
  participants: Array<{ id: string; displayName: string | null }>;
  canonicalEvents: Array<{
    id: string;
    eventName: string;
    occurredAt: Date;
    sourceType: string;
    verificationStatus: string;
    campaignId: string | null;
    campaignSourceId: string | null;
    participantId: string | null;
    metadata: Record<string, string | number | boolean | null>;
  }>;
  registrations: Array<{
    id: string;
    registeredAt: Date;
    campaignId: string | null;
    campaignSourceId: string | null;
    participantId: string;
  }>;
  repositories: Array<{
    id: string;
    fullName: string;
    htmlUrl: string | null;
    participantId: string | null;
    linkedAt: Date;
    isDemo: boolean;
  }>;
  projectSubmissions: Array<{
    id: string;
    participantId: string;
    campaignId: string | null;
    status: string;
    submittedAt: Date;
    repositoryUrl: string | null;
    demoUrl: string | null;
  }>;
  attribution: Array<{
    id: string;
    model: string;
    participantId: string;
    campaignId: string | null;
    campaignSourceId: string | null;
    conversionEventId: string | null;
    calculatedAt: Date;
  }>;
};

function nodeId(type: EvidenceNodeType, id: string): string {
  return `${type}:${id}`;
}

function truncate(value: string, max = 28): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function describeMetadata(
  metadata: Record<string, string | number | boolean | null>,
): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(metadata)) {
    if (value === null || value === "") continue;
    parts.push(`${key.replaceAll("_", " ")}: ${String(value)}`);
    if (parts.length >= 4) break;
  }
  return parts.join(" · ");
}

function isSimulated(sourceType: string, verificationStatus: string): boolean {
  return sourceType === "simulated" || verificationStatus === "simulated";
}

/**
 * Builds an MVP evidence graph from stored relationships only. Every edge
 * carries the record that proves it. Unsupported relationships are never
 * invented, and the graph is filtered to the connected component of the
 * focus developer or campaign.
 */
export function buildEvidenceGraph(input: EvidenceGraphInput): EvidenceGraph {
  const nodes = new Map<string, EvidenceNode>();
  const edges = new Map<string, EvidenceEdge>();

  function addNode(node: EvidenceNode) {
    if (!nodes.has(node.id)) nodes.set(node.id, node);
  }

  function addEdge(edge: EvidenceEdge) {
    if (!edges.has(edge.id)) edges.set(edge.id, edge);
  }

  const campaignById = new Map(input.campaigns.map((row) => [row.id, row]));
  const sourceById = new Map(input.sources.map((row) => [row.id, row]));
  const participantById = new Map(
    input.participants.map((row) => [row.id, row]),
  );

  for (const campaign of input.campaigns) {
    addNode({
      id: nodeId("campaign", campaign.id),
      type: "campaign",
      label: truncate(campaign.name),
      sublabel: campaign.status,
      simulated: false,
    });
  }
  for (const source of input.sources) {
    addNode({
      id: nodeId("source", source.id),
      type: "source",
      label: truncate(source.label),
      sublabel: source.channel,
      simulated: false,
    });
    if (campaignById.has(source.campaignId)) {
      addEdge({
        id: `source_link:${source.id}`,
        from: nodeId("campaign", source.campaignId),
        to: nodeId("source", source.id),
        label: "has source",
        evidence: {
          kind: "source_link",
          recordId: source.id,
          occurredAt: null,
          sourceType: null,
          verificationStatus: null,
          provenanceLabel: null,
          detail: `Source "${source.label}" belongs to campaign "${campaignById.get(source.campaignId)?.name ?? source.campaignId}".`,
          metadata: source.channel ? { channel: source.channel } : {},
        },
        simulated: false,
      });
    }
  }
  for (const participant of input.participants) {
    addNode({
      id: nodeId("developer", participant.id),
      type: "developer",
      label: truncate(participant.displayName ?? "Unnamed developer"),
      sublabel: "developer",
      simulated: false,
    });
  }
  for (const repository of input.repositories) {
    addNode({
      id: nodeId("repository", repository.id),
      type: "repository",
      label: truncate(repository.fullName),
      sublabel: repository.isDemo ? "demo repository" : "GitHub repository",
      simulated: repository.isDemo,
    });
    if (repository.participantId) {
      addEdge({
        id: `github_repository:${repository.id}`,
        from: nodeId("developer", repository.participantId),
        to: nodeId("repository", repository.id),
        label: "linked repository",
        evidence: {
          kind: "github_repository",
          recordId: repository.id,
          occurredAt: repository.linkedAt.toISOString(),
          sourceType: "native",
          verificationStatus: "observed",
          provenanceLabel: provenanceLabel("observed"),
          detail: repository.isDemo
            ? "Repository linked in clearly labelled demo mode."
            : "Repository linked through GitHub.",
          metadata: {
            full_name: repository.fullName,
            demo_mode: repository.isDemo,
          },
        },
        simulated: repository.isDemo,
      });
    }
  }
  for (const submission of input.projectSubmissions) {
    addNode({
      id: nodeId("project", submission.id),
      type: "project",
      label: truncate(`Project ${submission.id.slice(0, 8)}`),
      sublabel: submission.status.replaceAll("_", " "),
      simulated: false,
    });
    addEdge({
      id: `project_submission:${submission.id}`,
      from: nodeId("developer", submission.participantId),
      to: nodeId("project", submission.id),
      label: "submitted project",
      evidence: {
        kind: "project_submission",
        recordId: submission.id,
        occurredAt: submission.submittedAt.toISOString(),
        sourceType: "native",
        verificationStatus: "observed",
        provenanceLabel: provenanceLabel("observed"),
        detail: `Project submission status: ${submission.status.replaceAll("_", " ")}.`,
        metadata: submission.repositoryUrl
          ? { repository_url: submission.repositoryUrl }
          : {},
      },
      simulated: false,
    });
    if (submission.campaignId && campaignById.has(submission.campaignId)) {
      addEdge({
        id: `project_campaign:${submission.id}`,
        from: nodeId("campaign", submission.campaignId),
        to: nodeId("project", submission.id),
        label: "produced project",
        evidence: {
          kind: "project_submission",
          recordId: submission.id,
          occurredAt: submission.submittedAt.toISOString(),
          sourceType: "native",
          verificationStatus: "observed",
          provenanceLabel: provenanceLabel("observed"),
          detail: "Project submission is linked to this campaign.",
          metadata: {},
        },
        simulated: false,
      });
    }
    if (submission.repositoryUrl) {
      const matched = input.repositories.find(
        (repo) =>
          repo.htmlUrl === submission.repositoryUrl ||
          `https://github.com/${repo.fullName}` === submission.repositoryUrl,
      );
      if (matched) {
        addEdge({
          id: `project_repository_url:${submission.id}:${matched.id}`,
          from: nodeId("project", submission.id),
          to: nodeId("repository", matched.id),
          label: "repository URL match",
          evidence: {
            kind: "project_repository_url",
            recordId: submission.id,
            occurredAt: submission.submittedAt.toISOString(),
            sourceType: "native",
            verificationStatus: "observed",
            provenanceLabel: provenanceLabel("observed"),
            detail:
              "The project submission repository URL matches the linked GitHub repository.",
            metadata: {
              repository_url: submission.repositoryUrl,
              repository: matched.fullName,
            },
          },
          simulated: matched.isDemo,
        });
      }
    }
    if (submission.status === "approved") {
      const outcomeId = nodeId("outcome", `submission:${submission.id}`);
      addNode({
        id: outcomeId,
        type: "outcome",
        label: "Verified project",
        sublabel: "human approved",
        simulated: false,
      });
      addEdge({
        id: `project_outcome:${submission.id}`,
        from: nodeId("project", submission.id),
        to: outcomeId,
        label: "verified outcome",
        evidence: {
          kind: "project_submission",
          recordId: submission.id,
          occurredAt: submission.submittedAt.toISOString(),
          sourceType: "admin",
          verificationStatus: "admin_verified",
          provenanceLabel: provenanceLabel("admin_verified"),
          detail: "A human reviewer approved this project.",
          metadata: {},
        },
        simulated: false,
      });
    }
  }

  for (const event of input.canonicalEvents) {
    const info = describeCanonicalEvent(event.eventName);
    const simulated = isSimulated(
      event.sourceType,
      event.verificationStatus,
    );
    const metadataText = describeMetadata(event.metadata);

    if (
      event.eventName === "github_repository_linked" &&
      event.participantId
    ) {
      const repo = input.repositories.find(
        (row) => row.participantId === event.participantId,
      );
      if (repo) {
        addEdge({
          id: `canonical:${event.id}`,
          from: nodeId("developer", event.participantId),
          to: nodeId("repository", repo.id),
          label: "linked repository",
          evidence: {
            kind: "canonical_event",
            recordId: event.id,
            occurredAt: event.occurredAt.toISOString(),
            sourceType: event.sourceType,
            verificationStatus: event.verificationStatus,
            provenanceLabel: provenanceLabel(event.verificationStatus),
            detail: metadataText || "GitHub repository linked event.",
            metadata: event.metadata,
          },
          simulated,
        });
        continue;
      }
    }

    const type: EvidenceNodeType =
      event.eventName === "project_verified"
        ? "outcome"
        : event.eventName === "project_submitted"
          ? "project"
          : event.eventName === "first_api_call_succeeded"
            ? "outcome"
            : "api_event";
    const id = nodeId(type, event.id);
    addNode({
      id,
      type,
      label: truncate(
        event.eventName === "first_api_call_succeeded" &&
          event.verificationStatus === "integration_verified"
          ? "Verified API activation"
          : info.title,
      ),
      sublabel: event.eventName.replaceAll("_", " "),
      simulated,
    });
    if (event.participantId) {
      addEdge({
        id: `canonical:${event.id}:developer`,
        from: nodeId("developer", event.participantId),
        to: id,
        label: "performed",
        evidence: {
          kind: "canonical_event",
          recordId: event.id,
          occurredAt: event.occurredAt.toISOString(),
          sourceType: event.sourceType,
          verificationStatus: event.verificationStatus,
          provenanceLabel: provenanceLabel(event.verificationStatus),
          detail: metadataText || info.title,
          metadata: event.metadata,
        },
        simulated,
      });
    }
    if (event.campaignId && campaignById.has(event.campaignId)) {
      addEdge({
        id: `canonical:${event.id}:campaign`,
        from: nodeId("campaign", event.campaignId),
        to: id,
        label: "attributed event",
        evidence: {
          kind: "canonical_event",
          recordId: event.id,
          occurredAt: event.occurredAt.toISOString(),
          sourceType: event.sourceType,
          verificationStatus: event.verificationStatus,
          provenanceLabel: provenanceLabel(event.verificationStatus),
          detail: metadataText || info.title,
          metadata: event.metadata,
        },
        simulated,
      });
    }
    if (event.campaignSourceId && sourceById.has(event.campaignSourceId)) {
      addEdge({
        id: `canonical:${event.id}:source`,
        from: nodeId("source", event.campaignSourceId),
        to: id,
        label: "attributed event",
        evidence: {
          kind: "canonical_event",
          recordId: event.id,
          occurredAt: event.occurredAt.toISOString(),
          sourceType: event.sourceType,
          verificationStatus: event.verificationStatus,
          provenanceLabel: provenanceLabel(event.verificationStatus),
          detail: metadataText || info.title,
          metadata: event.metadata,
        },
        simulated,
      });
    }
  }

  for (const registration of input.registrations) {
    const evidence: EvidenceEdgeEvidence = {
      kind: "registration",
      recordId: registration.id,
      occurredAt: registration.registeredAt.toISOString(),
      sourceType: "native",
      verificationStatus: "observed",
      provenanceLabel: provenanceLabel("observed"),
      detail: "Registration record links this developer to the campaign or source.",
      metadata: {},
    };
    if (
      registration.campaignSourceId &&
      sourceById.has(registration.campaignSourceId)
    ) {
      addEdge({
        id: `registration_source:${registration.id}`,
        from: nodeId("source", registration.campaignSourceId),
        to: nodeId("developer", registration.participantId),
        label: "registered",
        evidence,
        simulated: false,
      });
    }
    if (registration.campaignId && campaignById.has(registration.campaignId)) {
      addEdge({
        id: `registration_campaign:${registration.id}`,
        from: nodeId("campaign", registration.campaignId),
        to: nodeId("developer", registration.participantId),
        label: "registered",
        evidence,
        simulated: false,
      });
    }
  }

  for (const record of input.attribution) {
    if (!record.conversionEventId) continue;
    const conversionNode = [
      nodeId("outcome", record.conversionEventId),
      nodeId("api_event", record.conversionEventId),
      nodeId("project", record.conversionEventId),
    ].find((candidate) => nodes.has(candidate));
    if (!conversionNode) continue;
    const evidence: EvidenceEdgeEvidence = {
      kind: "attribution",
      recordId: record.id,
      occurredAt: record.calculatedAt.toISOString(),
      sourceType: null,
      verificationStatus: null,
      provenanceLabel: null,
      detail: `Attribution model: ${record.model.replaceAll("_", " ")}.`,
      metadata: { model: record.model },
    };
    if (record.campaignId && campaignById.has(record.campaignId)) {
      addEdge({
        id: `attribution_campaign:${record.id}`,
        from: nodeId("campaign", record.campaignId),
        to: conversionNode,
        label: "attributed conversion",
        evidence,
        simulated: false,
      });
    }
    if (
      record.campaignSourceId &&
      sourceById.has(record.campaignSourceId)
    ) {
      addEdge({
        id: `attribution_source:${record.id}`,
        from: nodeId("source", record.campaignSourceId),
        to: conversionNode,
        label: "attributed conversion",
        evidence,
        simulated: false,
      });
    }
    if (participantById.has(record.participantId)) {
      addEdge({
        id: `attribution_developer:${record.id}`,
        from: nodeId("developer", record.participantId),
        to: conversionNode,
        label: "converted",
        evidence,
        simulated: false,
      });
    }
  }

  const focusNodeId = nodeId(input.focus.type, input.focus.id);
  const reachable = new Set<string>();
  if (nodes.has(focusNodeId)) {
    const adjacency = new Map<string, string[]>();
    for (const edge of edges.values()) {
      if (!adjacency.has(edge.from)) adjacency.set(edge.from, []);
      if (!adjacency.has(edge.to)) adjacency.set(edge.to, []);
      adjacency.get(edge.from)?.push(edge.to);
      adjacency.get(edge.to)?.push(edge.from);
    }
    const queue = [focusNodeId];
    reachable.add(focusNodeId);
    while (queue.length > 0) {
      const current = queue.shift() as string;
      for (const next of adjacency.get(current) ?? []) {
        if (!reachable.has(next)) {
          reachable.add(next);
          queue.push(next);
        }
      }
    }
  }

  const filteredNodes = Array.from(nodes.values()).filter((node) =>
    reachable.has(node.id),
  );
  const filteredEdges = Array.from(edges.values()).filter(
    (edge) => reachable.has(edge.from) && reachable.has(edge.to),
  );

  return {
    focus: input.focus,
    nodes: filteredNodes,
    edges: filteredEdges,
    summary: {
      nodeCount: filteredNodes.length,
      edgeCount: filteredEdges.length,
      simulatedEdges: filteredEdges.filter((edge) => edge.simulated).length,
    },
  };
}
