import { useState } from 'react';
import { Check, Copy, Plug, Terminal, X } from 'lucide-react';

interface McpConnectModalProps {
  open: boolean;
  onClose: () => void;
}

export function McpConnectModal({ open, onClose }: McpConnectModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://your-app.onrender.com';
  const mcpUrl = `${origin}/mcp`;

  const desktopConfig = JSON.stringify(
    {
      mcpServers: {
        closeroom: {
          command: 'npx',
          args: ['-y', 'mcp-remote', mcpUrl]
        }
      }
    },
    null,
    2
  );

  const samplePrompt = `Create a live proposal in CloseRoom for "Apex Manufacturing" (contact: Priya Verma, priya@apexmfg.com) for a "Supply Chain ERP Migration". Include 2 pricing tiers (Foundation $7,500 one-time and Full Plant Rollout $14,500 one-time marked recommended), 2 optional add-ons (Warehouse Barcode Kit $1,400 and 60-Day On-Site Support $2,200), and 3 delivery milestones.`;

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <Plug className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Connect CloseRoom to Claude (MCP)</h2>
              <p className="text-xs text-slate-500">Zero AI inside CloseRoom — your customer&apos;s Claude plan powers the writing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              1. Your Remote MCP Endpoint URL
            </label>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-slate-950 text-emerald-300 px-3.5 py-2.5 rounded-lg font-mono text-xs overflow-x-auto">
                {mcpUrl}
              </code>
              <button
                onClick={() => copyText('url', mcpUrl)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-indigo-600 text-white font-medium text-xs hover:bg-indigo-700 transition cursor-pointer"
              >
                {copiedKey === 'url' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedKey === 'url' ? 'Copied' : 'Copy URL'}
              </button>
            </div>
          </div>

          <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-4 space-y-2">
            <h3 className="font-semibold text-indigo-950">Option A — Claude Web (Pro / Max / Team)</h3>
            <ol className="list-decimal list-inside space-y-1 text-indigo-900/85 text-xs leading-relaxed">
              <li>
                Open <strong>claude.ai</strong> → <strong>Settings</strong> → <strong>Connectors</strong> →{' '}
                <strong>Add custom connector</strong>.
              </li>
              <li>
                Name it <code className="bg-white/80 px-1.5 py-0.5 rounded">CloseRoom</code> and paste the MCP URL above.
              </li>
              <li>Click Connect — all 5 CloseRoom tools appear immediately in your Claude chat.</li>
            </ol>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-slate-600" />
                Option B — Claude Desktop (claude_desktop_config.json)
              </h3>
              <button
                onClick={() => copyText('desktop', desktopConfig)}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'desktop' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'desktop' ? 'Copied JSON' : 'Copy JSON'}
              </button>
            </div>
            <pre className="bg-slate-900 text-slate-100 p-3 rounded-lg text-xs overflow-x-auto font-mono">
              {desktopConfig}
            </pre>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Try This Prompt in Claude</h3>
              <button
                onClick={() => copyText('prompt', samplePrompt)}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'prompt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'prompt' ? 'Copied Prompt' : 'Copy Prompt'}
              </button>
            </div>
            <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed">
              &ldquo;{samplePrompt}&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

