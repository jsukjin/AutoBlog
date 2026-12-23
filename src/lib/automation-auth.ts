import { NextRequest } from "next/server";

export function assertAutomationRequest(request: NextRequest) {
  const expected = process.env.AUTOMATION_API_TOKEN;
  if (!expected) throw new Error("AUTOMATION_API_TOKEN is not configured");
  if (request.headers.get("authorization") !== `Bearer ${expected}` && request.headers.get("x-automation-token") !== expected) {
    throw new Error("Unauthorized");
  }
}
