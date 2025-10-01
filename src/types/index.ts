export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface Document {
  _id: string;
  userId: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
  processed: boolean;
  chunkCount: number;
  content?: string;
}

export interface DocumentChunk {
  _id: string;
  documentId: string;
  userId: string;
  content: string;
  chunkIndex: number;
  tokens: number;
  vectorId: string;
}

export interface QueryResult {
  id: string;
  content: string;
  score: number;
  documentName: string;
  chunkIndex: number;
}

export interface UploadProgress {
  filename: string;
  progress: number;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  error?: string;
}