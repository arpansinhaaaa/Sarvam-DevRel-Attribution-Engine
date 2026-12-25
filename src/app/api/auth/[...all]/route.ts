import { toNextJsHandler } from "better-auth/next-js";
import type { NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";

type AuthHandlers = ReturnType<typeof toNextJsHandler>;

let handlers: AuthHandlers | null = null;

function getHandlers(): AuthHandlers {
  handlers ??= toNextJsHandler(getAuth());
  return handlers;
}

export function GET(request: NextRequest) {
  return getHandlers().GET(request);
}

export function POST(request: NextRequest) {
  return getHandlers().POST(request);
}
