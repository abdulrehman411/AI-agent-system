import dotenv from 'dotenv';
dotenv.config();
import { runGraphOrchestrator } from './agents/graphOrchestrator.js';
import { logger } from './utils/logger.js';
import { cache } from './utils/cache.js';

/**
 * Comprehensive demo showcasing all agent capabilities
 */
async function runAdvancedDemo() {
  console.log('\n' + '='.repeat(80));
  console.log('🚀 WEAVIATE + LANGGRAPH AGENT DEMONSTRATION');
  console.log('='.repeat(80) + '\n');

  const testCases = [
    {
      name: '1️⃣  DIRECT RESPONSE',
      description: 'Simple query with no charting or RAG needed',
      query: 'Say hello world directly.',
      chartInput: null
    },
    {
      name: '2️⃣  CHART ONLY',
      description: 'Generate chart visualization',
      query: 'Create a bar chart showing monthly sales data',
      chartInput: { 
        title: 'Monthly Sales 2024', 
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        data: [45, 52, 48, 65, 70, 80]
      }
    },
    {
      name: '3️⃣  RAG ONLY',
      description: 'Knowledge base retrieval from Weaviate',
      query: 'What is the warranty period for Model X?',
      chartInput: null
    },
    {
      name: '4️⃣  PARALLEL EXECUTION (Chart + RAG)',
      description: 'Both tools called simultaneously',
      query: 'Show me a chart of sales data AND tell me how to reset the device to factory settings',
      chartInput: { 
        title: 'Sales Performance',
        labels: ['Q1', 'Q2', 'Q3', 'Q4'],
        data: [120, 150, 180, 200]
      }
    },
    {
      name: '5️⃣  CACHE TEST',
      description: 'Repeated query to test caching',
      query: 'What is the warranty period for Model X?',
      chartInput: null
    },
    {
      name: '6️⃣  COMPLEX QUERY',
      description: 'Multi-intent query with both visualization and knowledge retrieval',
      query: 'Plot quarterly revenue and does the app support offline mode?',
      chartInput: {
        title: 'Quarterly Revenue',
        labels: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
        data: [250, 280, 320, 350]
      }
    }
  ];

  const results = [];

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    
    console.log(`\n${'─'.repeat(80)}`);
    console.log(`${testCase.name}: ${testCase.description}`);
    console.log(`${'─'.repeat(80)}`);
    console.log(`📝 Query: "${testCase.query}"\n`);

    const startTime = Date.now();
    
    try {
      const result = await runGraphOrchestrator({
        query: testCase.query,
        chartInput: testCase.chartInput
      });
      
      const duration = Date.now() - startTime;
      
      // Display results
      console.log(`✅ Success (${duration}ms)\n`);
      console.log(`📊 Answer: ${result.answer}\n`);
      
      if (result.chart) {
        console.log(`📈 Chart Generated: ${result.chart.type} chart with ${result.chart.data.labels.length} data points`);
        console.log(`   Title: ${result.chart.data.datasets[0].label}\n`);
      }
      
      if (result.fileIds.length > 0) {
        console.log(`📚 RAG Sources: ${result.fileIds.length} file(s) - [${result.fileIds.join(', ')}]`);
        console.log(`   References: ${result.references.items.length} items`);
        result.references.items.forEach((ref, idx) => {
          console.log(`   ${idx + 1}. ${ref.question} (score: ${ref.relevanceScore?.toFixed(2) || 'N/A'})`);
        });
        console.log('');
      }
      
      if (result.meta?.cached) {
        console.log(`⚡ Cache Hit: Result served from cache\n`);
      }
      
      if (result.meta?.error) {
        console.log(`⚠️  Warning: ${result.meta.error}\n`);
      }
      
      // Store for summary
      results.push({
        case: testCase.name,
        success: true,
        duration,
        hasChart: !!result.chart,
        hasRAG: result.fileIds.length > 0,
        cached: result.meta?.cached || false
      });
      
    } catch (error) {
      console.log(`❌ Failed: ${error.message}\n`);
      logger.error(`Test case ${testCase.name} failed`, { error: error.message });
      results.push({
        case: testCase.name,
        success: false,
        error: error.message
      });
    }
  }

  // Summary
  console.log('\n' + '='.repeat(80));
  console.log('📊 EXECUTION SUMMARY');
  console.log('='.repeat(80) + '\n');
  
  const successful = results.filter(r => r.success).length;
  const totalDuration = results.reduce((sum, r) => sum + (r.duration || 0), 0);
  const avgDuration = totalDuration / successful;
  
  console.log(`✅ Successful: ${successful}/${results.length}`);
  console.log(`⏱️  Total Time: ${totalDuration}ms`);
  console.log(`⚡ Average Time: ${avgDuration.toFixed(0)}ms per query`);
  console.log(`📈 Charts Generated: ${results.filter(r => r.hasChart).length}`);
  console.log(`📚 RAG Queries: ${results.filter(r => r.hasRAG).length}`);
  console.log(`💾 Cache Hits: ${results.filter(r => r.cached).length}`);
  
  console.log('\n' + '='.repeat(80));
  console.log('🎯 KEY FEATURES DEMONSTRATED');
  console.log('='.repeat(80));
  console.log('✓ LangGraph state machine orchestration');
  console.log('✓ Parallel tool execution (Chart + RAG simultaneously)');
  console.log('✓ Weaviate multi-tenant vector database');
  console.log('✓ Smart decision routing (heuristic + optional LLM)');
  console.log('✓ Response caching for performance');
  console.log('✓ Structured logging and observability');
  console.log('✓ Input validation and error handling');
  console.log('✓ Relevance scoring for RAG results');
  console.log('='.repeat(80) + '\n');
}

// Run demo
runAdvancedDemo().catch(err => {
  logger.error('Demo failed', { error: err.message, stack: err.stack });
  console.error('\n❌ Demo failed:', err.message);
  process.exit(1);
});
