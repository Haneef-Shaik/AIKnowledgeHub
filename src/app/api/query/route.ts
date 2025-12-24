import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { createEmbedding, generateResponse } from '@/lib/openai';
import { queryVectors } from '@/lib/pinecone';
import { z } from 'zod';

export const runtime = 'nodejs';

const QuerySchema = z.object({
  query: z.string().min(1).max(1000),
  topK: z.number().min(1).max(20).optional().default(5),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = QuerySchema.safeParse(body);
    
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { query, topK } = parsed.data;
    const userId = (session.user as any).id;

    // Create embedding for the query
    const queryEmbedding = await createEmbedding(query);

    // Search for similar vectors in Pinecone
    const searchResults = await queryVectors(
      queryEmbedding,
      topK,
      { userId } // Filter by user
    );

    if (searchResults.length === 0) {
      return NextResponse.json({
        answer: "I couldn't find any relevant information in your uploaded documents to answer this question.",
        sources: [],
        query,
      }, { status: 200 });
    }

    // Prepare context from search results with proper type checking
    const context = searchResults
      .map(result => {
        const content = result.metadata?.content;
        // Ensure content is a string before using
        return typeof content === 'string' ? content : '';
      })
      .filter((content: string) => content.length > 0)
      .join('

');

    // Generate AI response
    const aiResponse = await generateResponse(query, context);

    // Prepare sources with proper type checking
    const sources = searchResults.map(result => {
      const content = result.metadata?.content;
      const filename = result.metadata?.filename;
      const chunkIndex = result.metadata?.chunkIndex;
      
      return {
        id: result.id,
        content: typeof content === 'string' ? content : '',
        score: result.score || 0,
        documentName: typeof filename === 'string' ? filename : 'Unknown',
        chunkIndex: typeof chunkIndex === 'number' ? chunkIndex : 0,
      };
    });

    return NextResponse.json({
      answer: aiResponse,
      sources,
      query,
    }, { status: 200 });

  } catch (error) {
    console.error('Query error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Query failed' },
      { status: 500 }
    );
  }
}