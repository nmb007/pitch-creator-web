import type { BaseMessage } from "@langchain/core/messages";

export function messageText(message: BaseMessage): string {
  const { content } = message;
  if (typeof content === "string") {
    return content;
  }
  const parts: string[] = [];
  for (const part of content) {
    if (typeof part === "string") {
      parts.push(part);
      continue;
    }
    if (part.type === "text" && typeof part.text === "string") {
      parts.push(part.text);
    }
  }
  return parts.join("");
}

export function reasoningSegments(message: BaseMessage): string[] {
  const { content } = message;
  if (!Array.isArray(content)) {
    return [];
  }
  const out: string[] = [];
  for (const part of content) {
    if (typeof part === "string") {
      continue;
    }
    const type = String(part.type ?? "");
    if (type === "reasoning" || type === "thinking") {
      const text =
        "text" in part && typeof part.text === "string"
          ? part.text
          : "thinking" in part && typeof part.thinking === "string"
            ? part.thinking
            : "";
      if (text.trim()) {
        out.push(text.trim());
      }
    }
  }
  return out;
}