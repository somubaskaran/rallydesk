import { Injectable, computed, effect, signal } from '@angular/core';

export type Role = 'Admin' | 'Organizer' | 'Umpire' | 'Referee';
export interface Player { id: number; name: string; club: string; category: string; phone?: string; ageGroup?: string; skillLevel?: string; playingHand?: string; membership?: string; coach?: string; }
export interface Match { p1: number | null; p2: number | null; w: 0 | 1 | 2; score: string; bye: boolean; }
export interface ModuleFlag { key: string; name: string; desc: string; on: boolean; rows: string[][]; }
export interface CourtBooking { id: number; court: string; date: string; start: string; end: string; customer: string; status: 'Booked' | 'Maintenance'; }
export interface CoachingBatch { id: number; name: string; coach: string; schedule: string; enrolled: number; }
export interface StockItem { id: number; name: string; quantity: number; reorderAt: number; kind: 'Stock' | 'Rental'; }
export interface FinanceEntry { id: number; description: string; amount: number; kind: 'Income' | 'Expense'; method: 'UPI' | 'Card' | 'Cash'; date: string; }

@Injectable({ providedIn: 'root' })
export class Store {
  readonly roles: Role[] = ['Admin', 'Organizer', 'Umpire', 'Referee'];
  readonly role = signal<Role>('Admin');

  readonly players = signal<Player[]>(
    [['Arjun Rao', 'Chennai Smashers'], ['Karthik S', 'Marina BC'], ['Vikram Iyer', 'Adyar Club'],
     ['Rohan Das', 'Kolkata Birdies'], ['Sanjay M', 'Marina BC'], ['Dev Patel', 'Chennai Smashers']]
      .map(([name, club], i) => ({ id: i + 1, name, club, category: 'Men’s singles' })),
  );
  readonly rounds = signal<Match[][]>([]);
  readonly bookings = signal<CourtBooking[]>([
    { id: 1, court: 'Court 1', date: new Date().toISOString().slice(0, 10), start: '18:00', end: '19:00', customer: 'Arjun Rao', status: 'Booked' },
    { id: 2, court: 'Court 3', date: new Date().toISOString().slice(0, 10), start: '19:00', end: '20:00', customer: 'Floor repair', status: 'Maintenance' },
  ]);
  readonly batches = signal<CoachingBatch[]>([
    { id: 1, name: 'Juniors U-13', coach: 'S. Kumar', schedule: 'Mon / Wed · 5:00 pm', enrolled: 12 },
    { id: 2, name: 'Adults beginner', coach: 'R. Das', schedule: 'Sat · 7:00 am', enrolled: 8 },
  ]);
  readonly stock = signal<StockItem[]>([
    { id: 1, name: 'Feather shuttles (tube)', quantity: 24, reorderAt: 10, kind: 'Stock' },
    { id: 2, name: 'Rental rackets', quantity: 6, reorderAt: 2, kind: 'Rental' },
  ]);
  readonly ledger = signal<FinanceEntry[]>([
    { id: 1, description: 'Court booking · Arjun Rao', amount: 600, kind: 'Income', method: 'UPI', date: new Date().toISOString().slice(0, 10) },
    { id: 2, description: 'Shuttlecock stock', amount: 2400, kind: 'Expense', method: 'Card', date: new Date().toISOString().slice(0, 10) },
  ]);

  readonly modules = signal<ModuleFlag[]>([
    { key: 'courts', name: 'Court bookings', desc: 'Hourly slots, peak pricing, walk-ins', on: false,
      rows: [['Court 1', '6:00–7:00 pm', 'Booked'], ['Court 2', '6:00–7:00 pm', 'Open'], ['Court 3', '7:00–8:00 pm', 'Maintenance']] },
    { key: 'coaching', name: 'Coaching batches', desc: 'Batches, coaches, attendance', on: false,
      rows: [['Juniors U-13', 'Mon/Wed 5:00 pm', '12 enrolled'], ['Adults beginner', 'Sat 7:00 am', '8 enrolled']] },
    { key: 'inventory', name: 'Shuttle and equipment stock', desc: 'Stock levels, rentals, reorder alerts', on: false,
      rows: [['Feather shuttles (tube)', '24 in stock', 'Reorder at 10'], ['Rental rackets', '6 available', '2 out']] },
    { key: 'finance', name: 'Payments and expenses', desc: 'Record income, expenses and payment methods', on: false,
      rows: [] },
  ]);

  constructor() {
    if (typeof localStorage !== 'undefined') {
      try {
        const saved = JSON.parse(localStorage.getItem('rallydesk-demo') ?? '{}');
        if (Array.isArray(saved.players)) this.players.set(saved.players);
        if (Array.isArray(saved.rounds)) this.rounds.set(saved.rounds);
        if (Array.isArray(saved.bookings)) this.bookings.set(saved.bookings);
        if (Array.isArray(saved.batches)) this.batches.set(saved.batches);
        if (Array.isArray(saved.stock)) this.stock.set(saved.stock);
        if (Array.isArray(saved.ledger)) this.ledger.set(saved.ledger);
        if (Array.isArray(saved.modules)) this.modules.update((defaults) => defaults.map((m) => ({ ...m, on: saved.modules.find((x: ModuleFlag) => x.key === m.key)?.on ?? m.on })));
      } catch { /* Ignore invalid browser storage and start with the sample data. */ }
      effect(() => localStorage.setItem('rallydesk-demo', JSON.stringify({ players: this.players(), rounds: this.rounds(), modules: this.modules(), bookings: this.bookings(), batches: this.batches(), stock: this.stock(), ledger: this.ledger() })));
    }
  }

