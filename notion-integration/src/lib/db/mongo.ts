/**
 * Cached MongoClient. In development we stash the connection promise on the
 * global object so Next.js HMR reloads reuse a single client instead of leaking
 * a new connection on every edit.
 */
import { MongoClient, type Db } from 'mongodb';

import { env } from '@/lib/env';

declare global {
  // eslint-disable-next-line no-var
  var __mongoClientPromise: Promise<MongoClient> | undefined;
}

let clientPromise: Promise<MongoClient> | undefined;

function connect(): Promise<MongoClient> {
  return new MongoClient(env.mongoUri()).connect();
}

function getClientPromise(): Promise<MongoClient> {
  if (process.env.NODE_ENV === 'production') {
    if (!clientPromise) {
      clientPromise = connect();
    }
    return clientPromise;
  }

  if (!global.__mongoClientPromise) {
    global.__mongoClientPromise = connect();
  }
  return global.__mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  return client.db(env.mongoDb());
}
