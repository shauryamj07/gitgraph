import { SAMPLE_DIAGRAM, SAMPLE_REPO_INGESTED } from './sample-repo';
import type { GeneratedDiagram, IngestedRepo } from './types';

export interface PreviewNodeSpec {
  id: string;
  title: string;
  file: string;
  shape?: 'circle' | 'tile';
  tone: 'blue' | 'mint' | 'amber' | 'cyan' | 'indigo' | 'rose';
  col: number;
  row: number;
}

export interface PreviewGroupSpec {
  id: string;
  label: string;
  tone: 'blue' | 'mint' | 'amber' | 'cyan' | 'indigo' | 'rose';
  nodeIds: string[];
}

export interface PreviewEdgeSpec {
  from: string;
  to: string;
  label: string;
}

export interface ShowcaseRepoItem {
  id: string;
  chipLabel: string;
  repoName: string;
  tagline: string;
  ingested: IngestedRepo;
  diagram: GeneratedDiagram;
  preview: {
    actors: PreviewNodeSpec[];
    groups: PreviewGroupSpec[];
    nodes: PreviewNodeSpec[];
    edges: PreviewEdgeSpec[];
  };
}

function makeShowcaseFiles(
  entries: Array<[string, string]>
): { fileMap: Record<string, string>; packedContext: string } {
  const fileMap = Object.fromEntries(entries);
  const packedContext = entries
    .map(([path, content]) => `=== FILE: ${path} ===\n${content}`)
    .join('\n\n');
  return { fileMap, packedContext };
}

const fastapiFiles = makeShowcaseFiles([
  [
    'fastapi/applications.py',
    'class FastAPI:\n    """Main ASGI application entrypoint wiring middleware, OpenAPI schema builder, and APIRouter."""\n    def __init__(self, title: str = "FastAPI"):\n        self.router = APIRouter()\n        self.middleware_stack = None\n',
  ],
  [
    'fastapi/routing.py',
    'class APIRoute:\n    """Resolves dependencies, validates request payloads via Pydantic, and serializes responses."""\n    async def handle(self, request):\n        dependant = solve_dependencies(request)\n        return serialize_response(dependant)\n',
  ],
  [
    'fastapi/dependencies/utils.py',
    'def solve_dependencies(request, dependant):\n    """Recursively executes Depends() sub-dependencies and caches scoped callables."""\n    return {}\n',
  ],
  [
    'fastapi/security/oauth2.py',
    'class OAuth2PasswordBearer:\n    """Extracts Bearer tokens from Authorization headers for OpenAPI security schemes."""\n    async def __call__(self, request):\n        return request.headers.get("authorization")\n',
  ],
  [
    'fastapi/encoders.py',
    'def jsonable_encoder(obj):\n    """Transforms dataclasses, Pydantic models, and datetimes into JSON-safe primitives."""\n    return obj\n',
  ],
  [
    'fastapi/openapi/utils.py',
    'def get_openapi(title: str, routes: list):\n    """Synthesizes OpenAPI 3.1 JSON schema from route signatures and response models."""\n    return {"title": title, "paths": {}}\n',
  ],
]);

const reactFiles = makeShowcaseFiles([
  [
    'packages/react/src/ReactHooks.js',
    'export function useState(initialState) {\n  return resolveDispatcher().useState(initialState);\n}\nexport function useEffect(create, deps) {\n  return resolveDispatcher().useEffect(create, deps);\n}\n',
  ],
  [
    'packages/react-reconciler/src/ReactFiberWorkLoop.js',
    'export function scheduleUpdateOnFiber(root, fiber, lane) {\n  ensureRootIsScheduled(root);\n}\nexport function performConcurrentWorkOnRoot(root) {\n  renderRootConcurrent(root);\n}\n',
  ],
  [
    'packages/scheduler/src/forks/Scheduler.js',
    'export function unstable_scheduleCallback(priorityLevel, callback) {\n  // Priority-queue cooperative yielding across browser frames\n}\n',
  ],
  [
    'packages/react-dom/src/client/ReactDOMRoot.js',
    'export function createRoot(container) {\n  const root = createContainer(container);\n  return new ReactDOMRoot(root);\n}\n',
  ],
  [
    'packages/react-dom/src/client/ReactDOMComponent.js',
    'export function commitMutationEffects(root, finishedWork) {\n  // Applies minimal DOM insertions, updates, and deletions\n}\n',
  ],
]);

