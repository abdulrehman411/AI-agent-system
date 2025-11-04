import { logger } from '../utils/logger.js';
import { sanitizeChartInput } from '../utils/validator.js';

export async function chartTool(input) {
  logger.info('ChartTool invoked');
  
  const { labels = ['Red', 'Blue', 'Yellow', 'Green', 'Purple', 'Orange'], 
          data = [12, 19, 3, 5, 2, 3], 
          title = 'Sample Dataset' } = sanitizeChartInput(input);
  
  await new Promise(resolve => setTimeout(resolve, 50));
  
  return {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: title,
        data,
        backgroundColor: 'rgba(54, 162, 235, 0.5)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: 'top' },
        title: { display: true, text: title }
      }
    }
  };
}
