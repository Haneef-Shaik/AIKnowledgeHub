import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { processDocument, chunkText } from '@/lib/document-processor';
import { createEmbedding } from '@/lib/openai';
import { upsertVectors } from '@/lib/pinecone';
import { ObjectId } from 'mongodb';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'text/plain', 'text/markdown'];
    const allowedExtensions = ['.pdf', '.txt', '.md'];
    const hasValidType = allowedTypes.includes(file.type);
    const hasValidExtension = allowedExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    
    if (!hasValidType && !hasValidExtension) {
      return NextResponse.json(
        { error: 'Only PDF, TXT, and MD files are supported' },
        { status: 400 }
      );
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size must be less than 10MB' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const userId = (session.user as any).id;

    // Create document record
    const documentId = new ObjectId();
    const document = {
      _id: documentId,
      userId,
      filename: `${documentId.toString()}-${file.name}`,
      originalName: file.name,
      mimeType: file.type || 'text/plain',
      size: file.size,
      uploadedAt: new Date(),
      processed: false,
      chunkCount: 0,
    };

    await db.collection('documents').insertOne(document);

    // Process document
    const buffer = Buffer.from(await file.arrayBuffer());
    const content = await processDocument(buffer, file.name, file.type);
    
    // Chunk the content
    const chunks = chunkText(content);
    
    // Create embeddings and store in Pinecone
    const vectors = [];
    const chunkDocuments = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = await createEmbedding(chunk);
      const vectorId = `${documentId.toString()}-${i}`;
      
      vectors.push({
        id: vectorId,
        values: embedding,
        metadata: {
          documentId: documentId.toString(),
          userId,
          content: chunk,
          chunkIndex: i,
          filename: file.name,
        },
      });

      chunkDocuments.push({
        _id: new ObjectId(),
        documentId: documentId.toString(),
        userId,
        content: chunk,
        chunkIndex: i,
        tokens: chunk.split(' ').length,
        vectorId,
      });
    }

    // Store in Pinecone
    if (vectors.length > 0) {
      await upsertVectors(vectors);
    }

    // Store chunks in MongoDB
    if (chunkDocuments.length > 0) {
      await db.collection('chunks').insertMany(chunkDocuments);
    }

    // Update document as processed
    await db.collection('documents').updateOne(
      { _id: documentId },
      { 
        $set: { 
          processed: true, 
          chunkCount: chunks.length,
          content: content.substring(0, 1000) // Store first 1000 chars for preview
        } 
      }
    );

    return NextResponse.json({
      success: true,
      documentId: documentId.toString(),
      filename: file.name,
      chunkCount: chunks.length,
    }, { status: 201 });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}