const vercelAiFiles = makeShowcaseFiles([
  [
    'packages/react/src/use-chat.ts',
    'export function useChat(options) {\n  // Manages optimistic message state, streaming deltas, and tool invocation callbacks\n  return { messages: [], append: async () => {}, isLoading: false };\n}\n',
  ],
  [
    'packages/ai/core/generate-text/stream-text.ts',
    'export async function streamText(params) {\n  // Orchestrates multi-step tool execution loops and normalizes provider chunk streams\n  return { textStream: new ReadableStream() };\n}\n',
  ],
  [
    'packages/ai/core/registry/provider-registry.ts',
    'export function createProviderRegistry(providers) {\n  // Maps unified model IDs ("openai:gpt-4o", "google:gemini-2.5-flash") cleanly\n  return { languageModel: (id: string) => providers[id] };\n}\n',
  ],
  [
    'packages/ai/core/tool/tool-executor.ts',
    'export async function executeToolCalls(calls, tools) {\n  // Validates Zod parameters and runs async tool handlers in parallel\n}\n',
  ],
  [
    'packages/ai/streams/data-stream-response.ts',
    'export function toDataStreamResponse(stream) {\n  // Formats SSE / text deltas for edge & Node streaming responses\n  return new Response(stream);\n}\n',
  ],
]);

