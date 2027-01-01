// The published tool rows. Each price is the vendor's own list price as published on its pricing page,
// read 2026-12-29; `source` links that page. Free flag: there is a way to use it without paying.
export type ToolRow = { key: string; name: string; runs: string; pricing: string; free: boolean; source: string; freeNote?: string };
export const READ_DATE = "2026-12-29";
export const READ_LABEL = "29 Dec 2026";
export const toolRows: ToolRow[] = [
  { key: "claude-code", name: "Claude Code", runs: "Terminal", pricing: "Paid subscription: Pro $20/mo; Max $100–$200/mo", free: false, freeNote: "Subscription only", source: "https://www.anthropic.com/pricing" },
  { key: "cursor", name: "Cursor", runs: "Editor", pricing: "Hobby free; Pro $20/mo; Pro+ $60/mo", free: true, freeNote: "Free tier with paid plans", source: "https://cursor.com/pricing" },
  { key: "gemini-cli", name: "Gemini CLI", runs: "Terminal", pricing: "Free with a Google account; Google AI Pro $19.99/mo for more", free: true, source: "https://ai.google.dev/gemini-api/docs/pricing" },
  { key: "codex", name: "Codex", runs: "Terminal", pricing: "Limited use in ChatGPT Free; Plus $20/mo; Pro $200/mo", free: true, source: "https://openai.com/chatgpt/pricing/" },
  { key: "github-copilot", name: "GitHub Copilot", runs: "Editor", pricing: "Free; Pro $10/user/mo; Pro+ $39/user/mo", free: true, source: "https://github.com/features/copilot/plans" },
  { key: "cursor-cli", name: "Cursor CLI", runs: "Terminal", pricing: "Included in Cursor plans: Hobby free; Pro $20/mo", free: true, source: "https://cursor.com/pricing" },
  { key: "qwen-code", name: "Qwen Code", runs: "Terminal", pricing: "CLI free (Apache-2.0); you pay the model: Coding Plan from $5/mo or API tokens", free: true, source: "https://github.com/QwenLM/qwen-code" },
  { key: "opencode", name: "OpenCode", runs: "Terminal", pricing: "Free, open source; models billed by their provider, OpenCode Zen per token", free: true, source: "https://opencode.ai/zen" },
  { key: "zed", name: "Zed", runs: "Editor", pricing: "Editor free; Zed Pro $10/mo", free: true, source: "https://zed.ai/pricing" },
  { key: "jetbrains-ai", name: "JetBrains AI", runs: "Editor", pricing: "AI Free $0; AI Pro $10/user/mo; AI Ultimate $30/mo", free: true, source: "https://www.jetbrains.com/ai-website/pricing/" },
  { key: "kimi-code", name: "Kimi Code", runs: "Terminal", pricing: "No free tier; $15 a month on annual billing with Kimi Plus", free: false, source: "https://pickaidir.com/tool/kimi-k3-1-pro/" },
  { key: "amp", name: "Amp", runs: "Terminal", pricing: "Hobby free, credits pay as you go; Megawatt $20/mo", free: true, source: "https://ampcode.com/docs/markdown/pricing" },
  { key: "windsurf", name: "Windsurf", runs: "Editor", pricing: "Free; Pro $20/mo; Max $200/mo", free: true, source: "https://windsurf.com/pricing" },
  { key: "cline", name: "Cline", runs: "Editor", pricing: "Free, open source; you pay your model provider's API tokens", free: true, source: "https://cline.bot/pricing" },
  { key: "amazon-q-developer", name: "Amazon Q Developer", runs: "Editor", pricing: "Free, 50 agentic requests/mo; Pro $19/user/mo", free: true, source: "https://aws.amazon.com/q/developer/pricing/" },
];
