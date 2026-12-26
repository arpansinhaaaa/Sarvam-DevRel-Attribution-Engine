"use client";

import dynamic from "next/dynamic";

/**
 * Below-the-fold landing illustrations are client components. Loading them
 * through next/dynamic from a client wrapper splits their chunks out of the
 * landing page's initial JavaScript while keeping server rendering intact.
 */
export const AtlasCampaign = dynamic(() =>
  import("./atlas-graphics").then((m) => m.AtlasCampaign),
);
export const AtlasChart = dynamic(() =>
  import("./atlas-graphics").then((m) => m.AtlasChart),
);
export const AtlasGraph = dynamic(() =>
  import("./atlas-graphics").then((m) => m.AtlasGraph),
);
export const AtlasIntegrations = dynamic(() =>
  import("./atlas-graphics").then((m) => m.AtlasIntegrations),
);
export const AtlasPath = dynamic(() =>
  import("./atlas-graphics").then((m) => m.AtlasPath),
);
export const AtlasReport = dynamic(() =>
  import("./atlas-graphics").then((m) => m.AtlasReport),
);
export const AtlasTimeline = dynamic(() =>
  import("./atlas-graphics").then((m) => m.AtlasTimeline),
);
export const TrailArt = dynamic(() =>
  import("./trail-illustrations").then((m) => m.TrailArt),
);
export const TrailIcon = dynamic(() =>
  import("./trail-illustrations").then((m) => m.TrailIcon),
);
