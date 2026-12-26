import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { createFlagshipDemoWorkspace } from '@/lib/demo-workspace';
import { boxesCollideWithGap, MIN_NODE_GAP } from '@/lib/layout/local-placement';
import { computeSpatialLayout } from '@/lib/layout/spatial-engine';
import { resetRateLimitStore } from '@/lib/rate-limit';
import { MindMapWorkspaceSchema, type MindMapWorkspace } from '@/lib/schemas';
import {
  markdownToRootNode,
  mermaidToRootNode,
  workspaceToMarkdown,
  workspaceToMermaid,
} from '@/lib/sync/markdown-mermaid';
import { useWorkspaceStore } from '@/store/workspace-store';
import { POST as aiTestPost } from '@/app/api/ai/test/route';
import { POST as chatPost } from '@/app/api/chat/route';
import { POST as expandPost } from '@/app/api/expand/route';
import { formatConnectionTestResult } from '@/components/ByokSettingsModal';

const ENV_KEYS = ['AI_PROVIDER', 'AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL'] as const;

function encodeByok(config: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(config), 'utf8').toString('base64');
}

describe('Cycle 2 Slice C2-9: End-to-End Seam Lifecycle & BYOK Diagnostics', () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    resetRateLimitStore();
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    }
  });

  it('validates both legacy v1.0 workspace (no Cycle 2 optional fields) and v1.1 demo workspace', () => {
    const demo = createFlagshipDemoWorkspace();
    expect(MindMapWorkspaceSchema.safeParse(demo).success).toBe(true);

    const legacy = {
      ...demo,
      groundingMode: undefined,
      nodePositions: undefined,
      trail: undefined,
      rootNode: {
        ...demo.rootNode,
        children: demo.rootNode.children.map((c) => ({
          ...c,
          branchQuestion: undefined,
          exploreLater: undefined,
          proposalStatus: undefined,
          proposalBatchId: undefined,
        })),
      },
      crossLinks: demo.crossLinks.map((xl) => ({
        ...xl,
        proposalStatus: undefined,
        proposalBatchId: undefined,
      })),
    };
    const parsedLegacy = MindMapWorkspaceSchema.safeParse(legacy);
    expect(parsedLegacy.success).toBe(true);
  });

  it('enforces Branch-by-Question propagation and strict source-only refusals on /api/expand and /api/chat', async () => {
    const demo = createFlagshipDemoWorkspace();
    const targetNode = demo.rootNode.children[0];

    const strictExpandReq = new NextRequest('http://localhost/api/expand', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '198.51.100.21' },
      body: JSON.stringify({
        node: targetNode,
        workspaceTitle: demo.title,
        question: 'What was the GDP of Atlantis in 2024?',
        strictSourceOnly: true,
        sources: demo.sources.map((s) => ({
          id: s.id,
          type: s.type,
          title: s.title,
          segments: s.segments,
        })),
      }),
    });
    const strictExpandRes = await expandPost(strictExpandReq);
    expect(strictExpandRes.status).toBe(200);
    const strictExpandJson = await strictExpandRes.json();
    expect(strictExpandJson.ok).toBe(true);
    expect(strictExpandJson.data.insufficientSource).toBe(true);
    expect(strictExpandJson.data.children).toEqual([]);

    const openExpandReq = new NextRequest('http://localhost/api/expand', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '198.51.100.22' },
      body: JSON.stringify({
        node: targetNode,
        workspaceTitle: demo.title,
        question: 'Why did this happen?',
        strictSourceOnly: false,
        sources: demo.sources.map((s) => ({
          id: s.id,
          type: s.type,
          title: s.title,
          segments: s.segments,
        })),
      }),
    });
    const openExpandRes = await expandPost(openExpandReq);
    expect(openExpandRes.status).toBe(200);
    const openExpandJson = await openExpandRes.json();
    expect(openExpandJson.ok).toBe(true);
    expect(openExpandJson.data.children.length).toBeGreaterThan(0);
    for (const child of openExpandJson.data.children) {
      expect(child.branchQuestion).toBe('Why did this happen?');
    }

    const strictChatReq = new NextRequest('http://localhost/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '198.51.100.23' },
      body: JSON.stringify({
        node: targetNode,
        workspaceTitle: demo.title,
        message: 'What was the GDP of Atlantis in 2024?',
        strictSourceOnly: true,
        sources: demo.sources.map((s) => ({
          id: s.id,
          type: s.type,
          title: s.title,
          segments: s.segments,
        })),
      }),
    });
    const strictChatRes = await chatPost(strictChatReq);
    expect(strictChatRes.status).toBe(200);
    const strictChatJson = await strictChatRes.json();
    expect(strictChatJson.ok).toBe(true);
    expect(strictChatJson.data.insufficientSource).toBe(true);
    expect(strictChatJson.data.reply).toContain('Not answered in your sources');
  });

  it('returns AI_KEY_MISSING and blocks SSRF baseUrl on POST /api/ai/test', async () => {
    const missingReq = new NextRequest('http://localhost/api/ai/test', {
      method: 'POST',
      headers: { 'x-real-ip': '198.51.100.30' },
    });
    const missingRes = await aiTestPost(missingReq);
    expect(missingRes.status).toBe(401);
    const missingJson = await missingRes.json();
    expect(missingJson.error.code).toBe('AI_KEY_MISSING');

    const ssrfReq = new NextRequest('http://localhost/api/ai/test', {
      method: 'POST',
      headers: {
        'x-real-ip': '198.51.100.31',
        'x-mindweave-ai-config': encodeByok({
          provider: 'openai',
          apiKey: 'mw-test-key-0001',
          baseUrl: 'http://169.254.169.254/v1',
        }),
      },
    });
    const ssrfRes = await aiTestPost(ssrfReq);
    expect(ssrfRes.status).toBe(400);
    const ssrfJson = await ssrfRes.json();
    expect(ssrfJson.error.code).toBe('VALIDATION_ERROR');
  });

  it('preserves pinned coordinates and avoids AABB overlap when adding a proposed child', async () => {
    const base = createFlagshipDemoWorkspace();
    const initial = await computeSpatialLayout(base, new Set(), 'balanced');
    const pinnedRoot = initial.resolvedPositions.root;
    const pinnedQkv = initial.resolvedPositions.n_qkv;
    expect(pinnedRoot).toBeDefined();
    expect(pinnedQkv).toBeDefined();

    const wsWithProposed: MindMapWorkspace = {
      ...base,
      nodePositions: { balanced: initial.resolvedPositions },
      rootNode: {
        ...base.rootNode,
        children: base.rootNode.children.map((c) =>
          c.id === 'n_qkv'
            ? {
                ...c,
                children: [
                  ...c.children,
                  {
                    id: 'n_prop_c29',
                    parentId: 'n_qkv',
                    topic: 'Proposed Gradient Scaling Check',
                    summary: 'Added by branch-by-question probe',
                    level: 2,
                    children: [],
                    anchors: [],
                    lenses: [],
                    mastery: 'untested',
                    branchQuestion: 'Why did this happen?',
                    proposalStatus: 'proposed',
                    proposalBatchId: 'batch_c29',
                  },
                ],
              }
            : c
        ),
      },
    };

    const next = await computeSpatialLayout(wsWithProposed, new Set(), 'balanced', {
      forceFullLayout: false,
    });

    expect(next.nodes.find((n) => n.id === 'root')?.position).toEqual(pinnedRoot);
    expect(next.nodes.find((n) => n.id === 'n_qkv')?.position).toEqual(pinnedQkv);

    const propNode = next.nodes.find((n) => n.id === 'n_prop_c29');
    expect(propNode).toBeDefined();
    const propBox = {
      x: propNode!.position.x,
      y: propNode!.position.y,
      width: propNode!.width ?? 234,
      height: propNode!.height ?? 120,
    };

    for (const other of next.nodes) {
      if (other.id === 'n_prop_c29') continue;
      const otherBox = {
        x: other.position.x,
        y: other.position.y,
        width: other.width ?? 234,
        height: other.height ?? 120,
      };
      expect(boxesCollideWithGap(propBox, otherBox, MIN_NODE_GAP)).toBe(false);
    }
  });

  it('round-trips Markdown and Mermaid edits via permanent IDs without losing metadata or cross-links', () => {
    const ws = createFlagshipDemoWorkspace();
    const qkv = ws.rootNode.children.find((c) => c.id === 'n_qkv')!;
    qkv.branchQuestion = 'Why divide dot products by sqrt(d_k)?';
    qkv.exploreLater = true;
    qkv.proposalStatus = 'proposed';
    qkv.proposalBatchId = 'batch_sync_1';
    const originalAnchorCount = qkv.anchors.length;
    expect(originalAnchorCount).toBeGreaterThan(0);

    const md = workspaceToMarkdown(ws.rootNode);
    expect(md).toContain('<!-- id:n_qkv -->');
    const renamedMd = md.replace(qkv.topic, 'Scaled Dot-Product Mechanics');
    const parsedMd = markdownToRootNode(renamedMd, ws.rootNode);
    const mdNode = parsedMd.children.find((c) => c.id === 'n_qkv');
    expect(mdNode?.topic).toBe('Scaled Dot-Product Mechanics');
    expect(mdNode?.anchors.length).toBe(originalAnchorCount);
    expect(mdNode?.branchQuestion).toBe('Why divide dot products by sqrt(d_k)?');
    expect(mdNode?.exploreLater).toBe(true);
    expect(mdNode?.proposalStatus).toBe('proposed');

    const mmd = workspaceToMermaid(ws.rootNode, ws.crossLinks);
    const renamedMmd = mmd.replace(qkv.topic, 'Attention Scaling Core');
    const parsedMmd = mermaidToRootNode(renamedMmd, ws.rootNode, ws.crossLinks);
    const mmdNode = parsedMmd.rootNode.children.find((c) => c.id === 'n_qkv');
    expect(mmdNode?.topic).toBe('Attention Scaling Core');
    expect(mmdNode?.anchors.length).toBe(originalAnchorCount);
    expect(mmdNode?.branchQuestion).toBe('Why divide dot products by sqrt(d_k)?');
    expect(mmdNode?.exploreLater).toBe(true);
    expect(mmdNode?.proposalStatus).toBe('proposed');
    expect(parsedMmd.crossLinks.length).toBeGreaterThanOrEqual(ws.crossLinks.length);
  });

  it('accepts staged proposals, restores Focus Path collapse snapshot, and preserves sources across Undo/Redo', () => {
    const demo = createFlagshipDemoWorkspace();
    const sourcesRef = demo.sources;
    const withProposal: MindMapWorkspace = {
      ...demo,
      rootNode: {
        ...demo.rootNode,
        children: demo.rootNode.children.map((c, idx) =>
          idx === 0
            ? {
                ...c,
                proposalStatus: 'proposed',
                proposalBatchId: 'batch_store_1',
              }
            : c
        ),
      },
    };

    useWorkspaceStore.setState({
      workspace: withProposal,
      selectedNodeId: 'root',
      collapsedIds: new Set(['n_multihead']),
      focusPathActive: false,
      preFocusCollapsedIds: null,
      historyPast: [],
      historyFuture: [],
    });

    const store = useWorkspaceStore.getState();
    store.acceptProposalBatch('batch_store_1');
    const afterAccept = useWorkspaceStore.getState().workspace!;
    expect(afterAccept.rootNode.children[0].proposalStatus).toBe('accepted');
    expect(afterAccept.sources).toBe(sourcesRef);

    useWorkspaceStore.getState().selectNode(afterAccept.rootNode.children[0].id);
    useWorkspaceStore.getState().toggleFocusPath();
    expect(useWorkspaceStore.getState().focusPathActive).toBe(true);
    expect(useWorkspaceStore.getState().preFocusCollapsedIds).toEqual(new Set(['n_multihead']));

    useWorkspaceStore.getState().toggleFocusPath();
    expect(useWorkspaceStore.getState().focusPathActive).toBe(false);
    expect(useWorkspaceStore.getState().collapsedIds).toEqual(new Set(['n_multihead']));

    useWorkspaceStore.getState().undo();
    expect(useWorkspaceStore.getState().workspace!.rootNode.children[0].proposalStatus).toBe(
      'proposed'
    );
    expect(useWorkspaceStore.getState().workspace!.sources).toBe(sourcesRef);

    useWorkspaceStore.getState().redo();
    expect(useWorkspaceStore.getState().workspace!.rootNode.children[0].proposalStatus).toBe(
      'accepted'
    );
    expect(useWorkspaceStore.getState().workspace!.sources).toBe(sourcesRef);
  });

  it('formats BYOK connection test results cleanly for success and every API error code', () => {
    const okByok = formatConnectionTestResult(200, {
      ok: true,
      data: {
        provider: 'tokens_bd',
        model: 'deepseek-ai/deepseek-v4.1-flash-1017',
        latencyMs: 184,
        source: 'byok',
      },
    });
    expect(okByok.status).toBe('success');
    expect(okByok.title).toContain('Connected');
    expect(okByok.detail).toContain('184 ms');
    expect(okByok.detail).toContain('your browser key');

    const okServer = formatConnectionTestResult(200, {
      ok: true,
      data: {
        provider: 'openai',
        model: 'gpt-4o-mini',
        latencyMs: 95,
        source: 'server_env',
      },
    });
    expect(okServer.status).toBe('success');
    expect(okServer.detail).toContain('server .env');

    const expectedTitles = {
      AI_KEY_MISSING: 'No API Key Configured',
      AI_AUTH_FAILED: 'API Key Rejected',
      AI_MODEL_NOT_FOUND: 'Model Not Found',
      AI_LOCAL_UNREACHABLE: 'Local Ollama Unreachable',
      RATE_LIMITED: 'Rate Limit Reached',
      VALIDATION_ERROR: 'Invalid Configuration',
      AI_UPSTREAM_ERROR: 'Provider Request Failed',
    } as const;

    for (const [code, expectedTitle] of Object.entries(expectedTitles)) {
      const res = formatConnectionTestResult(400, {
        ok: false,
        error: { code, message: `Server message for ${code}` },
      });
      expect(res.status).toBe('error');
      expect(res.code).toBe(code);
      expect(res.title).toBe(expectedTitle);
      expect(res.detail).toContain(`Server message for ${code}`);
    }

    const malformed = formatConnectionTestResult(500, null);
    expect(malformed.status).toBe('error');
    expect(malformed.code).toBe('AI_UPSTREAM_ERROR');
    expect(malformed.title).toBe('Provider Request Failed');
  });
});
