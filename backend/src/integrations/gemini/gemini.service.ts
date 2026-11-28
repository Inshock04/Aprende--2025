import {
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI, Schema } from '@google/genai';
import { GeminiConfig } from '../../config/gemini.config';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly config: GeminiConfig;
  private readonly ai: GoogleGenAI | null;

  constructor(private readonly configService: ConfigService) {
    this.config = this.configService.get<GeminiConfig>('gemini')!;
    if (this.config.apiKey) {
      this.ai = new GoogleGenAI({ apiKey: this.config.apiKey });
      this.logger.log(
        `GeminiService pronto com modelo "${this.config.model}".`,
      );
    } else {
      this.ai = null;
      this.logger.warn(
        'GEMINI_API_KEY não configurada em backend/.env. Endpoints de IA retornarão erro 503 até a chave ser informada.',
      );
    }
  }

  isConfigured(): boolean {
    return this.ai !== null && Boolean(this.config.apiKey);
  }

  getModelName(): string {
    return this.config.model;
  }

  async generateStructuredInsight<T>(
    prompt: string,
    responseSchema: Schema,
    systemInstruction?: string,
  ): Promise<T> {
    if (!this.ai) {
      throw new ServiceUnavailableException(
        'GEMINI_API_KEY não configurada. Adicione sua chave no arquivo backend/.env.',
      );
    }

    try {
      const response = await this.ai.models.generateContent({
        model: this.config.model,
        contents: prompt,
        config: {
          systemInstruction,
          temperature: this.config.temperature,
          maxOutputTokens: this.config.maxOutputTokens,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const rawText = response.text;
      if (!rawText) {
        throw new InternalServerErrorException(
          'O Gemini retornou uma resposta vazia.',
        );
      }

      return JSON.parse(rawText) as T;
    } catch (error) {
      if (
        error instanceof ServiceUnavailableException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      this.logger.error(
        'Falha ao consultar a API do Gemini',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        `Erro ao gerar insights com o Gemini: ${
          error instanceof Error ? error.message : 'erro desconhecido'
        }`,
      );
    }
  }
}
