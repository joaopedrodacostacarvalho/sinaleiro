// apps/api/src/observability/metrics.controller.ts
import {
  Controller,
  ForbiddenException,
  Get,
  Header,
  Headers,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { MetricsService } from './metrics.service.js';

@SkipThrottle()
@Controller({ path: 'metrics', version: VERSION_NEUTRAL })
export class MetricsController {
  constructor(private readonly metrics: MetricsService) { }

  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  @ApiExcludeEndpoint()
  async getMetrics(
    @Headers('authorization') authHeader?: string,
    @Headers('x-metrics-token') metricsTokenHeader?: string,
  ): Promise<string> {
    if (process.env.NODE_ENV === 'production') {
      const tokenEsperado = process.env.METRICS_TOKEN?.trim();
      const tokenRecebido =
        metricsTokenHeader?.trim() ??
        (authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');

      if (!tokenEsperado || tokenRecebido !== tokenEsperado) {
        throw new ForbiddenException('Acesso às métricas restrito');
      }
    }

    return this.metrics.registry.metrics();
  }
}
