import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

@Injectable()
export class OpencodeService {
  private shellSingleQuote(value: string): string {
    return `'${value.replace(/'/g, `'\\''`)}'`;
  }

  async runPrompt(prompt: string, model?: string): Promise<string> {
    try {
      const safeModel = model?.trim();
      const modelArg = safeModel ? `-m ${this.shellSingleQuote(safeModel)} ` : '';
      const command = `opencode run ${modelArg}${this.shellSingleQuote(prompt)}`;

      const { stdout, stderr } = await execFileAsync(
        'script',
        ['-q', '-c', command, '/dev/null'],
        {
          timeout: 120000,
          maxBuffer: 1024 * 1024 * 10,
        },
      );

      const cleanStdout = stdout.replace(/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g, '');

      const output = cleanStdout
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .filter((line) => !line.startsWith('> '))
        .join('\n')
        .trim();

      if (!output) {
        throw new Error(stderr || 'OpenCode no devolvió respuesta');
      }

      return output;
    } catch (error) {
      console.error('Error ejecutando OpenCode:', error);
      throw new InternalServerErrorException('Error ejecutando OpenCode');
    }
  }
}
