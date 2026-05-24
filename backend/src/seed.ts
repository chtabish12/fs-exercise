import fs from 'fs';
import { SeedAsset, SeedData, SeedUser } from './types';

let seed: SeedData | null = null;
const tokenIndex = new Map<string, SeedUser>();
const userIndex = new Map<string, SeedUser>();
const assetIndex = new Map<string, SeedAsset>();

export const loadSeed = (seedPath: string): SeedData => {
  const raw = fs.readFileSync(seedPath, 'utf-8');
  const parsed = JSON.parse(raw) as SeedData;
  if (!Array.isArray(parsed.users) || !Array.isArray(parsed.assets)) {
    throw new Error(`Invalid seed file at ${seedPath}: missing users or assets`);
  }
  seed = parsed;
  tokenIndex.clear();
  userIndex.clear();
  assetIndex.clear();
  for (const u of seed.users) {
    tokenIndex.set(u.token, u);
    userIndex.set(u.user_id, u);
  }
  for (const a of seed.assets) {
    assetIndex.set(a.asset_id, a);
  }
  return seed;
};

export const getUserByToken = (token: string): SeedUser | undefined => tokenIndex.get(token);
export const getUserById = (id: string): SeedUser | undefined => userIndex.get(id);
export const isValidAsset = (assetId: string): boolean => assetIndex.has(assetId);
