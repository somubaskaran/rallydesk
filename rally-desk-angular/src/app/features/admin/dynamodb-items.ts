import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DynamoDBItemsService, DynamoItem } from '../../core/dynamodb-items.service';

@Component({
  selector: 'app-dynamodb-items',
  imports: [FormsModule],
  template: `
    <header class="page-head">
      <div>
        <p class="eyebrow">Administration</p>
        <h1>DynamoDB items</h1>
        <p class="note">Read items from the configured test table.</p>
      </div>
    </header>

    <section class="card">
      <form class="request-form" (ngSubmit)="loadItems()">
        <label class="field">API bearer token
          <input
            type="password"
            name="apiToken"
            [(ngModel)]="token"
            autocomplete="off"
            required
            placeholder="Enter the Lambda ITEMS_API_TOKEN">
        </label>
        <button class="btn" type="submit" [disabled]="loading() || !token.trim()">
          {{ loading() ? 'Loading…' : 'Load items' }}
        </button>
      </form>
      <p class="note token-note">The token is kept in memory only and is not saved by this page.</p>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    </section>

    @if (loaded()) {
      <section class="card results">
        <div class="section-head">
          <div>
            <h2>Items</h2>
            <p class="note">{{ items().length }} item(s) on this page</p>
          </div>
          @if (nextKey()) {
            <button class="btn alt" type="button" [disabled]="loading()" (click)="loadNext()">
              {{ loading() ? 'Loading…' : 'Load next page' }}
            </button>
          }
        </div>
        @if (items().length) {
          <div class="table-wrap">
            <table>
              <thead><tr>@for (column of columns(); track column) { <th>{{ column }}</th> }</tr></thead>
              <tbody>
                @for (item of items(); track $index) {
                  <tr>@for (column of columns(); track column) { <td>{{ displayValue(item[column]) }}</td> }</tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p class="note">The table returned no items.</p>
        }
      </section>
    }
  `,
  styles: `
    :host{display:block}.page-head{margin:8px 0 18px}.eyebrow{color:var(--hi);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 5px}h1{margin:0;font-size:30px}.note{color:var(--mute)}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.request-form{display:flex;align-items:end;gap:12px;flex-wrap:wrap}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;flex:1;min-width:240px}.field input{width:100%;min-width:0}.token-note{font-size:13px;margin:10px 0 0}.error{color:#b42318}.section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.section-head h2{margin:0}.section-head p{margin:3px 0}.btn{font:600 15px "Source Sans 3",sans-serif;background:var(--court);color:#fff;border:0;border-radius:6px;padding:8px 14px;cursor:pointer}.btn.alt{background:var(--surf);color:var(--ink);border:1px solid var(--line)}.btn:disabled{opacity:.6;cursor:default}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:9px 12px;border-bottom:1px solid var(--line);vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}th{color:var(--mute);font-size:13px}@media(max-width:600px){.section-head{align-items:flex-start;flex-direction:column}.request-form>.btn{width:100%}}
  `,
})
export class DynamoDBItemsPage {
  private readonly dynamodb = inject(DynamoDBItemsService);
  protected token = '';
  protected readonly loading = signal(false);
  protected readonly loaded = signal(false);
  protected readonly error = signal('');
  protected readonly items = signal<DynamoItem[]>([]);
  protected readonly nextKey = signal<string | null>(null);
  protected readonly columns = computed(() => [...new Set(this.items().flatMap((item) => Object.keys(item)))]);

  protected loadItems() {
    this.loadPage(null);
  }

  protected loadNext() {
    this.loadPage(this.nextKey());
  }

  protected displayValue(value: unknown) {
    if (value === null || value === undefined) return '';
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
  }

  private loadPage(cursor: string | null) {
    const token = this.token.trim();
    if (!token) {
      this.error.set('Enter the API bearer token first.');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.dynamodb.getItems(token, cursor).subscribe({
      next: (response) => {
        this.items.set(response.items ?? []);
        this.nextKey.set(response.nextKey ?? null);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(this.errorMessage(error));
      },
    });
  }

  private errorMessage(error: HttpErrorResponse) {
    if (error.status === 0) {
      return 'Could not reach the API. Check the Lambda Function URL CORS settings allow http://localhost:4200 and the Authorization header.';
    }
    if (error.status === 401) return 'The bearer token was rejected. Check the Lambda ITEMS_API_TOKEN value.';
    if (error.status === 503) return 'The Lambda items endpoint is not configured. Check its ITEMS_API_TOKEN environment variable.';
    if (error.status === 500) return 'The DynamoDB request failed. Check the Lambda CloudWatch logs for the underlying AWS error.';
    return `Request failed (${error.status}): ${error.error?.error || error.message}`;
  }
}
