'use client';

import { useState } from 'react';
import { FileText, Trash2, Calendar, HardDrive, CheckCircle, AlertCircle, MoreVertical } from 'lucide-react';
import type { Document } from '@/types';

interface DocumentListProps {
  documents: Document[];
  onDelete: (documentId: string) => void;
  onRefresh: () => void;
}

export function DocumentList({ documents, onDelete, onRefresh }: DocumentListProps) {
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [loadingDelete, setLoadingDelete] = useState<string | null>(null);

  const handleDelete = async (documentId: string) => {
    setLoadingDelete(documentId);
    try {
      await onDelete(documentId);
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Delete failed:', error);
    } finally {
      setLoadingDelete(null);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getFileTypeColor = (mimeType: string) => {
    if (mimeType.includes('pdf')) return 'bg-red-100 text-red-700';
    if (mimeType.includes('text')) return 'bg-blue-100 text-blue-700';
    if (mimeType.includes('markdown')) return 'bg-green-100 text-green-700';
    return 'bg-gray-100 text-gray-700';
  };

  const getFileTypeLabel = (mimeType: string, filename: string) => {
    if (mimeType.includes('pdf') || filename.endsWith('.pdf')) return 'PDF';
    if (filename.endsWith('.md')) return 'MD';
    return 'TXT';
  };

  if (documents.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Documents Yet</h3>
        <p className="text-gray-600 mb-6">
          Upload your first document to get started with AI-powered queries
        </p>
        <button
          onClick={onRefresh}
          className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          Refresh
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          {documents.length} Document{documents.length !== 1 ? 's' : ''}
        </h3>
        <button
          onClick={onRefresh}
          className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        >
          Refresh
        </button>
      </div>

      {/* Document Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {documents.map((doc) => (
          <div
            key={doc._id}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <FileText className="w-8 h-8 text-gray-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-medium text-gray-900 truncate">
                    {doc.originalName}
                  </h4>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${getFileTypeColor(doc.mimeType)}`}>
                      {getFileTypeLabel(doc.mimeType, doc.originalName)}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="relative">
                <button
                  onClick={() => setDeleteConfirm(deleteConfirm === doc._id ? null : doc._id)}
                  className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <MoreVertical className="w-4 h-4 text-gray-400" />
                </button>
                
                {deleteConfirm === doc._id && (
                  <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-10 w-48">
                    <div className="p-3">
                      <p className="text-sm text-gray-700 mb-3">
                        Delete this document? This action cannot be undone.
                      </p>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleDelete(doc._id)}
                          disabled={loadingDelete === doc._id}
                          className="flex-1 px-3 py-1.5 bg-red-500 text-white text-xs rounded hover:bg-red-600 disabled:opacity-50 transition-colors"
                        >
                          {loadingDelete === doc._id ? 'Deleting...' : 'Delete'}
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="flex-1 px-3 py-1.5 bg-gray-100 text-gray-700 text-xs rounded hover:bg-gray-200 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Status */}
            <div className="mb-4">
              <div className="flex items-center space-x-2">
                {doc.processed ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-green-600 font-medium">Processed</span>
                    <span className="text-xs text-gray-500">• {doc.chunkCount} chunks</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-yellow-500" />
                    <span className="text-sm text-yellow-600 font-medium">Processing...</span>
                  </>
                )}
              </div>
            </div>

            {/* Metadata */}
            <div className="space-y-2 text-xs text-gray-500">
              <div className="flex items-center space-x-2">
                <HardDrive className="w-3 h-3" />
                <span>{formatFileSize(doc.size)}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="w-3 h-3" />
                <span>{formatDate(doc.uploadedAt)}</span>
              </div>
            </div>

            {/* Preview */}
            {doc.content && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-600 leading-relaxed">
                  {doc.content.length > 100 
                    ? `${doc.content.substring(0, 100)}...`
                    : doc.content
                  }
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}