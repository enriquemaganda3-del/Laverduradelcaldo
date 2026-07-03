import { Injectable } from '@nestjs/common';
import { readdir, readFile, stat } from 'fs/promises';
import { join, extname } from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

interface DocumentChunk {
  filename: string;
  content: string;
  score: number;
}

@Injectable()
export class DocsContextService {
  private readonly docsRootPath = '/home/desarrollo/opencode-chat/docs';
  private readonly markitdownPath =
    '/home/desarrollo/opencode-chat/backend/.venv-markitdown/bin/markitdown';

  private readonly allowedExtensions = new Set([
    '.md',
    '.txt',
    '.pdf',
    '.docx',
    '.pptx',
    '.xlsx',
  ]);

  private normalizeCompanySlug(companySlug: string): string {
    return companySlug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, '');
  }

  private getCompanyDocsPath(companySlug: string): string {
    const safeSlug = this.normalizeCompanySlug(companySlug);

    if (!safeSlug) {
      return join(this.docsRootPath, 'sin-empresa');
    }

    return join(this.docsRootPath, safeSlug);
  }

  private async getFilesRecursive(directory: string): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true });
    const files: string[] = [];

    for (const entry of entries) {
      const fullPath = join(directory, entry.name);

      if (entry.isDirectory()) {
        files.push(...(await this.getFilesRecursive(fullPath)));
      }

      if (entry.isFile()) {
        files.push(fullPath);
      }
    }

    return files;
  }

  private async readDocumentContent(file: string): Promise<string> {
    const extension = extname(file).toLowerCase();

    if (extension === '.md' || extension === '.txt') {
      return readFile(file, 'utf8');
    }

    const { stdout } = await execFileAsync(this.markitdownPath, [file], {
      timeout: 120000,
      maxBuffer: 1024 * 1024 * 20,
    });

    return stdout || '';
  }

  private splitIntoChunks(filename: string, content: string): DocumentChunk[] {
    const cleanContent = content
      .replace(/\r/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const chunkSize = 4000;
    const overlap = 500;
    const chunks: DocumentChunk[] = [];

    for (let start = 0; start < cleanContent.length; start += chunkSize - overlap) {
      const chunkContent = cleanContent.slice(start, start + chunkSize).trim();

      if (!chunkContent) {
        continue;
      }

      chunks.push({
        filename,
        content: chunkContent,
        score: 0,
      });
    }

    return chunks;
  }

  private normalizeForSearch(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private compactForCodeSearch(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '');
  }

  private extractCodeLikeTerms(question: string): string[] {
    return question.match(/[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)+/g) || [];
  }

  private scoreChunk(question: string, content: string): number {
    const normalizedQuestion = this.normalizeForSearch(question);
    const normalizedContent = this.normalizeForSearch(content);

    const words = normalizedQuestion
      .split(/\s+/)
      .filter((word) => word.length > 2);

    let score = 0;

    for (const word of words) {
      if (normalizedContent.includes(word)) {
        score += 1;
      }
    }

    for (const code of this.extractCodeLikeTerms(question)) {
      const compactCode = this.compactForCodeSearch(code);
      const compactContent = this.compactForCodeSearch(content);

      if (compactCode && compactContent.includes(compactCode)) {
        score += 1000;
      }
    }

    if (normalizedQuestion && normalizedContent.includes(normalizedQuestion)) {
      score += 50;
    }

    return score;
  }

  async getRelevantContext(
    question: string,
    companySlug: string,
  ): Promise<string> {
    const companyDocsPath = this.getCompanyDocsPath(companySlug);

    try {
      await stat(companyDocsPath);

      const files = await this.getFilesRecursive(companyDocsPath);
      const readableFiles = files.filter((file) =>
        this.allowedExtensions.has(extname(file).toLowerCase()),
      );

      const chunks: DocumentChunk[] = [];

      for (const file of readableFiles) {
        try {
          const content = await this.readDocumentContent(file);

          if (!content.trim()) {
            continue;
          }

          const relativeFilename = file.replace(companyDocsPath + '/', '');
          chunks.push(...this.splitIntoChunks(relativeFilename, content));
        } catch (error) {
          console.error(`Error leyendo documento ${file}:`, error);
        }
      }

      const rankedChunks = chunks
        .map((chunk) => ({
          ...chunk,
          score: this.scoreChunk(question, chunk.content),
        }))
        .filter((chunk) => chunk.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);

      if (rankedChunks.length === 0) {
        return '';
      }

      return rankedChunks
        .map((chunk) => {
          return [
            `Empresa: ${companySlug}`,
            `Archivo: ${chunk.filename}`,
            `Relevancia: ${chunk.score}`,
            'Contenido:',
            chunk.content,
          ].join('\n');
        })
        .join('\n\n---\n\n');
    } catch (error) {
      console.error(
        `Error leyendo documentos internos para empresa ${companySlug}:`,
        error,
      );
      return '';
    }
  }
}
