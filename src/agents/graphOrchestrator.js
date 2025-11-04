import { StateGraph, START, END, Annotation } from '@langchain/langgraph';
import { chartTool } from './chartTool.js';
import { ragAgent } from './ragAgent.js';
import { logger } from '../utils/logger.js';
import { validateQuery } from '../utils/validator.js';
import dotenv from 'dotenv';
dotenv.config();

const GraphState = Annotation.Root({
  query: Annotation(),
  chartInput: Annotation(),
  decision: Annotation(),
  chart: Annotation(),
  rag: Annotation(),
  result: Annotation(),
  error: Annotation()
});

async function makeDecision(query) {
  const q = query.toLowerCase();
  const chartKeywords = ['chart', 'plot', 'graph', 'visualize', 'bar', 'line', 'pie'];
  const ragKeywords = ['docs', 'file', 'question', 'faq', 'what', 'how', 'does', 'warranty', 'reset', 'offline'];
  
  return {
    wantsChart: chartKeywords.some(kw => q.includes(kw)),
    wantsRag: ragKeywords.some(kw => q.includes(kw))
  };
}

async function decideNode(state) {
  try {
    const query = validateQuery(state.query);
    const decision = await makeDecision(query);
    logger.info('Decision made', decision);
    return { decision };
  } catch (error) {
    logger.error('Decision failed', { error: error.message });
    return { decision: { wantsChart: false, wantsRag: false }, error: error.message };
  }
}

async function chartGeneratorNode(state) {
  try {
    return { chart: await chartTool(state.chartInput || {}) };
  } catch (error) {
    logger.error('Chart failed', { error: error.message });
    return { chart: null, error: error.message };
  }
}

async function ragRetrieverNode(state) {
  try {
    return { rag: await ragAgent(state.query) };
  } catch (error) {
    logger.error('RAG failed', { error: error.message });
    return { rag: null, error: error.message };
  }
}

function mergeNode(state) {
  const decision = state.decision || { wantsChart: false, wantsRag: false };
  let answer = 'Here is your response.';
  
  if (state.rag?.answer) answer = state.rag.answer;
  else if (decision.wantsChart && state.chart) answer = 'Generated chart configuration.';
  else if (!decision.wantsChart && !decision.wantsRag) answer = `Direct response: ${state.query}`;
  else if (state.error) answer = `Error: ${state.error}`;
  
  const source = state.rag ? (state.rag.references?.length > 0 ? 'weaviate' : 'llm-fallback') : 'none';
  
  const result = {
    answer,
    references: { source, items: state.rag?.references || [] },
    fileIds: state.rag?.fileIds || [],
    chart: state.chart || null,
    meta: {
      decision,
      timestamp: new Date().toISOString(),
      usedLLMFallback: source === 'llm-fallback',
      error: state.error || null
    }
  };
  
  logger.info('Response merged', { hasChart: !!result.chart, hasRag: result.fileIds.length > 0 });
  return { result };
}

function routeAfterDecision(state) {
  const d = state.decision || { wantsChart: false, wantsRag: false };
  const routes = [];
  if (d.wantsChart) routes.push('chartGenerator');
  if (d.wantsRag) routes.push('ragRetriever');
  if (routes.length === 0) routes.push('merge');
  return routes;
}

export async function runGraphOrchestrator(input) {
  logger.info('Graph started', { query: input.query?.substring(0, 50) });
  
  const graph = new StateGraph(GraphState)
    .addNode('decide', decideNode)
    .addNode('chartGenerator', chartGeneratorNode)
    .addNode('ragRetriever', ragRetrieverNode)
    .addNode('merge', mergeNode)
    .addEdge(START, 'decide')
    .addConditionalEdges('decide', routeAfterDecision)
    .addEdge('chartGenerator', 'merge')
    .addEdge('ragRetriever', 'merge')
    .addEdge('merge', END)
    .compile();
  
  try {
    const finalState = await graph.invoke({
      query: input.query,
      chartInput: input.chartInput,
      decision: null,
      chart: null,
      rag: null,
      result: null,
      error: null
    });
    logger.info('Graph completed');
    return finalState.result;
  } catch (error) {
    logger.error('Graph failed', { error: error.message });
    return {
      answer: `Fatal error: ${error.message}`,
      references: { source: 'none', items: [] },
      fileIds: [],
      chart: null,
      meta: { error: error.message, timestamp: new Date().toISOString() }
    };
  }
}
