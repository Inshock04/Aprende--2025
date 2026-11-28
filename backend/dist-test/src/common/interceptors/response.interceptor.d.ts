import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
export interface ApiEnvelope<T> {
    data: T;
    meta: {
        timestamp: string;
        durationMs: number;
    };
}
export declare class ResponseInterceptor<T> implements NestInterceptor<T, ApiEnvelope<T>> {
    intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiEnvelope<T>>;
}
