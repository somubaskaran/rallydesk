import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export type DynamoItem = Record<string, unknown>;

export interface DynamoItemsResponse {
  items: DynamoItem[];
  nextKey: string | null;
}

export const SAMPLE_LAMBDA_API_BASE = 'https://ojb7gymgrqnwr3jcjnxe64lb4a0eqsco.lambda-url.ap-south-1.on.aws';

@Injectable({ providedIn: 'root' })
export class DynamoDBItemsService {
  private readonly http = inject(HttpClient);

  getItems(token: string, nextKey: string | null = null) {
    let params = new HttpParams();
    if (nextKey) params = params.set('nextKey', nextKey);

    return this.http.get<DynamoItemsResponse>(`${SAMPLE_LAMBDA_API_BASE}/items`, {
      headers: new HttpHeaders({ Authorization: `Bearer ${token}` }),
      params,
    });
  }
}