  readonly enabled = computed(() => this.modules().filter((m) => m.on));
  readonly canAdmin = computed(() => this.role() === 'Admin' || this.role() === 'Organizer');
  readonly isOfficial = computed(() => this.role() === 'Umpire' || this.role() === 'Referee');
  readonly champion = computed(() => {
    const last = this.rounds().at(-1)?.[0];
    return last && last.w ? this.name(last.w === 1 ? last.p1 : last.p2) : '';
  });
  readonly stats = computed(() => {
    const all = this.rounds().flat().filter((m) => !m.bye);
    const played = all.filter((m) => m.w).length;
    return { players: this.players().length, played, left: all.length - played };
  });
  readonly revenue = computed(() => this.ledger().reduce((total, entry) => total + (entry.kind === 'Income' ? entry.amount : -entry.amount), 0));

  isEnabled(key: string) { return this.modules().some((m) => m.key === key && m.on); }
  name(id: number | null) { return this.players().find((p) => p.id === id)?.name ?? ''; }
  roundName(r: number) {
    const left = this.rounds().length - r;
    return left === 1 ? 'Final' : left === 2 ? 'Semi-finals' : left === 3 ? 'Quarter-finals' : `Round of ${2 ** left}`;
  }

  toggleModule(key: string, on: boolean) {
    if (!this.canAdmin()) return;
    this.modules.update((ms) => ms.map((m) => (m.key === key ? { ...m, on } : m)));
  }

  addPlayer(name: string, club: string, category: string, phone = '', ageGroup = 'Open', skillLevel = 'Intermediate', playingHand = 'Right', membership = 'Active', coach = '') {
    if (!name.trim()) return;
    this.players.update((ps) => [...ps, { id: Math.max(0, ...ps.map((p) => p.id)) + 1, name: name.trim(), club: club.trim(), category, phone: phone.trim(), ageGroup, skillLevel, playingHand, membership, coach: coach.trim() }]);
  }

  addBooking(court: string, date: string, start: string, end: string, customer: string, status: CourtBooking['status'] = 'Booked') {
    if (!court.trim() || !date || !start || !end || !customer.trim() || end <= start) return false;
    const conflict = this.bookings().some((b) => b.court === court && b.date === date && b.status !== 'Maintenance' && status !== 'Maintenance' && start < b.end && end > b.start);
    if (conflict) return false;
    this.bookings.update((rows) => [...rows, { id: Math.max(0, ...rows.map((x) => x.id)) + 1, court, date, start, end, customer, status }]);
    return true;
  }

  addBatch(name: string, coach: string, schedule: string) {
    if (!name.trim() || !coach.trim() || !schedule.trim()) return;
    this.batches.update((rows) => [...rows, { id: Math.max(0, ...rows.map((x) => x.id)) + 1, name: name.trim(), coach: coach.trim(), schedule: schedule.trim(), enrolled: 0 }]);
  }

  addStock(name: string, quantity: number, reorderAt: number, kind: StockItem['kind']) {
    if (!name.trim() || quantity < 0 || reorderAt < 0) return;
    this.stock.update((rows) => [...rows, { id: Math.max(0, ...rows.map((x) => x.id)) + 1, name: name.trim(), quantity, reorderAt, kind }]);
  }

  adjustStock(id: number, delta: number) {
    this.stock.update((rows) => rows.map((item) => item.id === id ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item));
  }

  addFinanceEntry(description: string, amount: number, kind: FinanceEntry['kind'], method: FinanceEntry['method']) {
    if (!description.trim() || !Number.isFinite(amount) || amount <= 0) return;
    this.ledger.update((rows) => [{ id: Math.max(0, ...rows.map((x) => x.id)) + 1, description: description.trim(), amount, kind, method, date: new Date().toISOString().slice(0, 10) }, ...rows]);
  }

  makeDraw() {
    const ps = this.players();
    if (ps.length < 2) return;
    let size = 2;
    while (size < ps.length) size *= 2;
    const slots: (number | null)[] = Array(size).fill(null);
    ps.forEach((p, k) => { slots[k < size / 2 ? 2 * k : 2 * (k - size / 2) + 1] = p.id; });
    const rounds: Match[][] = [];
    for (let r = 0; r < Math.log2(size); r++) {
      rounds.push(Array.from({ length: size / 2 ** (r + 1) }, () => ({ p1: null, p2: null, w: 0 as const, score: '', bye: false })));
    }
    rounds[0].forEach((m, i) => { m.p1 = slots[2 * i]; m.p2 = slots[2 * i + 1]; m.bye = !m.p1 || !m.p2; });
    this.rounds.set(rounds);
    rounds[0].forEach((m, i) => { if (m.bye) this.markWinner(0, i, m.p1 ? 1 : 2); });
  }

  markWinner(r: number, i: number, side: 1 | 2) {
    const rounds = structuredClone(this.rounds());
    const m = rounds[r][i];
    m.w = side;
    if (r + 1 < rounds.length) {
      const next = rounds[r + 1][i >> 1];
      const id = side === 1 ? m.p1 : m.p2;
      if (i % 2 === 0) next.p1 = id; else next.p2 = id;
    }
    this.rounds.set(rounds);
  }

  setScore(r: number, i: number, score: string) {
    const rounds = structuredClone(this.rounds());
    rounds[r][i].score = score;
    this.rounds.set(rounds);
  }
}