export const SHOWCASE_REPOS: ShowcaseRepoItem[] = [
  {
    id: 'gitgraph',
    chipLabel: 'GitGraph',
    repoName: SAMPLE_REPO_INGESTED.repoName,
    tagline: 'Dual-mode canvas studio, Shiki drawer, Mermaid v13 & voice tours.',
    ingested: SAMPLE_REPO_INGESTED,
    diagram: SAMPLE_DIAGRAM,
    preview: {
      actors: [
        {
          id: 'User',
          title: 'Developer',
          file: 'browser / macOS',
          shape: 'circle',
          tone: 'rose',
          col: 1,
          row: 0,
        },
      ],
      groups: [
        {
          id: 'G1',
          label: 'STUDIO INTERFACE',
          tone: 'blue',
          nodeIds: ['Shell', 'Canvas', 'Drawer'],
        },
        {
          id: 'G2',
          label: 'AI & INGESTION PIPELINE',
          tone: 'mint',
          nodeIds: ['GitHubAPI', 'GenerateAPI', 'Parser', 'Cache'],
        },
      ],
      nodes: [
        {
          id: 'Shell',
          title: 'Workspace Shell',
          file: 'page.tsx',
          tone: 'blue',
          col: 0,
          row: 1,
        },
        {
          id: 'Canvas',
          title: 'Interactive Canvas',
          file: 'DiagramCanvas.tsx',
          tone: 'blue',
          col: 1,
          row: 1,
        },
        {
          id: 'Drawer',
          title: 'Shiki Code Drawer',
          file: 'CodeDrawer.tsx',
          tone: 'blue',
          col: 2,
          row: 1,
        },
        {
          id: 'GitHubAPI',
          title: 'GitHub Tree API',
          file: 'api/github/route.ts',
          tone: 'mint',
          col: 0,
          row: 2,
        },
        {
          id: 'GenerateAPI',
          title: 'AI Router',
          file: 'api/generate/route.ts',
          tone: 'cyan',
          col: 1,
          row: 2,
        },
        {
          id: 'Parser',
          title: 'Token Budgeter',
          file: 'lib/parser.ts',
          tone: 'indigo',
          col: 2,
          row: 2,
        },
        {
          id: 'Cache',
          title: 'IndexedDB Store',
          file: 'lib/cache.ts',
          tone: 'amber',
          col: 1,
          row: 3,
        },
      ],
      edges: [
        { from: 'User', to: 'Canvas', label: 'inspects graph' },
        { from: 'Shell', to: 'Canvas', label: 'renders layout' },
        { from: 'Canvas', to: 'Drawer', label: 'opens source' },
        { from: 'GitHubAPI', to: 'Parser', label: 'packs 28k chars' },
        { from: 'GenerateAPI', to: 'Canvas', label: 'maps topology' },
        { from: 'Shell', to: 'Cache', label: 'persists history' },
      ],
    },
  },
  {
    id: 'fastapi',
    chipLabel: 'FastAPI',
    repoName: 'tiangolo/fastapi',
    tagline: 'ASGI routing, Pydantic validation, OAuth2 security & OpenAPI generation.',
    ingested: {
      repoName: 'tiangolo/fastapi',
      branch: 'master',
      mode: 'repo',
      packedContext: fastapiFiles.packedContext,
      fileMap: fastapiFiles.fileMap,
      stats: { totalFiles: 64, packedFiles: 6, totalChars: 1420 },
    },
    diagram: {
      repoSummary:
        'FastAPI routes incoming ASGI requests through middleware and dependency resolution, validates payloads via Pydantic, and generates OpenAPI 3.1 schemas automatically.',
      mermaidCode: `flowchart TD
  N1["HTTP Client"]
  subgraph Core["Application Routing"]
    N2["FastAPI App"]
    N3["APIRoute Dispatch"]
  end
  subgraph Runtime["Request Processing"]
    N4["Dependency Solver"]
    N5["JSON Encoder"]
  end
  subgraph Security["Schemas & Auth"]
    N6["OAuth2 Bearer"]
    N7["OpenAPI Builder"]
  end
  N1 -->|ASGI request| N2
  N2 -->|dispatches| N3
  N3 -->|resolves| N4
  N3 -->|checks token| N6
  N3 -->|serializes| N5
  N2 -->|builds schema| N7`,
      nodes: [
        {
          id: 'N1',
          label: 'HTTP Client',
          category: 'external',
          filePath: 'fastapi/applications.py',
          summary: 'External API consumer or ASGI server dispatching HTTP requests.',
          keyFunctions: ['FastAPI'],
        },
        {
          id: 'N2',
          label: 'FastAPI App',
          category: 'backend',
          filePath: 'fastapi/applications.py',
          summary: 'Root ASGI application configuring middleware and APIRouter mounting.',
          keyFunctions: ['FastAPI'],
        },
        {
          id: 'N3',
          label: 'Route Dispatch',
          category: 'backend',
          filePath: 'fastapi/routing.py',
          summary: 'Matches request path and executes endpoint handlers with validation.',
          keyFunctions: ['APIRoute', 'handle'],
        },
        {
          id: 'N4',
          label: 'Dependency Solver',
          category: 'ai',
          filePath: 'fastapi/dependencies/utils.py',
          summary: 'Evaluates Depends() sub-trees with request-scoped caching.',
          keyFunctions: ['solve_dependencies'],
        },
        {
          id: 'N5',
          label: 'JSON Encoder',
          category: 'database',
          filePath: 'fastapi/encoders.py',
          summary: 'Converts Pydantic models and dataclasses into JSON primitives.',
          keyFunctions: ['jsonable_encoder'],
        },
        {
          id: 'N6',
          label: 'OAuth2 Security',
          category: 'config',
          filePath: 'fastapi/security/oauth2.py',
          summary: 'Extracts and validates bearer tokens from authorization headers.',
          keyFunctions: ['OAuth2PasswordBearer'],
        },
        {
          id: 'N7',
          label: 'OpenAPI Builder',
          category: 'config',
          filePath: 'fastapi/openapi/utils.py',
          summary: 'Generates OpenAPI 3.1 specifications from typed route metadata.',
          keyFunctions: ['get_openapi'],
        },
      ],
      edges: [
        { source: 'N1', target: 'N2', label: 'sends request', dataType: 'HTTP' },
        { source: 'N2', target: 'N3', label: 'delegates routes', dataType: 'Call' },
        { source: 'N3', target: 'N4', label: 'resolves inputs', dataType: 'Call' },
        { source: 'N3', target: 'N6', label: 'verifies bearer', dataType: 'Auth' },
        { source: 'N3', target: 'N5', label: 'encodes result', dataType: 'JSON' },
        { source: 'N2', target: 'N7', label: 'generates schema', dataType: 'JSON' },
      ],
      tourSteps: [
        { nodeId: 'N1', title: 'HTTP Client', narration: 'Requests enter FastAPI through an ASGI server.' },
        { nodeId: 'N2', title: 'FastAPI App', narration: 'The root application initializes middleware and route tables.' },
        { nodeId: 'N3', title: 'Route Dispatch', narration: 'APIRoute matches URLs and coordinates validation.' },
        { nodeId: 'N4', title: 'Dependency Solver', narration: 'Nested Depends() graphs are resolved per request.' },
        { nodeId: 'N5', title: 'JSON Encoder', narration: 'Validated objects serialize cleanly to JSON responses.' },
      ],
      providerUsed: 'static-analyzer',
      modelUsed: 'showcase-snapshot',
    },
    preview: {
      actors: [
        {
          id: 'Client',
          title: 'HTTP Client',
          file: 'ASGI / Uvicorn',
          shape: 'circle',
          tone: 'rose',
          col: 1,
          row: 0,
        },
      ],
      groups: [
        {
          id: 'G1',
          label: 'APPLICATION ROUTING',
          tone: 'blue',
          nodeIds: ['App', 'Router', 'OpenAPI'],
        },
        {
          id: 'G2',
          label: 'REQUEST PROCESSING',
          tone: 'amber',
          nodeIds: ['Depends', 'OAuth', 'Encoder'],
        },
      ],
      nodes: [
        {
          id: 'App',
          title: 'FastAPI App',
          file: 'applications.py',
          tone: 'blue',
          col: 0,
          row: 1,
        },
        {
          id: 'Router',
          title: 'Route Dispatch',
          file: 'routing.py',
          tone: 'blue',
          col: 1,
          row: 1,
        },
        {
          id: 'OpenAPI',
          title: 'OpenAPI Builder',
          file: 'openapi/utils.py',
          tone: 'indigo',
          col: 2,
          row: 1,
        },
        {
          id: 'Depends',
          title: 'Dependency Solver',
          file: 'dependencies/utils.py',
          tone: 'amber',
          col: 0,
          row: 2,
        },
        {
          id: 'OAuth',
          title: 'OAuth2 Bearer',
          file: 'security/oauth2.py',
          tone: 'mint',
          col: 1,
          row: 2,
        },
        {
          id: 'Encoder',
          title: 'JSON Encoder',
          file: 'encoders.py',
          tone: 'amber',
          col: 2,
          row: 2,
        },
      ],
      edges: [
        { from: 'Client', to: 'Router', label: 'ASGI call' },
        { from: 'App', to: 'Router', label: 'dispatches' },
        { from: 'App', to: 'OpenAPI', label: 'builds schema' },
        { from: 'Router', to: 'Depends', label: 'solves tree' },
        { from: 'Router', to: 'OAuth', label: 'validates JWT' },
        { from: 'Router', to: 'Encoder', label: 'encodes JSON' },
      ],
    },
  },
  {
    id: 'react',
    chipLabel: 'React',
    repoName: 'facebook/react',
    tagline: 'Concurrent Fiber reconciler, Hooks dispatcher, Lane scheduler & DOM commits.',
    ingested: {
      repoName: 'facebook/react',
      branch: 'main',
      mode: 'repo',
      packedContext: reactFiles.packedContext,
      fileMap: reactFiles.fileMap,
      stats: { totalFiles: 92, packedFiles: 5, totalChars: 1180 },
    },
    diagram: {
      repoSummary:
        'React schedules UI state updates into priority lanes via the Scheduler, builds Fiber work-in-progress trees concurrently, and commits atomic DOM mutations.',
      mermaidCode: `flowchart TD
  N1["React Hooks"] -->|schedules lane| N2["Fiber Work Loop"]
  N2 -->|yields priority| N3["Lane Scheduler"]
  N2 -->|flushes tree| N4["ReactDOM Root"]
  N4 -->|applies mutations| N5["DOM Renderer"]`,
      nodes: [
        {
          id: 'N1',
          label: 'React Hooks',
          category: 'frontend',
          filePath: 'packages/react/src/ReactHooks.js',
          summary: 'Public useState/useEffect API dispatching state updates into Fibers.',
          keyFunctions: ['useState', 'useEffect'],
        },
        {
          id: 'N2',
          label: 'Fiber Work Loop',
          category: 'ai',
          filePath: 'packages/react-reconciler/src/ReactFiberWorkLoop.js',
          summary: 'Interruptible concurrent tree reconciliation across priority lanes.',
          keyFunctions: ['scheduleUpdateOnFiber', 'performConcurrentWorkOnRoot'],
        },
        {
          id: 'N3',
          label: 'Lane Scheduler',
          category: 'config',
          filePath: 'packages/scheduler/src/forks/Scheduler.js',
          summary: 'Cooperative task queue yielding cleanly to browser input events.',
          keyFunctions: ['unstable_scheduleCallback'],
        },
        {
          id: 'N4',
          label: 'ReactDOM Root',
          category: 'frontend',
          filePath: 'packages/react-dom/src/client/ReactDOMRoot.js',
          summary: 'Concurrent root container managing hydration and render scheduling.',
          keyFunctions: ['createRoot'],
        },
        {
          id: 'N5',
          label: 'DOM Renderer',
          category: 'backend',
          filePath: 'packages/react-dom/src/client/ReactDOMComponent.js',
          summary: 'Applies batched commit-phase DOM insertions and attribute updates.',
          keyFunctions: ['commitMutationEffects'],
        },
      ],
      edges: [
        { source: 'N1', target: 'N2', label: 'schedules update', dataType: 'Events' },
        { source: 'N2', target: 'N3', label: 'coordinates lanes', dataType: 'Call' },
        { source: 'N2', target: 'N4', label: 'flushes work', dataType: 'Render' },
        { source: 'N4', target: 'N5', label: 'commits DOM', dataType: 'DOM' },
      ],
      tourSteps: [
        { nodeId: 'N1', title: 'React Hooks', narration: 'Hooks dispatch state changes to the active Fiber dispatcher.' },
        { nodeId: 'N2', title: 'Fiber Work Loop', narration: 'The reconciler builds the updated Fiber tree concurrently.' },
        { nodeId: 'N3', title: 'Lane Scheduler', narration: 'Scheduler prioritizes urgent user input over background updates.' },
        { nodeId: 'N5', title: 'DOM Renderer', narration: 'Commit phase applies final minimal mutations to the DOM.' },
      ],
      providerUsed: 'static-analyzer',
      modelUsed: 'showcase-snapshot',
    },
    preview: {
      actors: [
        {
          id: 'DOMEvent',
          title: 'Browser Input',
          file: 'DOM Event',
          shape: 'circle',
          tone: 'rose',
          col: 1,
          row: 0,
        },
      ],
      groups: [
        {
          id: 'G1',
          label: 'CONCURRENT RECONCILER',
          tone: 'cyan',
          nodeIds: ['Hooks', 'Fiber', 'Scheduler'],
        },
        {
          id: 'G2',
          label: 'DOM COMMIT PHASE',
          tone: 'mint',
          nodeIds: ['Root', 'Commit'],
        },
      ],
      nodes: [
        {
          id: 'Hooks',
          title: 'React Hooks',
          file: 'ReactHooks.js',
          tone: 'blue',
          col: 0,
          row: 1,
        },
        {
          id: 'Fiber',
          title: 'Fiber Work Loop',
          file: 'ReactFiberWorkLoop.js',
          tone: 'cyan',
          col: 1,
          row: 1,
        },
        {
          id: 'Scheduler',
          title: 'Lane Scheduler',
          file: 'Scheduler.js',
          tone: 'indigo',
          col: 2,
          row: 1,
        },
        {
          id: 'Root',
          title: 'ReactDOM Root',
          file: 'ReactDOMRoot.js',
          tone: 'blue',
          col: 0,
          row: 2,
        },
        {
          id: 'Commit',
          title: 'DOM Mutation',
          file: 'ReactDOMComponent.js',
          tone: 'mint',
          col: 2,
          row: 2,
        },
      ],
      edges: [
        { from: 'DOMEvent', to: 'Hooks', label: 'triggers state' },
        { from: 'Hooks', to: 'Fiber', label: 'schedules lane' },
        { from: 'Fiber', to: 'Scheduler', label: 'yields frame' },
        { from: 'Fiber', to: 'Root', label: 'flushes work' },
        { from: 'Root', to: 'Commit', label: 'commits DOM' },
      ],
    },
  },
  {
    id: 'vercel-ai',
    chipLabel: 'Vercel AI',
    repoName: 'vercel/ai',
    tagline: 'Unified provider registry, streaming tool execution, and React chat hooks.',
    ingested: {
      repoName: 'vercel/ai',
      branch: 'main',
      mode: 'repo',
      packedContext: vercelAiFiles.packedContext,
      fileMap: vercelAiFiles.fileMap,
      stats: { totalFiles: 48, packedFiles: 5, totalChars: 1120 },
    },
    diagram: {
      repoSummary:
        'Vercel AI SDK unifies LLM providers behind streamText(), orchestrates multi-step tool execution, and streams SSE deltas into React useChat hooks.',
      mermaidCode: `flowchart TD
  N1["useChat Hook"] -->|POST stream| N2["streamText Core"]
  N2 -->|resolves model| N3["Provider Registry"]
  N2 -->|executes tools| N4["Tool Executor"]
  N2 -->|emits SSE| N5["DataStream Response"]`,
      nodes: [
        {
          id: 'N1',
          label: 'useChat Hook',
          category: 'frontend',
          filePath: 'packages/react/src/use-chat.ts',
          summary: 'React hook streaming token deltas and managing message arrays.',
          keyFunctions: ['useChat'],
        },
        {
          id: 'N2',
          label: 'streamText Core',
          category: 'ai',
          filePath: 'packages/ai/core/generate-text/stream-text.ts',
          summary: 'Core streaming loop coordinating multi-step tool calls and backpressure.',
          keyFunctions: ['streamText'],
        },
        {
          id: 'N3',
          label: 'Provider Registry',
          category: 'config',
          filePath: 'packages/ai/core/registry/provider-registry.ts',
          summary: 'Unified adapter resolving OpenAI, Gemini, Groq, and Anthropic models.',
          keyFunctions: ['createProviderRegistry'],
        },
        {
          id: 'N4',
          label: 'Tool Executor',
          category: 'backend',
          filePath: 'packages/ai/core/tool/tool-executor.ts',
          summary: 'Validates Zod schemas and runs parallel server-side tool handlers.',
          keyFunctions: ['executeToolCalls'],
        },
        {
          id: 'N5',
          label: 'SSE Data Stream',
          category: 'database',
          filePath: 'packages/ai/streams/data-stream-response.ts',
          summary: 'Encodes text deltas and tool payloads over Web Standard Responses.',
          keyFunctions: ['toDataStreamResponse'],
        },
      ],
      edges: [
        { source: 'N1', target: 'N2', label: 'POST /api/chat', dataType: 'HTTP' },
        { source: 'N2', target: 'N3', label: 'loads provider', dataType: 'Call' },
        { source: 'N2', target: 'N4', label: 'runs tools', dataType: 'JSON' },
        { source: 'N2', target: 'N5', label: 'pipes SSE', dataType: 'Stream' },
      ],
      tourSteps: [
        { nodeId: 'N1', title: 'useChat Hook', narration: 'Client UI dispatches conversation history to the API route.' },
        { nodeId: 'N2', title: 'streamText Core', narration: 'streamText invokes the selected provider via the unified registry.' },
        { nodeId: 'N4', title: 'Tool Executor', narration: 'Model tool calls validate parameters with Zod and run handlers.' },
        { nodeId: 'N5', title: 'SSE Data Stream', narration: 'Chunks stream cleanly back to the React UI in real time.' },
      ],
      providerUsed: 'static-analyzer',
      modelUsed: 'showcase-snapshot',
    },
    preview: {
      actors: [
        {
          id: 'Browser',
          title: 'React Client',
          file: 'useChat()',
          shape: 'circle',
          tone: 'rose',
          col: 1,
          row: 0,
        },
      ],
      groups: [
        {
          id: 'G1',
          label: 'AI SDK CORE',
          tone: 'cyan',
          nodeIds: ['UseChat', 'StreamText', 'Registry'],
        },
        {
          id: 'G2',
          label: 'EXECUTION & STREAMING',
          tone: 'amber',
          nodeIds: ['Tools', 'SSE'],
        },
      ],
      nodes: [
        {
          id: 'UseChat',
          title: 'useChat Hook',
          file: 'use-chat.ts',
          tone: 'blue',
          col: 0,
          row: 1,
        },
        {
          id: 'StreamText',
          title: 'streamText Core',
          file: 'stream-text.ts',
          tone: 'cyan',
          col: 1,
          row: 1,
        },
        {
          id: 'Registry',
          title: 'Provider Registry',
          file: 'provider-registry.ts',
          tone: 'indigo',
          col: 2,
          row: 1,
        },
        {
          id: 'Tools',
          title: 'Tool Executor',
          file: 'tool-executor.ts',
          tone: 'mint',
          col: 0,
          row: 2,
        },
        {
          id: 'SSE',
          title: 'SSE Data Stream',
          file: 'data-stream-response.ts',
          tone: 'amber',
          col: 2,
          row: 2,
        },
      ],
      edges: [
        { from: 'Browser', to: 'StreamText', label: 'POST /chat' },
        { from: 'UseChat', to: 'StreamText', label: 'requests stream' },
        { from: 'StreamText', to: 'Registry', label: 'picks model' },
        { from: 'StreamText', to: 'Tools', label: 'runs handlers' },
        { from: 'StreamText', to: 'SSE', label: 'pipes chunks' },
      ],
    },
  },
];
