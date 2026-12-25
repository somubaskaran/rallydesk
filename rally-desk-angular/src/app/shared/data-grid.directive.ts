import { AfterViewInit, Directive, ElementRef, OnDestroy } from '@angular/core';

@Directive({ selector: 'table[appDataGrid]', standalone: true })
export class DataGridDirective implements AfterViewInit, OnDestroy {
  private observer?: MutationObserver;
  private headerObserver?: MutationObserver;
  private controls?: HTMLElement;
  private filterValues: string[] = [];
  private sortColumn = -1;
  private sortDirection: 'asc' | 'desc' = 'asc';
  private page = 0;
  private pageSize = 10;
  private readonly table: HTMLTableElement;
  private headerRow?: HTMLTableRowElement;
  private filterRow?: HTMLTableRowElement;

  constructor(element: ElementRef<HTMLTableElement>) {
    this.table = element.nativeElement;
  }

  ngAfterViewInit() {
    queueMicrotask(() => this.initialize());
  }

  ngOnDestroy() {
    this.observer?.disconnect();
    this.headerObserver?.disconnect();
    this.controls?.remove();
    this.filterRow?.remove();
    this.headerRow?.querySelectorAll('.data-grid-sort').forEach((button) => button.remove());
  }

  private initialize() {
    const body = this.table.tBodies.item(0);
    if (!body) return;
    this.buildHeaderControls();
    if (!this.headerRow) return;

    this.controls = document.createElement('div');
    this.controls.className = 'data-grid-controls';
    const wrapper = this.table.parentElement;
    if (wrapper?.parentElement) wrapper.parentElement.insertBefore(this.controls, wrapper.nextSibling);
    else this.table.insertAdjacentElement('afterend', this.controls);

    this.observer = new MutationObserver(() => {
      this.page = 0;
      this.refresh();
    });
    this.observer.observe(body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    this.refresh();
  }

  private buildHeaderControls() {
    const previousFilters = this.filterRow
      ? [...this.filterRow.querySelectorAll<HTMLInputElement>('.data-grid-filter')].map((filter) => filter.value)
      : this.filterValues;
    const head = this.table.tHead;
    this.headerObserver?.disconnect();
    this.filterRow?.remove();
    this.headerRow?.querySelectorAll('.data-grid-sort').forEach((button) => button.remove());
    this.headerRow = head?.rows.item(0) ?? undefined;
    if (!head || !this.headerRow) return;

    if (this.sortColumn >= this.headerRow.cells.length) this.sortColumn = -1;
    this.filterValues = Array.from({ length: this.headerRow.cells.length }, (_, index) => previousFilters[index] ?? '');
    this.filterRow = head.insertRow();
    this.filterRow.className = 'data-grid-filters';

    [...this.headerRow.cells].forEach((header, index) => {
      const title = (header.textContent || `Column ${index + 1}`).trim();
      const cell = document.createElement('th');
      this.filterRow!.append(cell);
      const filter = document.createElement('input');
      filter.type = 'search';
      filter.placeholder = `Search ${title}`;
      filter.setAttribute('aria-label', `Search ${title}`);
      filter.className = 'data-grid-filter';
      filter.value = this.filterValues[index];
      filter.addEventListener('input', () => {
        this.filterValues[index] = filter.value.trim().toLocaleLowerCase();
        this.page = 0;
        this.refresh();
      });
      cell.append(filter);

      const sortButton = document.createElement('button');
      sortButton.type = 'button';
      sortButton.className = 'data-grid-sort';
      sortButton.textContent = '↕';
      sortButton.title = `Sort by ${title}`;
      sortButton.setAttribute('aria-label', `Sort by ${title}`);
      sortButton.addEventListener('click', () => {
        this.sortDirection = this.sortColumn === index && this.sortDirection === 'asc' ? 'desc' : 'asc';
        this.sortColumn = index;
        this.page = 0;
        this.refresh();
      });
      header.append(' ', sortButton);
    });

    this.headerObserver = new MutationObserver((mutations) => {
      const headerChanged = mutations.some((mutation) => {
        const target = mutation.target instanceof Element ? mutation.target : mutation.target.parentElement;
        return !!target && !this.filterRow?.contains(target) && !target.closest('.data-grid-sort');
      });
      if (headerChanged) {
        this.page = 0;
        this.buildHeaderControls();
        this.refresh();
      }
    });
    this.headerObserver.observe(head, { childList: true, characterData: true, subtree: true });
  }

  private refresh() {
    if (!this.headerRow || !this.controls) return;

    const body = this.table.tBodies.item(0);
    if (!body) return;
    const rows = [...body.rows];
    const emptyRows = rows.filter((row) => [...row.cells].some((cell) => cell.colSpan > 1));
    const records = rows.filter((row) => !emptyRows.includes(row) && !row.hidden);

    let reorder = false;
    if (this.sortColumn >= 0) {
      const column = this.sortColumn;
      const direction = this.sortDirection === 'asc' ? 1 : -1;
      records.sort((a, b) => this.compareRows(a, b, column) * direction);
      reorder = true;
    } else if (records.some((row) => row.hasAttribute('data-created-at'))) {
      records.sort((a, b) => this.compareCreatedAt(a, b));
      reorder = true;
    }

    if (reorder) {
      this.observer?.disconnect();
      records.forEach((row) => body.append(row));
      emptyRows.forEach((row) => body.append(row));
      this.observer?.observe(body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    }

    const filteredRecords = records.filter((row) =>
      this.filterValues.every((query, index) =>
        !query || (row.cells.item(index)?.innerText || '').toLocaleLowerCase().includes(query),
      ),
    );
    const pageCount = Math.max(1, Math.ceil(filteredRecords.length / this.pageSize));
    this.page = Math.min(this.page, pageCount - 1);
    const start = this.page * this.pageSize;
    const pageRows = new Set(filteredRecords.slice(start, start + this.pageSize));
    records.forEach((row) => { row.style.display = pageRows.has(row) ? '' : 'none'; });
    emptyRows.forEach((row) => { row.style.display = filteredRecords.length ? 'none' : ''; });

    this.controls.replaceChildren();
    const summary = document.createElement('span');
    summary.className = 'data-grid-summary';
    summary.textContent = filteredRecords.length
      ? `Showing ${start + 1}–${Math.min(start + this.pageSize, filteredRecords.length)} of ${filteredRecords.length}`
      : 'No matching rows';

    const sizeLabel = document.createElement('label');
    sizeLabel.className = 'data-grid-page-size';
    sizeLabel.textContent = 'Rows per page ';
    const size = document.createElement('select');
    size.setAttribute('aria-label', 'Rows per page');
    [10, 25, 50, 100].forEach((value) => {
      const option = document.createElement('option');
      option.value = String(value);
      option.textContent = String(value);
      option.selected = value === this.pageSize;
      size.append(option);
    });
    size.addEventListener('change', () => {
      this.pageSize = Number(size.value);
      this.page = 0;
      this.refresh();
    });
    sizeLabel.append(size);

    const previous = this.pageButton('Previous', this.page === 0, () => { this.page--; this.refresh(); });
    const pageLabel = document.createElement('span');
    pageLabel.className = 'data-grid-page';
    pageLabel.textContent = `Page ${this.page + 1} of ${pageCount}`;
    const next = this.pageButton('Next', this.page >= pageCount - 1, () => { this.page++; this.refresh(); });
    this.controls.append(summary, sizeLabel, previous, pageLabel, next);

    [...this.headerRow.cells].forEach((header, index) => {
      const button = header.querySelector<HTMLButtonElement>('.data-grid-sort');
      if (button) button.textContent = this.sortColumn === index ? (this.sortDirection === 'asc' ? '↑' : '↓') : '↕';
      header.setAttribute('aria-sort', this.sortColumn === index ? (this.sortDirection === 'asc' ? 'ascending' : 'descending') : 'none');
    });
  }

  private compareRows(a: HTMLTableRowElement, b: HTMLTableRowElement, column: number) {
    const left = (a.cells.item(column)?.innerText || '').trim();
    const right = (b.cells.item(column)?.innerText || '').trim();
    const leftNumberText = left.replace(/[₹,$\s]/g, '').replace(/−/g, '-');
    const rightNumberText = right.replace(/[₹,$\s]/g, '').replace(/−/g, '-');
    const numericValue = /^[-+]?\d+(?:\.\d+)?$/;
    const leftNumber = Number(leftNumberText);
    const rightNumber = Number(rightNumberText);
    if (numericValue.test(leftNumberText) && numericValue.test(rightNumberText)) return leftNumber - rightNumber;

    const leftDate = Date.parse(left);
    const rightDate = Date.parse(right);
    if (left && right && Number.isFinite(leftDate) && Number.isFinite(rightDate)) return leftDate - rightDate;

    return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' });
  }

  private compareCreatedAt(a: HTMLTableRowElement, b: HTMLTableRowElement) {
    const leftRaw = (a.dataset['createdAt'] ?? '').trim();
    const rightRaw = (b.dataset['createdAt'] ?? '').trim();
    const left = this.parseCreatedAt(leftRaw);
    const right = this.parseCreatedAt(rightRaw);
    const leftValid = Number.isFinite(left);
    const rightValid = Number.isFinite(right);
    if (!leftValid || !rightValid) {
      if (leftValid !== rightValid) return leftValid ? -1 : 1;
      const timestampOrder = rightRaw.localeCompare(leftRaw, undefined, { numeric: true });
      if (timestampOrder) return timestampOrder;
      return (b.dataset['recordId'] ?? '').localeCompare(a.dataset['recordId'] ?? '');
    }
    return right - left
      || rightRaw.localeCompare(leftRaw, undefined, { numeric: true })
      || (b.dataset['recordId'] ?? '').localeCompare(a.dataset['recordId'] ?? '');
  }

  private parseCreatedAt(value: string) {
    const mysqlDateTime = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.(\d+))?$/.exec(value);
    if (!mysqlDateTime) return Date.parse(value);
    const [, date, time, fraction = ''] = mysqlDateTime;
    const milliseconds = fraction.slice(0, 3).padEnd(3, '0');
    return Date.parse(`${date}T${time}.${milliseconds}Z`);
  }

  private pageButton(label: string, disabled: boolean, click: () => void) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.disabled = disabled;
    button.addEventListener('click', click);
    return button;
  }
}
