import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class QdrantService {
  private readonly qdrantUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.qdrantUrl =
      this.configService.get<string>('QDRANT_URL') || 'http://localhost:6333';
  }

  async health() {
    const response = await axios.get(this.qdrantUrl);

    return response.data;
  }
}
