import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { KnowledgeService } from './knowledge.service';

@Controller('knowledge')
export class KnowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  @Post('documents')
  async ingestDocument(
    @Body() body: { organizationId: string; sourceName: string; content: string },
  ) {
    return this.knowledgeService.ingestDocument(body);
  }

  @Get('search')
  async search(
    @Query('organizationId') organizationId: string,
    @Query('q') query: string,
    @Query('topK') topK?: string,
  ) {
    const limit = topK ? Math.min(Math.max(parseInt(topK, 10) || 3, 1), 10) : 3;
    const results = await this.knowledgeService.search(organizationId, query, limit);
    return { results };
  }
}
