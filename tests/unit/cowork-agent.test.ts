import { describe, expect, it } from "vitest";
import { extractCoworkText } from "../../src/lib/sarvam/cowork-agent";

describe("CoWork Managed Agents response parsing", () => {
  it("joins SSE text deltas", () => {
    const raw = [
      'event: response.output_text.delta',
      'data: {"type":"response.output_text.delta","delta":"Weekly "}',
      "",
      'data: {"type":"response.output_text.delta","delta":"highlights"}',
      "",
      "data: [DONE]",
    ].join("\n");
    expect(extractCoworkText(raw, "text/event-stream")).toBe(
      "Weekly highlights",
    );
  });

  it("reads a full message from SSE parts", () => {
    const raw = `data: ${JSON.stringify({
      type: "message",
      message: {
        role: "assistant",
        parts: [{ type: "text", text: "Full draft text." }],
      },
    })}`;
    expect(extractCoworkText(raw, "text/event-stream")).toBe(
      "Full draft text.",
    );
  });

  it("reads a JSON response body", () => {
    const raw = JSON.stringify({ output_text: "JSON draft text." });
    expect(extractCoworkText(raw, "application/json")).toBe(
      "JSON draft text.",
    );
  });

  it("reads OpenAI-style choices", () => {
    const raw = JSON.stringify({
      choices: [{ message: { content: "Choice draft." } }],
    });
    expect(extractCoworkText(raw, "application/json")).toBe("Choice draft.");
  });

  it("falls back to plain text", () => {
    expect(extractCoworkText("Plain draft.", "text/plain")).toBe(
      "Plain draft.",
    );
  });

  it("returns an empty string for empty input", () => {
    expect(extractCoworkText("   ", "text/event-stream")).toBe("");
  });
});
