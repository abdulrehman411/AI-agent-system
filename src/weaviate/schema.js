import { getWeaviateClient, CLASS_NAME } from '../clients/weaviate.js';

async function ensureSchema() {
  const client = getWeaviateClient();
  const existing = await client.schema.getter().do();
  
  if (existing.classes?.some(c => c.class === CLASS_NAME)) {
    console.log(`${CLASS_NAME} exists`);
    return;
  }
  
  await client.schema.classCreator().withClass({
    class: CLASS_NAME,
    vectorizer: 'none',
    multiTenancyConfig: { enabled: true },
    properties: [
      { name: 'fileId', dataType: ['string'], indexInverted: false, tokenization: 'field' },
      { name: 'question', dataType: ['text'] },
      { name: 'answer', dataType: ['text'] }
    ]
  }).do();
  
  console.log(`Created ${CLASS_NAME}`);
}

ensureSchema().catch(err => {
  console.error('Schema failed:', err);
  process.exit(1);
});
