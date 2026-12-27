import { describe, expect, it } from 'vitest';
import { createFlagshipDemoWorkspace } from '@/lib/demo-workspace';
import {
  AITestRequestSchema,
  AITestResponseDataSchema,
  ApiErrorCodeSchema,
  ChatRequestSchema,
  CrossLinkSchema,
  ExpandNodeRequestSchema,
  GroundingModeSchema,
  LayoutNodePositionsSchema,
  MindMapNodeSchema,
  MindMapWorkspaceSchema,
  NodePositionSchema,
  ProposalStatusSchema,
  RuntimeAIConfigSchema,
  isAllowedAiBaseUrl,
  isPrivateOrMetadataHost,
} from '@/lib/schemas';
import {
  markdownToRootNode,
  mermaidToRootNode,
  workspaceToMarkdown,
  workspaceToMermaid,
} from '@/lib/sync/markdown-mermaid';

function seedCycle2Metadata() {
  const ws = createFlagshipDemoWorkspace();
  const qkv = ws.rootNode.children.find((c) => c.id === 'n_qkv')!;
  qkv.branchQuestion = 'Why divide dot products by sqrt(d_k)?';
  qkv.exploreLater = true;
  qkv.proposalStatus = 'proposed';
  qkv.proposalBatchId = 'batch_1';

  const xl = ws.crossLinks[0];
  xl.proposalStatus = 'proposed';
  xl.proposalBatchId = 'batch_xl_1';

  return ws;
}

