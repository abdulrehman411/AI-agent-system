import dotenv from 'dotenv';
dotenv.config();
import { runGraphOrchestrator } from './agents/graphOrchestrator.js';
import { logger } from './utils/logger.js';

async function main() {
  const query = process.argv.slice(2).join(' ') || 'Show a bar chart and tell me about the warranty';
  logger.info('Starting application', { query });
  
  const result = await runGraphOrchestrator({ 
    query, 
    chartInput: { title: 'Quarterly Sales', labels: ['Q1','Q2','Q3','Q4'], data: [10, 20, 15, 30] } 
  });
  
  console.log('\n' + '='.repeat(60));
  console.log('RESULT:');
  console.log('='.repeat(60));
  console.log(JSON.stringify(result, null, 2));
  console.log('='.repeat(60) + '\n');
}

main().catch(err => {
  logger.error('Application failed', { error: err.message });
  console.error('Fatal error:', err.message);
  process.exit(1);
});
