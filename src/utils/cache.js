import dotenv from 'dotenv';
dotenv.config();

const ENABLED = process.env.ENABLE_CACHE === 'true';
const TTL = parseInt(process.env.CACHE_TTL_SECONDS || '300', 10);

class Cache {
  constructor() { this.store = new Map(); }
  
  set(key, value, ttl = TTL) {
    if (!ENABLED) return;
    this.store.set(key, { value, expiry: Date.now() + ttl * 1000 });
  }
  
  get(key) {
    if (!ENABLED) return null;
    const entry = this.store.get(key);
    if (!entry || Date.now() > entry.expiry) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }
  
  clear() { this.store.clear(); }
}

export const cache = new Cache();
