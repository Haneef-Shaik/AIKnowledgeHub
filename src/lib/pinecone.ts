import { Pinecone } from '@pinecone-database/pinecone';

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

const indexName = process.env.PINECONE_INDEX_NAME!;

export async function upsertVectors(vectors: Array<{
  id: string;
  values: number[];
  metadata: any;
}>) {
  const index = pinecone.index(indexName);
  await index.upsert(vectors);
}

export async function queryVectors(
  vector: number[],
  topK: number = 5,
  filter?: any
) {
  const index = pinecone.index(indexName);
  const queryResponse = await index.query({
    vector,
    topK,
    includeMetadata: true,
    filter,
  });
  
  return queryResponse.matches || [];
}

export async function deleteVectors(ids: string[]) {
  const index = pinecone.index(indexName);
  await index.deleteMany(ids);
}