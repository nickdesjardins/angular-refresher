import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AngularFeature } from '../../../core/http/api-models';

/**
 * Testing-guide example: a thin HttpClient wrapper (the classic, Observable-based style).
 * Tested in feature-client.spec.ts with HttpTestingController, so no request leaves the test.
 */
@Service()
export class FeatureClient {
  private readonly http = inject(HttpClient);

  getFeature(id: string): Observable<AngularFeature> {
    return this.http.get<AngularFeature>(`/api/features/${encodeURIComponent(id)}`);
  }

  search(query: string): Observable<AngularFeature[]> {
    return this.http.get<AngularFeature[]>('/api/features', { params: { q: query } });
  }
}
