import { getWeaviateClient, CLASS_NAME, TENANT } from '../clients/weaviate.js';

async function ensureTenant(client, tenant) {
  const host = process.env.WEAVIATE_HOST || 'localhost';
  const port = process.env.WEAVIATE_PORT || '8080';
  const scheme = process.env.WEAVIATE_SCHEME || 'http';
  const res = await fetch(`${scheme}://${host}:${port}/v1/schema/${CLASS_NAME}/tenants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{ name: tenant }])
  });
  if (res.status === 422 || res.status === 409) return console.log(`Tenant ${tenant} exists`);
  if (!res.ok) throw new Error(`Tenant creation failed: ${res.status}`);
  console.log(`Tenant ${tenant} created`);
}

async function seed() {
  const client = getWeaviateClient();
  await ensureTenant(client, TENANT);

  const data = [
    { fileId: 'file-101', question: 'What is the warranty period for Model X?', answer: 'Model X includes a standard 2-year limited warranty covering manufacturer defects.' },
    { fileId: 'file-202', question: 'How to reset the device to factory settings?', answer: 'Hold the reset button for 10 seconds until the LED flashes three times, then release.' },
    { fileId: 'file-303', question: 'Does the app support offline mode?', answer: 'Yes, the app caches the last synced data and supports offline read operations.' }
  ];

  for (const props of data) {
    await client.data.creator().withClassName(CLASS_NAME).withProperties(props).withTenant(TENANT).do();
  }
  console.log(`Seeded ${data.length} items`);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
