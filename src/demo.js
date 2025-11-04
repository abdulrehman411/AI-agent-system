import dotenv from 'dotenv';
dotenv.config();
import { runGraphOrchestrator } from './agents/graphOrchestrator.js';
import { logger } from './utils/logger.js';

const cases = [
  { name: 'direct', query: 'Say hello world directly.' },
  { name: 'chart', query: 'Create a chart of monthly sales', chartInput: { title: 'Monthly Sales', labels: ['Jan', 'Feb', 'Mar', 'Apr'], data: [30, 45, 35, 50] } },
  { name: 'rag', query: 'What is the warranty period for Model X?' },
  { name: 'both', query: 'Plot a bar chart and tell me how to reset the device', chartInput: { title: 'Sample', labels: ['A', 'B', 'C'], data: [10, 20, 15] } }
];

async function run() {
  console.log('\n🚀 Running Demo\n');
  for (const c of cases) {
    console.log(`\n${'='.repeat(60)}\nCase: ${c.name}\n${'='.repeat(60)}`);
    try {
      console.log(JSON.stringify(await runGraphOrchestrator({ query: c.query, chartInput: c.chartInput }), null, 2));
    } catch (error) {
      logger.error(`${c.name} failed`, { error: error.message });
      console.error(`❌ ${error.message}`);
    }
  }
  console.log('\n✅ Demo completed\n');
}

run().catch(err => {
  logger.error('Demo failed', { error: err.message });
  process.exit(1);
});
