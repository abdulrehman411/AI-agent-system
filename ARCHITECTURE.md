# Architecture Overview

## System Design

This project implements a hierarchical agent system using **LangGraph** for orchestration and **Weaviate** as a multi-tenant vector database.

```
┌─────────────────────────────────────────────────────────────┐
│                        User Query                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              LangGraph State Machine                        │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  START → DECIDE → [CHART | RAG | BOTH] → MERGE → END│   │
│  └─────────────────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────────────────┘
                       │
         ┌─────────────┼─────────────┐
         │             │             │
         ▼             ▼             ▼
    ┌────────┐   ┌─────────┐   ┌────────┐
    │ Chart  │   │   RAG   │   │ Direct │
    │  Tool  │   │  Agent  │   │Response│
    └────────┘   └────┬────┘   └────────┘
                      │
                      ▼
            ┌──────────────────┐
            │    Weaviate      │
            │  Multi-Tenant DB │
            │   (Docker)       │
            └──────────────────┘
```

## Components

### 1. **Graph Orchestrator** (`src/agents/graphOrchestrator.js`)
- **State Machine**: Implements LangGraph with nodes for decision, chart generation, RAG, and merging
- **Decision Logic**: 
  - Heuristic-based keyword matching
  - Optional LLM-enhanced decision making (Google Gemini)
  - Smart routing to appropriate tools
- **Parallel Execution**: Can invoke Chart and RAG tools simultaneously
- **Error Handling**: Graceful degradation with fallbacks

### 2. **RAG Agent** (`src/agents/ragAgent.js`)
- **Retrieval**: GraphQL GET API to fetch from Weaviate
- **Ranking**: Custom TF-based scoring with position weighting
- **Caching**: In-memory cache to avoid redundant queries
- **Multi-Tenancy**: Queries specific tenant data

### 3. **Chart Tool** (`src/agents/chartTool.js`)
- **Mock Generator**: Returns Chart.js configuration objects
- **Validation**: Input sanitization for security
- **Customization**: Accepts title, labels, and data arrays

### 4. **Weaviate Database**
- **Multi-Tenancy**: Enabled at class level
- **Schema**: 
  - `fileId` (string, not indexed)
  - `question` (text, indexed)
  - `answer` (text, indexed)
- **Vectorizer**: None (uses text matching for demo)

### 5. **Utilities**
- **Logger** (`src/utils/logger.js`): Structured logging with levels
- **Cache** (`src/utils/cache.js`): TTL-based in-memory cache
- **Validator** (`src/utils/validator.js`): Input sanitization

## Data Flow

### Single Tool Request (e.g., RAG only)
```
Query → Decide Node → RAG Node → Merge Node → Response
```

### Parallel Tool Request (Chart + RAG)
```
                    ┌→ Chart Node ┐
Query → Decide Node ─┤             ├→ Merge Node → Response
                    └→ RAG Node   ┘
```

## Decision Logic

The orchestrator uses a two-tier decision system:

1. **Heuristic Matching** (always active):
   - Chart keywords: chart, plot, graph, visualize, bar, line, etc.
   - RAG keywords: docs, file, question, warranty, how to, etc.

2. **LLM Enhancement** (optional, if `GOOGLE_API_KEY` set):
   - Handles ambiguous queries
   - Better intent classification
   - Uses Google Gemini Flash (fast, free tier)

## State Management

LangGraph state object:
```javascript
{
  query: string,          // User input
  chartInput: object,     // Chart configuration
  decision: {             // Routing decision
    wantsChart: boolean,
    wantsRag: boolean
  },
  chart: object,          // Chart.js config
  rag: {                  // RAG results
    answer: string,
    fileIds: string[],
    references: object[]
  },
  result: object,         // Final merged response
  error: string           // Error if any
}
```

## Performance Optimizations

1. **Caching**: RAG results cached for 5 minutes (configurable)
2. **Parallel Execution**: Chart and RAG run simultaneously when both needed
3. **Lazy LLM**: Heuristics tried first, LLM only for ambiguous cases
4. **Connection Pooling**: Reuses Weaviate client instance

## Error Handling

- **Validation**: Input validation at entry point
- **Graceful Degradation**: Tools fail independently
- **Logging**: All errors logged with context
- **User-Friendly**: Error messages in response object

## Extensibility

### Adding New Tools
1. Create tool function in `src/agents/`
2. Add node in `graphOrchestrator.js`
3. Update decision logic
4. Add routing in conditional edges

### Adding New Data Sources
1. Create client in `src/clients/`
2. Implement agent in `src/agents/`
3. Wire into orchestrator

### Customizing Decision Logic
1. Extend keywords in `makeDecision()`
2. Adjust LLM prompt for better classification
3. Add custom rules in decision node

## Security Considerations

1. **Input Validation**: All user inputs sanitized
2. **Query Limits**: Maximum query length enforced
3. **Rate Limiting**: Can add via cache utility
4. **API Key Management**: Environment variables only
5. **Error Messages**: No sensitive data leaked

## Deployment

- **Docker**: Weaviate runs in container
- **Environment**: Configuration via `.env`
- **Scaling**: Stateless design allows horizontal scaling
- **Monitoring**: Structured logs for observability

## Future Enhancements

1. **Vector Embeddings**: Add text-embedding-ada or similar
2. **Streaming**: Support streaming responses for LLM
3. **Authentication**: Add API authentication layer
4. **Rate Limiting**: Redis-based rate limiter
5. **Metrics**: Prometheus/Grafana integration
6. **Testing**: Unit and integration test suite
7. **Web UI**: React frontend for demos
