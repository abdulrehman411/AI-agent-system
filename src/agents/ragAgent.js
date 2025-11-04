import { getWeaviateClient, CLASS_NAME, TENANT } from '../clients/weaviate.js';
import { logger } from '../utils/logger.js';
import { cache } from '../utils/cache.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

function simpleScore(text, query) {
  const q = query.toLowerCase();
  const t = (text || '').toLowerCase();
  let score = 0;
  const terms = q.split(/\W+/).filter(Boolean);
  
  if (t.includes(q)) score += 20;
  
  for (let i = 0; i < terms.length; i++) {
    const term = terms[i];
    if (term.length < 3) continue;
    if (t.includes(term)) {
      const posWeight = 1 + (terms.length - i) * 0.1;
      const matches = (t.match(new RegExp(term, 'g')) || []).length;
      score += matches * posWeight * (term.length > 5 ? 1.5 : 1);
    }
  }
  return score;
}

async function getLLMFallback(query) {
  const apiKey = process.env.GOOGLE_API_KEY?.replace(/^["']|["']$/g, '').trim();
  if (!apiKey) return null;
  
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
    const result = await model.generateContent(`Answer this question concisely: ${query}`);
    const answer = result.response.text();
    logger.info('LLM fallback success', { answerLength: answer.length });
    return answer.trim();
  } catch (error) {
    logger.warn('LLM fallback failed', { error: error.message });
    return null;
  }
}

export async function ragAgent(query) {
  logger.info('RAGAgent invoked', { query: query.substring(0, 50) });
  
  const cacheKey = `rag:${query}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;
  
  const client = getWeaviateClient();
  const resp = await client.graphql.get()
    .withClassName(CLASS_NAME)
    .withFields('fileId question answer _additional { id }')
    .withTenant(TENANT)
    .withLimit(100)
    .do();

  const all = (resp?.data?.Get?.[CLASS_NAME] || []).map(r => ({ 
    id: r._additional?.id, 
    fileId: r.fileId, 
    question: r.question, 
    answer: r.answer 
  }));

  const ranked = all
    .map(o => ({ ...o, score: simpleScore(`${o.question} ${o.answer}`, query) }))
    .filter(o => o.score >= 5.0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  let answer, fileIds = [], references = [];
  
  if (ranked.length > 0) {
    answer = ranked[0].answer;
    fileIds = ranked.map(r => r.fileId);
    references = ranked.map(r => ({ 
      id: r.id, 
      fileId: r.fileId, 
      question: r.question,
      relevanceScore: r.score 
    }));
  } else {
    logger.info('No relevant documents, trying LLM fallback');
    answer = await getLLMFallback(query) || 'No relevant information found in the knowledge base.';
  }

  const result = { answer, fileIds, references };
  cache.set(cacheKey, result);
  logger.info('RAGAgent completed', { resultsCount: ranked.length });
  return result;
}
