import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { MetricsService } from './metrics.service.js';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) { }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();

    const routePath = req.route?.path as string | undefined;
    const route = routePath
      ? `${req.baseUrl ?? ''}${routePath}` || '/'
      : 'unmatched';

    if (route === '/metrics' || route.endsWith('/mapa/stream')) {
      return next.handle();
    }

    const inicio = process.hrtime.bigint();
    const calcularDuracaoMs = () =>
      Number(process.hrtime.bigint() - inicio) / 1_000_000;

    return next.handle().pipe(
      tap({
        next: () => {
          this.metrics.recordHttpRequest(
            req.method,
            route,
            res.statusCode,
            calcularDuracaoMs(),
          );
        },
        error: (err: { status?: number; getStatus?: () => number }) => {
          const status =
            typeof err?.getStatus === 'function' ? err.getStatus() : err?.status;
          this.metrics.recordHttpRequest(
            req.method,
            route,
            status ?? 500,
            calcularDuracaoMs(),
          );
        },
      }),
    );
  }
}
