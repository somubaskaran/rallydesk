import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API } from './tournaments.service';
import { PlayerInput, PlayerRecord } from './players.service';

export interface MembershipBatchRecord {
  id: string; name: string; court: string; daysOfWeek: string; startTime: string; endTime: string;
  capacity: number; monthlyFee: string; status: 'Active' | 'Inactive'; memberCount: number; createdAt?: string;
}
export interface MemberRecord {
  id: string; playerId: string; batchId: string; joinedAt: string; expiresAt: string | null;
  monthlyFee: string; paymentStatus: 'Pending' | 'Paid' | 'Overdue' | 'Waived'; status: 'Active' | 'Inactive';
  notes: string; player: PlayerRecord; batch: MembershipBatchRecord; createdAt?: string;
}
export interface MemberPaymentRecord {
  id: string; membershipId: string; billingMonth: string; dueDate: string; amount: string;
  paymentStatus: 'Pending' | 'Paid' | 'Overdue' | 'Waived'; paidAt: string | null; note: string;
  recordedBy: string; recordedAt: string;
}
export interface MembershipPaymentSummaryRow {
  period: string; paidMemberCount: string; paidAmount: string; pendingMemberCount: string; pendingAmount: string;
}
export interface MembershipPaymentSummary {
  monthly: MembershipPaymentSummaryRow[];
  yearly: MembershipPaymentSummaryRow[];
}
export interface MemberDetail extends MemberRecord { payments: MemberPaymentRecord[]; }
export interface MemberPaymentInput {
  billingMonth: string; amount: number; paymentStatus: MemberPaymentRecord['paymentStatus']; paidAt: string | null; note: string;
}
export interface MemberInput {
  playerId?: string; profile?: PlayerInput; batchId: string; joinedAt: string; expiresAt: string | null;
  monthlyFee: number; paymentStatus: MemberRecord['paymentStatus']; status: MemberRecord['status']; notes: string;
}
export type MembershipBatchInput = Omit<MembershipBatchRecord, 'id' | 'memberCount' | 'monthlyFee'> & { monthlyFee: number };

@Injectable({ providedIn: 'root' })
export class MembershipsService {
  private readonly http = inject(HttpClient);
  readonly batches = signal<MembershipBatchRecord[]>([]);
  listMembers() { return this.http.get<MemberRecord[]>(`${API}/memberships`); }
  paymentSummary() { return this.http.get<MembershipPaymentSummary>(`${API}/memberships/payment-summary`); }
  createMember(input: MemberInput) { return this.http.post<MemberRecord>(`${API}/memberships`, input); }
  updateMember(id: string, input: MemberInput) { return this.http.put<MemberRecord>(`${API}/memberships/${id}`, input); }
  getMember(id: string) { return this.http.get<MemberDetail>(`${API}/memberships/${id}`); }
  updateMemberPayment(id: string, input: MemberPaymentInput) { return this.http.put<MemberDetail>(`${API}/memberships/${id}/payments`, input); }
  listBatches() { return this.http.get<MembershipBatchRecord[]>(`${API}/membership-batches`); }
  createBatch(input: MembershipBatchInput) { return this.http.post<MembershipBatchRecord>(`${API}/membership-batches`, input); }
  updateBatch(id: string, input: MembershipBatchInput) { return this.http.put<MembershipBatchRecord>(`${API}/membership-batches/${id}`, input); }
}
