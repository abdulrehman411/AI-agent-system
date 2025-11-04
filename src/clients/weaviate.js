import weaviate from 'weaviate-ts-client';
import dotenv from 'dotenv';
dotenv.config();

const HOST = process.env.WEAVIATE_HOST || 'localhost';
const PORT = process.env.WEAVIATE_PORT || '8080';
const SCHEME = process.env.WEAVIATE_SCHEME || 'http';

export const getWeaviateClient = () => weaviate.client({ scheme: SCHEME, host: `${HOST}:${PORT}` });
export const CLASS_NAME = 'QAItem';
export const TENANT = process.env.WEAVIATE_TENANT || 'tenant-a';
