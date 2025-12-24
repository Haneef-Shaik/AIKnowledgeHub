import pdf from 'pdf-parse';
import { marked } from 'marked';
import { Tiktoken } from 'js-tiktoken';

const tiktoken = new Tiktoken();

export async function processDocument(file: Buffer, filename: string, mimeType: string) {
  let content = '';
  
  try {
    if (mimeType === 'application/pdf') {
      const pdfData = await pdf(file);
      content = pdfData.text;
    } else if (mimeType === 'text/plain' || filename.endsWith('.txt')) {
      content = file.toString('utf-8');
    } else if (mimeType === 'text/markdown' || filename.endsWith('.md')) {
      const markdownContent = file.toString('utf-8');
      content = marked.parse(markdownContent, { async: false }) as string;
      // Remove HTML tags for plain text
      content = content.replace(/<[^>]*>/g, '');
    } else {
      throw new Error(`Unsupported file type: ${mimeType}`);
    }

    // Clean and normalize content
    content = content
      .replace(/\s+/g, ' ')
      .replace(/
+/g, '
')
      .trim();

    if (!content) {
      throw new Error('No content could be extracted from the document');
    }

    return content;
  } catch (error) {
    console.error('Error processing document:', error);
    throw new Error(`Failed to process document: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export function chunkText(text: string, maxTokens: number = 500, overlap: number = 50): string[] {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const chunks: string[] = [];
  let currentChunk = '';
  let currentTokenCount = 0;

  for (const sentence of sentences) {
    const sentenceTokens = tiktoken.encode(sentence.trim()).length;
    
    if (currentTokenCount + sentenceTokens > maxTokens && currentChunk) {
      chunks.push(currentChunk.trim());
      
      // Create overlap by keeping last few sentences
      const overlapSentences = currentChunk.split(/[.!?]+/).slice(-Math.ceil(overlap / 100 * 3));
      currentChunk = overlapSentences.join('. ') + '. ' + sentence.trim();
      currentTokenCount = tiktoken.encode(currentChunk).length;
    } else {
      currentChunk += (currentChunk ? '. ' : '') + sentence.trim();
      currentTokenCount += sentenceTokens;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks.filter(chunk => chunk.length > 10); // Filter out very short chunks
}