import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { deleteVectors } from '@/lib/pinecone';
import { ObjectId } from 'mongodb';

export const runtime = 'nodejs';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const userId = (session.user as any).id;

    // Find document and verify ownership
    const document = await db.collection('documents').findOne({
      _id: new ObjectId(id),
      userId,
    });

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Get all chunks for this document
    const chunks = await db.collection('chunks').find({ documentId: id }).toArray();
    const vectorIds = chunks.map(chunk => chunk.vectorId);

    // Delete from Pinecone
    if (vectorIds.length > 0) {
      await deleteVectors(vectorIds);
    }

    // Delete chunks from MongoDB
    await db.collection('chunks').deleteMany({ documentId: id });

    // Delete document from MongoDB
    await db.collection('documents').deleteOne({ _id: new ObjectId(id) });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Delete document error:', error);
    return NextResponse.json(
      { error: 'Failed to delete document' },
      { status: 500 }
    );
  }
}