import { Component, inject } from '@angular/core';
import { Store } from '../../core/store';

@Component({
  selector: 'app-bracket',
  template: `
    <h2>Men’s singles – knockout draw</h2>
    <div class="stats">
      <div><strong>{{ store.stats().players }}</strong>players</div>
      <div><strong>{{ store.stats().played }}</strong>matches played</div>
      <div><strong>{{ store.stats().left }}</strong>matches left</div>
    </div>
    <div class="row">
      <button class="btn" (click)="store.makeDraw()">{{ store.rounds().length ? 'Redraw bracket' : 'Generate draw' }}</button>
    </div>
    @if (store.champion()) { <div class="champ">Champion: {{ store.champion() }}</div> }
    <div class="scroll"><div class="bracket">
      @for (round of store.rounds(); track $index; let r = $index) {
        <div class="col">
          <h3>{{ store.roundName(r) }}</h3>
          @for (m of round; track $index; let i = $index) {
            <div class="m">
              @for (s of sides; track s) {
                <div class="p" [class.w]="m.w === s" [class.l]="m.w && m.w !== s">
                  <span>{{ store.name(s === 1 ? m.p1 : m.p2) || (m.bye ? 'Bye' : 'To be decided') }}</span>
                  @if (!m.w && m.p1 && m.p2) {
                    <button class="btn alt" (click)="store.markWinner(r, i, s)">Mark winner</button>
                  }
                </div>
              }
              @if (!m.bye) {
                <input class="sc" placeholder="Score e.g. 21-15, 21-18" aria-label="Score"
                  [value]="m.score" (change)="store.setScore(r, i, $any($event.target).value)">
              }
            </div>
          }
        </div>
      }
    </div></div>
  `,
})
export class Bracket {
  protected readonly store = inject(Store);
  protected readonly sides: (1 | 2)[] = [1, 2];
}
