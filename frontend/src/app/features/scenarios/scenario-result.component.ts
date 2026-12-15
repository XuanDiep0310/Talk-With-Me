import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, distinctUntilChanged, map } from 'rxjs';
import { AppStateService } from '../../core/services/app-state.service';
import {
  ScenarioService,
  RoleplayEvaluationResponse,
} from '../../core/services/scenario.service';

@Component({
  selector: 'app-scenario-result',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      <!-- Top Breadcrumb -->
      <div class="flex items-center justify-between gap-4">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition cursor-pointer"
          (click)="goLibrary()"
        >
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          <span>Thư viện tình huống</span>
        </button>
      </div>

      @if (isLoading()) {
        <section class="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <div class="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p class="text-sm font-semibold text-slate-800">Đang tổng hợp kết quả roleplay...</p>
          <p class="text-xs text-slate-500">Đang đối chiếu các cụm từ và tiêu chí hoàn thành nhiệm vụ.</p>
        </section>
      } @else if (errorMessage()) {
        <section class="bg-white border border-rose-200 rounded-2xl p-8 text-center space-y-4">
          <p class="text-sm font-semibold text-rose-700">{{ errorMessage() }}</p>
          <button
            type="button"
            class="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition cursor-pointer"
            (click)="loadEvaluation()"
          >
            Tải lại kết quả
          </button>
        </section>
      } @else {
        @if (evaluation(); as ev) {
          <!-- Summary Card -->
          <section class="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div class="space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  @if (ev.passed) {
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                      Hoàn thành nhiệm vụ
                    </span>
                    <span class="px-2.5 py-0.5 text-xs font-semibold rounded-md bg-blue-50 text-blue-700 border border-blue-200 tabular-nums">
                      +100 XP
                    </span>
                  } @else {
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                      <span class="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                      Chưa đạt yêu cầu bắt buộc
                    </span>
                  }
                </div>
                <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{{ ev.scenarioTitle }}</h1>
                <p class="text-xs sm:text-sm text-slate-500">
                  {{ ev.passed ? 'Bạn đã hoàn thành đầy đủ các mục tiêu giao tiếp trong tình huống.' : 'Hoàn thành lại các tiêu chí bắt buộc bên dưới để mở khóa điểm tối đa.' }}
                </p>
              </div>

              <div class="flex sm:flex-col items-baseline sm:items-end gap-3 sm:gap-0.5 shrink-0 bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-3">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Điểm giao tiếp</span>
                <div class="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {{ ev.overallScore !== null ? ev.overallScore : 'N/A' }}@if (ev.overallScore !== null) {<span class="text-sm font-medium text-slate-400">/100</span>}
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
              <div>
                <div class="text-[11px] text-slate-400">Tiêu chí đạt</div>
                <div class="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">{{ passCount() }}/{{ ev.requirements.length }}</div>
              </div>
              <div>
                <div class="text-[11px] text-slate-400">Cụm từ đã dùng tốt</div>
                <div class="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">{{ ev.chunksUsedWell.length }} cụm</div>
              </div>
              <div>
                <div class="text-[11px] text-slate-400">Cụm từ cần ôn lại</div>
                <div class="text-sm font-semibold text-amber-700 tabular-nums mt-0.5">{{ ev.chunksToImprove.length }} cụm</div>
              </div>
            </div>
          </section>

          <!-- Requirements Breakdown -->
          <section class="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-semibold text-slate-900">Đánh giá từng tiêu chí nhiệm vụ</h2>
              <span class="text-xs text-slate-500 tabular-nums">{{ passCount() }}/{{ ev.requirements.length }} đạt</span>
            </div>

            <div class="divide-y divide-slate-100">
              @for (req of ev.requirements; track req.requirementId) {
                <div class="py-3.5 first:pt-1 last:pb-1 space-y-2">
                  <div class="flex items-start justify-between gap-3">
                    <div class="flex items-start gap-2.5">
                      @if (req.status === 'PASS') {
                        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" class="text-emerald-600 shrink-0 mt-0.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      } @else {
                        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" class="text-rose-600 shrink-0 mt-0.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      }
                      <div class="space-y-0.5">
                        <div class="text-sm font-medium text-slate-900">{{ req.description }}</div>
                        <div class="text-xs text-slate-600 leading-relaxed">{{ req.reason }}</div>
                      </div>
                    </div>

                    <div class="flex items-center gap-1.5 shrink-0">
                      @if (req.isMandatory) {
                        <span class="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          Bắt buộc
                        </span>
                      }
                      <span
                        class="text-[11px] font-semibold px-2 py-0.5 rounded"
                        [ngClass]="req.status === 'PASS' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'"
                      >
                        {{ req.status === 'PASS' ? 'Đạt' : 'Chưa đạt' }}
                      </span>
                    </div>
                  </div>

                  @if (req.evidence) {
                    <div class="ml-7 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/70 text-xs text-slate-700">
                      <span class="font-medium text-slate-500">Lời nói ghi nhận:</span> "{{ req.evidence }}"
                    </div>
                  }
                </div>
              }
            </div>
          </section>

          <!-- Chunks Grid -->
          <section class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-emerald-600"></span>
                  <h3 class="text-sm font-semibold text-slate-900">Cụm từ áp dụng tốt</h3>
                </div>
                <span class="text-xs text-slate-400 tabular-nums">{{ ev.chunksUsedWell.length }}</span>
              </div>

              @if (ev.chunksUsedWell.length > 0) {
                <div class="divide-y divide-slate-100">
                  @for (c of ev.chunksUsedWell; track c.chunkId) {
                    <div class="py-2.5 first:pt-0 last:pb-0 space-y-1">
                      <div class="text-sm font-medium text-slate-900">"{{ c.text }}"</div>
                      @if (c.matchedUtterance) {
                        <div class="text-xs text-slate-600">
                          Bạn đã nói: <span class="text-emerald-700">"{{ c.matchedUtterance }}"</span>
                        </div>
                      }
                      <div class="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{{ c.functionTag }}</span>
                        <span class="font-medium text-emerald-700">{{ c.matchType }}</span>
                      </div>
                    </div>
                  }
                </div>
              } @else {
                <p class="text-xs text-slate-400">Chưa ghi nhận cụm từ mục tiêu nào trong lượt nói vừa qua.</p>
              }
            </div>

            <div class="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-amber-600"></span>
                  <h3 class="text-sm font-semibold text-slate-900">Cụm từ cần luyện thêm</h3>
                </div>
                <span class="text-xs text-slate-400 tabular-nums">{{ ev.chunksToImprove.length }}</span>
              </div>

              @if (ev.chunksToImprove.length > 0) {
                <div class="divide-y divide-slate-100">
                  @for (c of ev.chunksToImprove; track c.chunkId) {
                    <div class="py-2.5 first:pt-0 last:pb-0 space-y-1">
                      <div class="text-sm font-medium text-slate-900">"{{ c.text }}"</div>
                      @if (c.meaningVi) {
                        <div class="text-xs text-slate-600">{{ c.meaningVi }}</div>
                      }
                      <div class="text-xs text-amber-800 bg-amber-50/70 border border-amber-200/70 rounded-lg px-2.5 py-1.5 mt-1">
                        {{ c.reason }}
                      </div>
                    </div>
                  }
                </div>
              } @else {
                <p class="text-xs text-emerald-700">Bạn đã vận dụng đầy đủ các cụm từ trọng tâm của bài.</p>
              }
            </div>
          </section>

          <!-- Strengths & Improvements -->
          <section class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h3 class="text-sm font-semibold text-slate-900">Điểm làm tốt</h3>
              @if (ev.strengths.length > 0) {
                <ul class="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  @for (s of ev.strengths; track s) {
                    <li class="flex items-start gap-2">
                      <span class="text-emerald-600 font-semibold mt-0.5">·</span>
                      <span>{{ s }}</span>
                    </li>
                  }
                </ul>
              } @else {
                <p class="text-xs text-slate-400">Chưa có ghi nhận chi tiết.</p>
              }
            </div>

            <div class="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h3 class="text-sm font-semibold text-slate-900">Gợi ý cải thiện</h3>
              @if (ev.improvements.length > 0) {
                <ul class="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  @for (imp of ev.improvements; track imp) {
                    <li class="flex items-start gap-2">
                      <span class="text-amber-600 font-semibold mt-0.5">·</span>
                      <span>{{ imp }}</span>
                    </li>
                  }
                </ul>
              } @else {
                <p class="text-xs text-slate-400">Chưa có đề xuất chỉnh sửa thêm.</p>
              }
            </div>
          </section>

          @if (ev.nextPractice) {
            <section class="bg-white border border-slate-200 border-l-4 border-l-blue-600 rounded-2xl p-5 space-y-1">
              <div class="text-xs font-semibold uppercase tracking-wider text-blue-700">Bước tiếp theo</div>
              <p class="text-sm font-medium text-slate-900">{{ ev.nextPractice }}</p>
            </section>
          }

          <!-- Action Bar -->
          <footer class="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              class="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition cursor-pointer"
              (click)="goLibrary()"
            >
              Về thư viện tình huống
            </button>
            <button
              type="button"
              class="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer"
              (click)="retryScenario(ev.scenarioId)"
            >
              Luyện lại tình huống
            </button>
          </footer>
        }
      }
    </div>
  `,
})
export class ScenarioResultComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly scenarioService = inject(ScenarioService);
  private readonly destroyRef = inject(DestroyRef);
  private evaluationRequest?: Subscription;
  private sessionId: string | null = null;
  readonly appState = inject(AppStateService);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly evaluation = signal<RoleplayEvaluationResponse | null>(null);

  readonly passCount = computed(() => {
    const ev = this.evaluation();
    if (!ev || !ev.requirements) return 0;
    return ev.requirements.filter((r) => r.status === 'PASS').length;
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(
      map(params => params.get('id')),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((id) => {
      this.sessionId = id;
      this.loadEvaluation();
    });
  }

  loadEvaluation(): void {
    this.evaluationRequest?.unsubscribe();
    this.evaluation.set(null);
    this.errorMessage.set(null);
    const sessionId = this.sessionId;
    if (!sessionId) {
      this.errorMessage.set('Không tìm thấy thông tin phiên roleplay.');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.evaluationRequest = this.scenarioService.getRoleplayEvaluation(sessionId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (res) => {
        this.evaluation.set(res);
        this.isLoading.set(false);
        this.appState.requestGamificationRefresh();
      },
      error: (err) => {
        this.errorMessage.set(err.status === 404
          ? 'Không tìm thấy kết quả của buổi học này.'
          : 'Không thể tải kết quả đánh giá nhiệm vụ.');
        this.isLoading.set(false);
      },
    });
  }

  goLibrary(): void {
    this.router.navigate(['/scenarios']);
  }

  retryScenario(scenarioId: string): void {
    this.router.navigate(['/scenarios', scenarioId]);
  }
}
