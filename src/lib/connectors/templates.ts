import { CANONICAL_EVENT_NAMES } from "@/lib/canonical-events";
import type {
  ConnectorAuthType,
  ConnectorEventMapping,
} from "./adapter";

export type ConnectorTemplate = {
  id: string;
  name: string;
  description: string;
  authType: ConnectorAuthType;
  note: string;
  eventMappings: ConnectorEventMapping[];
};

/**
 * Starter templates for the custom platform connector. They pre-fill the
 * auth type and event mapping so a team can adapt its platform events in
 * minutes. They are starting points, not certified integrations: send a
 * test event and adjust the mapping to match your platform.
 */
export const CONNECTOR_TEMPLATES: ConnectorTemplate[] = [
  {
    id: "posthog",
    name: "PostHog",
    description: "Product analytics events from PostHog.",
    authType: "signature",
    note: "Forward PostHog events through a small relay that signs requests with your integration secret, or switch to a bearer token.",
    eventMappings: [
      {
        externalEventName: "user_signed_up",
        canonicalEventName: "developer_account_created",
      },
      {
        externalEventName: "api_key_created",
        canonicalEventName: "api_key_created",
      },
      {
        externalEventName: "first_api_call",
        canonicalEventName: "first_api_call_succeeded",
      },
      {
        externalEventName: "api_call_succeeded",
        canonicalEventName: "api_call_succeeded",
      },
      {
        externalEventName: "api_call_failed",
        canonicalEventName: "api_call_failed",
      },
      {
        externalEventName: "repeated_api_usage",
        canonicalEventName: "repeated_api_usage",
      },
    ],
  },
  {
    id: "segment",
    name: "Segment",
    description: "Track and identify events from Segment.",
    authType: "signature",
    note: "Use a Segment webhook destination or a relay that signs requests with your integration secret.",
    eventMappings: [
      {
        externalEventName: "identify",
        canonicalEventName: "developer_account_created",
      },
      {
        externalEventName: "api_key_created",
        canonicalEventName: "api_key_created",
      },
      {
        externalEventName: "first_api_call",
        canonicalEventName: "first_api_call_succeeded",
      },
      {
        externalEventName: "api_call_succeeded",
        canonicalEventName: "api_call_succeeded",
      },
      {
        externalEventName: "api_call_failed",
        canonicalEventName: "api_call_failed",
      },
      {
        externalEventName: "project_submitted",
        canonicalEventName: "project_submitted",
      },
    ],
  },
  {
    id: "mixpanel",
    name: "Mixpanel",
    description: "Product events from Mixpanel.",
    authType: "signature",
    note: "Forward Mixpanel events through a relay that signs requests with your integration secret.",
    eventMappings: [
      {
        externalEventName: "signup",
        canonicalEventName: "developer_account_created",
      },
      {
        externalEventName: "api_key_created",
        canonicalEventName: "api_key_created",
      },
      {
        externalEventName: "first_api_call",
        canonicalEventName: "first_api_call_succeeded",
      },
      {
        externalEventName: "api_call_succeeded",
        canonicalEventName: "api_call_succeeded",
      },
      {
        externalEventName: "api_call_failed",
        canonicalEventName: "api_call_failed",
      },
      {
        externalEventName: "project_created",
        canonicalEventName: "project_created",
      },
    ],
  },
  {
    id: "amplitude",
    name: "Amplitude",
    description: "Product analytics events from Amplitude.",
    authType: "signature",
    note: "Forward Amplitude events through a relay that signs requests with your integration secret.",
    eventMappings: [
      {
        externalEventName: "sign_up",
        canonicalEventName: "developer_account_created",
      },
      {
        externalEventName: "api_key_created",
        canonicalEventName: "api_key_created",
      },
      {
        externalEventName: "first_api_call",
        canonicalEventName: "first_api_call_succeeded",
      },
      {
        externalEventName: "api_call_succeeded",
        canonicalEventName: "api_call_succeeded",
      },
      {
        externalEventName: "api_call_failed",
        canonicalEventName: "api_call_failed",
      },
      {
        externalEventName: "project_created",
        canonicalEventName: "project_created",
      },
    ],
  },
  {
    id: "stripe",
    name: "Stripe",
    description: "Billing and customer events from Stripe webhooks.",
    authType: "signature",
    note: "Stripe signs with its own header. Verify the Stripe signature in a relay, then sign the BuildTrail request with your integration secret.",
    eventMappings: [
      {
        externalEventName: "customer.created",
        canonicalEventName: "developer_account_created",
      },
      {
        externalEventName: "payment_intent.succeeded",
        canonicalEventName: "api_call_succeeded",
      },
      {
        externalEventName: "payment_intent.payment_failed",
        canonicalEventName: "api_call_failed",
      },
    ],
  },
  {
    id: "clerk",
    name: "Clerk",
    description: "Authentication events from Clerk webhooks.",
    authType: "signature",
    note: "Verify the Clerk webhook signature in a relay, then sign the BuildTrail request with your integration secret.",
    eventMappings: [
      {
        externalEventName: "user.created",
        canonicalEventName: "developer_account_created",
      },
      {
        externalEventName: "session.created",
        canonicalEventName: "developer_returned",
      },
    ],
  },
  {
    id: "supabase",
    name: "Supabase",
    description: "Auth and database webhook events from Supabase.",
    authType: "signature",
    note: "Verify the Supabase webhook secret in a relay, then sign the BuildTrail request with your integration secret.",
    eventMappings: [
      {
        externalEventName: "user.created",
        canonicalEventName: "developer_account_created",
      },
      {
        externalEventName: "sign_in",
        canonicalEventName: "developer_returned",
      },
      {
        externalEventName: "api_key_created",
        canonicalEventName: "api_key_created",
      },
    ],
  },
  {
    id: "firebase",
    name: "Firebase",
    description: "Authentication events from Firebase.",
    authType: "signature",
    note: "Forward Firebase auth events through a relay that signs requests with your integration secret.",
    eventMappings: [
      {
        externalEventName: "user.created",
        canonicalEventName: "developer_account_created",
      },
      {
        externalEventName: "user.sign_in",
        canonicalEventName: "developer_returned",
      },
    ],
  },
];

export function getConnectorTemplate(
  id: string,
): ConnectorTemplate | undefined {
  return CONNECTOR_TEMPLATES.find((template) => template.id === id);
}

/**
 * Returns a copy of the template mappings with only valid canonical event
 * names. Used by the form and by tests so a template can never write an
 * unknown event name into the connector configuration.
 */
export function templateEventMappings(
  template: ConnectorTemplate,
): ConnectorEventMapping[] {
  return template.eventMappings
    .filter((mapping) =>
      (CANONICAL_EVENT_NAMES as readonly string[]).includes(
        mapping.canonicalEventName,
      ),
    )
    .map((mapping) => ({ ...mapping }));
}
