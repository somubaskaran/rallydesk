import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API } from './tournaments.service';
import { PlayerRecord } from './players.service';

export interface CoachingStudent {
  id: string;
  batchId: string;
  playerId: string;
  enrolledAt: string;
  monthlyFee: string;
  paymentStatus: 'Pending' | 'Paid' | 'Waived';
  notes: string;
  status: 'Active' | 'Inactive' | 'Withdrawn';
  createdAt: string;
  student: PlayerRecord | null;
}
export interface CoachingPaymentHistoryEntry {
  id: string;
  enrollmentId: string;
  amount: string;
  paymentStatus: 'Pending' | 'Paid' | 'Waived';
  note: string;
  recordedBy: string;
  recordedAt: string;
}
export interface CoachingStudentDetail extends CoachingStudent {
  batch: CoachingBatchRecord | null;
  paymentHistory: CoachingPaymentHistoryEntry[];
}
export interface CoachingBatchRecord {
  id: string;
  name: string;
  coach: string;
  schedule: string;
  enrolled: number;
  capacity: number;
  status: 'Active' | 'Inactive';
  createdAt?: string;
  students: CoachingStudent[];
}
export interface CoachingEnrollmentInput {
  batchId: string;
  playerId: string;
  enrolledAt: string;
  monthlyFee: number;
  paymentStatus: 'Pending' | 'Paid' | 'Waived';
  notes: string;
}

@Injectable({ providedIn: 'root' })
export class CoachingService {
  private readonly http = inject(HttpClient);
  readonly batches = signal<CoachingBatchRecord[]>([]);
  readonly error = signal('');

  load() {
    this.http.get<CoachingBatchRecord[]>(`${API}/coaching/batches`).subscribe({
      next: (batches) => { this.batches.set(batches); this.error.set(''); },
      error: (e) => this.error.set(this.message(e, 'Cannot load coaching data. Check the API and database.')),
    });
  }
  createBatch(name: string, coach: string, schedule: string, capacity: number) {
    return this.http.post<CoachingBatchRecord>(`${API}/coaching/batches`, { name, coach, schedule, capacity });
  }
  enroll(input: CoachingEnrollmentInput) {
    return this.http.post<CoachingStudent>(`${API}/coaching/enrollments`, input);
  }
  student(enrollmentId: string) {
    return this.http.get<CoachingStudentDetail>(`${API}/coaching/enrollments/${enrollmentId}`);
  }
  updatePayment(enrollmentId: string, input: { paymentStatus: 'Pending' | 'Paid' | 'Waived'; amount: number; note: string }) {
    return this.http.patch<CoachingStudentDetail>(`${API}/coaching/enrollments/${enrollmentId}/payment`, input);
  }
  updateStudentStatus(enrollmentId: string, status: 'Active' | 'Inactive') {
    return this.http.patch<CoachingStudentDetail>(`${API}/coaching/enrollments/${enrollmentId}/status`, { status });
  }
  private message(error: any, fallback: string) {
    const text = error.error?.message;
    return Array.isArray(text) ? text.join(' ') : text || fallback;
  }
}