describe('Cycle 2 Slice C2-1: Additive schemaVersion 1 contracts & permanent-ID sync', () => {
  it('validates a v1.0 workspace with zero Cycle 2 optional fields', () => {
    const ws = createFlagshipDemoWorkspace();
    const parsed = MindMapWorkspaceSchema.safeParse(ws);
    expect(parsed.success).toBe(true);
  });

  it('validates Cycle 2 additive schemas and rejects out-of-bounds inputs', () => {
    expect(ProposalStatusSchema.safeParse('accepted').success).toBe(true);
    expect(ProposalStatusSchema.safeParse('proposed').success).toBe(true);
    expect(ProposalStatusSchema.safeParse('pending').success).toBe(false);

    expect(GroundingModeSchema.safeParse('strict_source').success).toBe(true);
    expect(GroundingModeSchema.safeParse('open_explore').success).toBe(true);
    expect(GroundingModeSchema.safeParse('hybrid').success).toBe(false);

    expect(NodePositionSchema.safeParse({ x: 10, y: -25.5 }).success).toBe(true);
    expect(NodePositionSchema.safeParse({ x: Number.NaN, y: 0 }).success).toBe(false);
    expect(NodePositionSchema.safeParse({ x: Number.POSITIVE_INFINITY, y: 0 }).success).toBe(false);

    expect(LayoutNodePositionsSchema.safeParse({}).success).toBe(true);
    expect(
      LayoutNodePositionsSchema.safeParse({
        balanced: { root: { x: 10, y: 20 } },
      }).success
    ).toBe(true);
    expect(
      LayoutNodePositionsSchema.safeParse({
        balanced: { root: { x: Number.NaN, y: 20 } },
      }).success
    ).toBe(false);

    expect(ApiErrorCodeSchema.safeParse('AI_AUTH_FAILED').success).toBe(true);
    expect(ApiErrorCodeSchema.safeParse('AI_MODEL_NOT_FOUND').success).toBe(true);
    expect(ApiErrorCodeSchema.safeParse('AI_LOCAL_UNREACHABLE').success).toBe(true);

    expect(AITestRequestSchema.safeParse({}).success).toBe(true);
    expect(
      AITestResponseDataSchema.safeParse({
        provider: 'openai',
        model: 'gpt-4o-mini',
        latencyMs: 142,
        source: 'byok',
      }).success
    ).toBe(true);

    const ws = seedCycle2Metadata();
    const qkv = ws.rootNode.children.find((c) => c.id === 'n_qkv')!;
    expect(MindMapNodeSchema.safeParse(qkv).success).toBe(true);
    expect(
      MindMapNodeSchema.safeParse({ ...qkv, branchQuestion: 'q'.repeat(161) }).success
    ).toBe(false);
    expect(
      MindMapNodeSchema.safeParse({ ...qkv, proposalBatchId: 'b'.repeat(65) }).success
    ).toBe(false);
    expect(
      MindMapNodeSchema.safeParse({ ...qkv, proposalStatus: 'draft' }).success
    ).toBe(false);

    expect(
      CrossLinkSchema.safeParse({ ...ws.crossLinks[0], proposalBatchId: 'x'.repeat(65) }).success
    ).toBe(false);

    expect(
      MindMapWorkspaceSchema.safeParse({
        ...ws,
        trail: Array.from({ length: 41 }, (_, i) => `n_${i}`),
      }).success
    ).toBe(false);

    expect(
      MindMapWorkspaceSchema.safeParse({
        ...ws,
        nodePositions: { balanced: { root: { x: Number.POSITIVE_INFINITY, y: 0 } } },
      }).success
    ).toBe(false);

    expect(
      ExpandNodeRequestSchema.safeParse({
        workspaceTitle: 'Test',
        node: { id: 'n1', topic: 'Topic', summary: 'Summary' },
        question: 'Why did this happen?',
        strictSourceOnly: true,
      }).success
    ).toBe(true);
    expect(
      ExpandNodeRequestSchema.safeParse({
        workspaceTitle: 'Test',
        node: { id: 'n1', topic: 'Topic', summary: 'Summary' },
        question: 'q'.repeat(241),
      }).success
    ).toBe(false);
    expect(
      ExpandNodeRequestSchema.safeParse({
        workspaceTitle: 'Test',
        node: { id: 'n1', topic: 'Topic', summary: 'Summary' },
        question: '   ',
      }).success
    ).toBe(false);

    expect(
      ChatRequestSchema.safeParse({
        message: 'Explain this',
        workspaceTitle: 'Test',
        strictSourceOnly: true,
      }).success
    ).toBe(true);
  });

  it('round-trips Markdown with permanent HTML comment IDs, preserving metadata and editing summary', () => {
    const ws = seedCycle2Metadata();
    const md = workspaceToMarkdown(ws.rootNode);

    expect(md).toContain('<!-- id:root -->');
    expect(md).toContain('<!-- id:n_qkv -->');
    expect(md).toContain('<!-- id:n_variance -->');

    const editedMd = md
      .replace(
        '## Scaled Dot-Product Attention <!-- id:n_qkv -->',
        '## Renamed Attention Core <!-- id:n_qkv -->'
      )
      .replace(
        'Projects token embeddings into Queries, Keys, and Values, dividing dot products by sqrt(d_k) before softmax normalization.',
        'Updated summary paragraph after rename.'
      );

    const rebuilt = markdownToRootNode(editedMd, ws.rootNode);
    const qkv = rebuilt.children.find((c) => c.id === 'n_qkv');

    expect(qkv).toBeDefined();
    expect(qkv?.topic).toBe('Renamed Attention Core');
    expect(qkv?.summary).toBe('Updated summary paragraph after rename.');
    expect(qkv?.topic).not.toContain('<!--');
    expect(qkv?.summary).not.toContain('<!--');
    expect(qkv?.anchors.length).toBe(2);
    expect(qkv?.lenses.length).toBe(1);
    expect(qkv?.mastery).toBe('mastered');
    expect(qkv?.masteryScore).toBe(92);
    expect(qkv?.branchQuestion).toBe('Why divide dot products by sqrt(d_k)?');
    expect(qkv?.exploreLater).toBe(true);
    expect(qkv?.proposalStatus).toBe('proposed');
    expect(qkv?.proposalBatchId).toBe('batch_1');

    // Hand-written line without ID falls back to topic matching or creates unique ID
    const withHandwritten =
      editedMd +
      '\n## Brand New Topic\n- **Multi-Head Subspaces**: Kept via topic fallback.\n';
    const rebuiltFallback = markdownToRootNode(withHandwritten, ws.rootNode);
    const brandNew = rebuiltFallback.children.find((c) => c.topic === 'Brand New Topic');
    expect(brandNew?.id).toMatch(/^md_b_/);

    // Duplicate pasted ID comment gets a fresh unique ID instead of duplicating n_qkv
    const withDuplicateId =
      editedMd + '\n## Pasted Duplicate <!-- id:n_qkv -->\nDuplicate body.\n';
    const rebuiltDup = markdownToRootNode(withDuplicateId, ws.rootNode);
    const qkvMatches = rebuiltDup.children.filter((c) => c.id === 'n_qkv');
    expect(qkvMatches.length).toBe(1);
    const dupNode = rebuiltDup.children.find((c) => c.topic === 'Pasted Duplicate');
    expect(dupNode).toBeDefined();
    expect(dupNode?.id).not.toBe('n_qkv');

    // Hand-written topic-matching line BEFORE explicit ID line cannot steal metadata
    const withPreemptiveTopic =
      `# ${ws.rootNode.topic} <!-- id:root -->\n\n` +
      `## Multi-Head Subspaces\nNo ID on this new heading.\n\n` +
      `## Multi-Head Subspaces <!-- id:n_mha -->\nReal node summary.\n`;
    const rebuiltPreempt = markdownToRootNode(withPreemptiveTopic, ws.rootNode);
    const realMha = rebuiltPreempt.children.find((c) => c.id === 'n_mha');
    expect(realMha?.anchors.length).toBe(1);
    expect(realMha?.summary).toBe('Real node summary.');
    const imposterMha = rebuiltPreempt.children.find(
      (c) => c.topic === 'Multi-Head Subspaces' && c.id !== 'n_mha'
    );
    expect(imposterMha?.anchors.length).toBe(0);
  });

  it('round-trips Mermaid with permanent IDs and preserves/parses dashed cross-links', () => {
    const ws = seedCycle2Metadata();
    const mermaid = workspaceToMermaid(ws.rootNode, ws.crossLinks);

    const editedMermaid =
      mermaid.replace(
        'n_qkv["Scaled Dot-Product Attention"]',
        'n_qkv["Renamed Attention Core"]'
      ) +
      '  n_mha -. "informs" .-> n_flash\n' +
      '  n_complexity -. "cf. eq. 2" .-> n_qkv\n';

    const { rootNode, crossLinks } = mermaidToRootNode(
      editedMermaid,
      ws.rootNode,
      ws.crossLinks
    );

    const qkv = rootNode.children.find((c) => c.id === 'n_qkv');
    expect(qkv).toBeDefined();
    expect(qkv?.topic).toBe('Renamed Attention Core');
    expect(qkv?.anchors.length).toBe(2);
    expect(qkv?.lenses.length).toBe(1);
    expect(qkv?.mastery).toBe('mastered');
    expect(qkv?.branchQuestion).toBe('Why divide dot products by sqrt(d_k)?');
    expect(qkv?.exploreLater).toBe(true);
    expect(qkv?.proposalStatus).toBe('proposed');
    expect(qkv?.proposalBatchId).toBe('batch_1');

    // Existing cross-link metadata preserved
    const existingXl = crossLinks.find(
      (xl) => xl.sourceNodeId === 'n_variance' && xl.targetNodeId === 'n_mha'
    );
    expect(existingXl?.id).toBe('xl_1');
    expect(existingXl?.relation).toBe('supports');
    expect(existingXl?.rationale).toBe(ws.crossLinks[0].rationale);
    expect(existingXl?.isAiSuggested).toBe(false);
    expect(existingXl?.proposalStatus).toBe('proposed');
    expect(existingXl?.proposalBatchId).toBe('batch_xl_1');

    // Newly added dashed cross-link parsed without polluting hierarchy (including quoted label with periods)
    const newXl = crossLinks.find(
      (xl) => xl.sourceNodeId === 'n_mha' && xl.targetNodeId === 'n_flash'
    );
    expect(newXl?.relation).toBe('bridges');
    expect(newXl?.label).toBe('informs');

    const periodXl = crossLinks.find(
      (xl) => xl.sourceNodeId === 'n_complexity' && xl.targetNodeId === 'n_qkv'
    );
    expect(periodXl?.label).toBe('cf. eq. 2');

    const mha = rootNode.children.find((c) => c.id === 'n_mha');
    expect(mha?.children.some((c) => c.id === 'n_flash')).toBe(false);

    // Unparseable/empty Mermaid returns existing root and crossLinks safely
    const safeEmpty = mermaidToRootNode('', ws.rootNode, ws.crossLinks);
    expect(safeEmpty.rootNode).toBe(ws.rootNode);
    expect(safeEmpty.crossLinks).toEqual(ws.crossLinks);
  });

  it('hardens isAllowedAiBaseUrl against loopback/IPv6/CGNAT/internal/credentials and enforces AITestRequestSchema.strict()', () => {
    const blockedUrls = [
      'https://127.0.0.1/v1',
      'https://0.0.0.0/v1',
      'https://0.1.2.3/v1',
      'https://localhost/v1',
      'https://localhost./v1',
      'https://sub.localhost/v1',
      'https://[::1]/v1',
      'https://[::]/v1',
      'https://100.64.0.1/v1',
      'https://169.254.1.1/v1',
      'https://169.254.169.254/latest',
      'https://[fc00::1]/v1',
      'https://[fd12::1]/v1',
      'https://[fe80::1]/v1',
      'https://[fe81::1]/v1',
      'https://[febf::1]/v1',
      'https://[::ffff:127.0.0.1]/v1',
      'https://[::127.0.0.1]/v1',
      'https://[::169.254.169.254]/v1',
      'https://[64:ff9b::169.254.169.254]/v1',
      'https://[2002:7f00:0001::]/v1',
      'https://[2001:0000:4136:e378::1]/v1',
      'https://[::1234]/v1',
      'https://[fec0::1]/v1',
      'https://[ff02::1]/v1',
      'https://198.18.0.1/v1',
      'https://224.0.0.1/v1',
      'https://240.0.0.1/v1',
      'https://metadata.google.internal/v1',
      'https://metadata.google.internal./v1',
      'https://api.internal/v1',
      'https://api.internal./v1',
      'https://user:pass@api.openai.com/v1',
      'http://user:pass@localhost:11434/v1',
      'http://0.0.0.0:11434/v1',
      'http://10.0.0.1:11434/v1',
      'http://localhost:8080/v1',
      'http://127.0.0.1:6379/v1',
      'http://localhost/v1',
    ];
    for (const url of blockedUrls) {
      expect(isAllowedAiBaseUrl(url), `expected blocked: ${url}`).toBe(false);
    }

    const allowedUrls = [
      'https://api.openai.com/v1',
      'https://tokens.bd/v1',
      'https://fc-proxy.example.com/v1',
      'https://fdn.example.com/v1',
      'https://fcloud.example.com/v1',
      'http://localhost:11434/v1',
      'http://127.0.0.1:11434/v1',
      'http://[::1]:11434/v1',
    ];
    for (const url of allowedUrls) {
      expect(isAllowedAiBaseUrl(url), `expected allowed: ${url}`).toBe(true);
    }

    expect(isPrivateOrMetadataHost('fc-proxy.example.com')).toBe(false);
    expect(isPrivateOrMetadataHost('fd00::1')).toBe(true);
    expect(isPrivateOrMetadataHost('198.18.0.1')).toBe(true);

    expect(
      RuntimeAIConfigSchema.safeParse({
        provider: 'openai',
        apiKey: 'sk-valid\r\nX-Injected: 1',
      }).success
    ).toBe(false);
    expect(
      RuntimeAIConfigSchema.safeParse({
        provider: 'openai',
        model: 'gpt-4o-mini\nmalicious',
      }).success
    ).toBe(false);
    expect(
      RuntimeAIConfigSchema.safeParse({
        provider: 'openai',
        baseUrl: 'https://api.openai.com/v1\r\nX-Evil: 1',
      }).success
    ).toBe(false);

    expect(AITestRequestSchema.safeParse({}).success).toBe(true);
    expect(AITestRequestSchema.safeParse({ extra: 'nope' }).success).toBe(false);
  });
});
