import { Component, computed, inject, input, signal } from '@angular/core';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';

@Component({
  selector: 'app-court-ops',
  imports: [DataGridDirective],
  template: `
    @if (mod(); as m) {
      <h2>{{ m.name }}</h2><p class="note">{{ m.desc }}. Changes are saved in this browser.</p>
      @if (key() === 'courts') {
        <div class="card"><h3>Book a court or add a maintenance block</h3>
          <div class="row"><label class="field">Court<select #court><option>Court 1</option><option>Court 2</option><option>Court 3</option><option>Court 4</option></select></label>
            <label class="field">Date<input #date type="date" [value]="today"></label><label class="field">Start<input #start type="time" value="18:00"></label><label class="field">End<input #end type="time" value="19:00"></label>
            <label class="field">Player / reason<input #customer placeholder="Player name or maintenance"></label>
            <label class="field">Type<select #kind><option value="Booked">Booking</option><option value="Maintenance">Maintenance</option></select></label>
            <button class="btn" (click)="book(court.value,date.value,start.value,end.value,customer.value,kind.value); customer.value=''">Add slot</button>
          </div>@if (bookingError()) { <p class="err">{{ bookingError() }}</p> }
        </div>
        <div class="scroll"><table appDataGrid><thead><tr><th>Court</th><th>Date</th><th>Time</th><th>Player / reason</th><th>Status</th></tr></thead><tbody>
          @for (b of store.bookings(); track b.id) { <tr><td>{{ b.court }}</td><td>{{ b.date }}</td><td>{{ b.start }}–{{ b.end }}</td><td>{{ b.customer }}</td><td><span class="badge" [class.open]="b.status==='Booked'">{{ b.status }}</span></td></tr> }
        </tbody>
        </table></div>
      } @else if (key() === 'coaching') {
        <div class="card"><h3>Create a coaching batch</h3><div class="row"><label class="field">Batch name<input #batch placeholder="e.g. Juniors U-15"></label><label class="field">Coach<input #coach placeholder="Coach name"></label><label class="field">Schedule<input #schedule placeholder="Tue / Thu · 5:00 pm"></label><button class="btn" (click)="store.addBatch(batch.value,coach.value,schedule.value);batch.value='';coach.value='';schedule.value=''">Add batch</button></div></div>
        <div class="scroll"><table appDataGrid><thead><tr><th>Batch</th><th>Coach</th><th>Schedule</th><th>Players</th></tr></thead><tbody>@for (b of store.batches(); track b.id) { <tr><td>{{ b.name }}</td><td>{{ b.coach }}</td><td>{{ b.schedule }}</td><td>{{ b.enrolled }}</td></tr> }</tbody></table></div>
      } @else if (key() === 'inventory') {
        <div class="card"><h3>Add stock or rental equipment</h3><div class="row"><label class="field">Item<input #item placeholder="Item name"></label><label class="field">Quantity<input #qty type="number" min="0" value="0"></label><label class="field">Reorder alert at<input #reorder type="number" min="0" value="5"></label><label class="field">Category<select #category><option>Stock</option><option>Rental</option></select></label><button class="btn" (click)="store.addStock(item.value,+qty.value,+reorder.value,category.value==='Rental'?'Rental':'Stock');item.value=''">Add item</button></div></div>
        <div class="scroll"><table appDataGrid><thead><tr><th>Item</th><th>Type</th><th>In stock</th><th>Stock control</th><th>Alert</th></tr></thead><tbody>@for (s of store.stock(); track s.id) { <tr><td>{{ s.name }}</td><td>{{ s.kind }}</td><td>{{ s.quantity }}</td><td><button class="btn alt" (click)="store.adjustStock(s.id,-1)">−</button> <button class="btn alt" (click)="store.adjustStock(s.id,1)">+</button></td><td><span class="badge" [class.open]="s.quantity>s.reorderAt">{{ s.quantity <= s.reorderAt ? 'Reorder' : 'OK' }} · {{ s.reorderAt }} min</span></td></tr> }</tbody></table></div>
      } @else if (key() === 'finance') {
        <div class="stats"><div><span class="note">Net recorded</span><strong>₹{{ store.revenue() }}</strong></div><div><span class="note">Entries</span><strong>{{ store.ledger().length }}</strong></div></div>
        <div class="card"><h3>Record a payment or expense</h3><div class="row"><label class="field">Description<input #description placeholder="Court fee, salary, supplies"></label><label class="field">Amount (₹)<input #amount type="number" min="1" value="500"></label><label class="field">Entry type<select #entryType><option>Income</option><option>Expense</option></select></label><label class="field">Payment method<select #method><option>UPI</option><option>Card</option><option>Cash</option></select></label><button class="btn" (click)="store.addFinanceEntry(description.value,+amount.value,entryType.value==='Expense'?'Expense':'Income',method.value==='Card'?'Card':method.value==='Cash'?'Cash':'UPI');description.value=''">Save entry</button></div></div>
        <div class="scroll"><table appDataGrid><thead><tr><th>Date</th><th>Description</th><th>Type</th><th>Method</th><th>Amount</th></tr></thead><tbody>@for (entry of store.ledger(); track entry.id) { <tr><td>{{ entry.date }}</td><td>{{ entry.description }}</td><td>{{ entry.kind }}</td><td>{{ entry.method }}</td><td [class.err]="entry.kind==='Expense'">{{ entry.kind==='Expense'?'−':'+' }}₹{{ entry.amount }}</td></tr> }</tbody></table></div>
      }
    }
  `,
  styles: `.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field input,.field select{min-width:140px}.card h3{margin-bottom:12px}.badge.open{background:var(--win)}.err{color:#d1453b}`,
})
export class CourtOps {
  protected readonly store = inject(Store);
  readonly key = input.required<string>();
  protected readonly mod = computed(() => this.store.modules().find((m) => m.key === this.key()));
  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly bookingError = signal('');

  protected book(court: string, date: string, start: string, end: string, customer: string, kind: string) {
    const ok = this.store.addBooking(court, date, start, end, customer, kind === 'Maintenance' ? 'Maintenance' : 'Booked');
    this.bookingError.set(ok ? '' : 'Check the details, time range, and court availability. Booked slots on the same court cannot overlap.');
  }
}
