import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Subscription, combineLatest, distinctUntilChanged, interval, map, takeUntil } from 'rxjs';
import { AppStateService } from '../../core/services/app-state.service';
import { CoachService, SessionFeedback, CoachSession } from '../../core/services/coach.service';
import { GamificationService } from '../../core/services/gamification.service';
import { SkillRadarChartComponent } from '../../shared/components/skill-radar-chart.component';

interface SkillDisplay {
  name: string;
  label: string;
  score: number | null;
  color: string;
  isReference: boolean;
  naReason?: string | null;
}

@Component({
  selector: 'app-ai-coach-report',
  standalone: true,
  imports: [CommonModule, SkillRadarChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      <!-- Top Header & Breadcrumb -->
      <header class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="space-y-1.5">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition cursor-pointer"
            (click)="navigateCoach()"
          >
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            <span>AI Coach</span>
          </button>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">Báo cáo sau phiên luyện nói</h1>
          <p class="text-xs sm:text-sm text-slate-500">
            {{ topicTitle() }} · Trình độ {{ sessionLevel() }} · Thời lượng {{ sessionDuration() }}s · Thời gian nói {{ spokenDuration() }}s
          </p>
        </div>
      </header>

      @if (isLoading()) {
        <section class="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <div class="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p class="text-sm font-semibold text-slate-800">Đang tải kết quả đánh giá...</p>
          <p class="text-xs text-slate-500">Hệ thống đang tổng hợp chi tiết 5 kỹ năng từ phiên hội thoại.</p>
        </section>
      } @else if (feedbackStatus() === 'EMPTY') {
        <section class="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
          <p class="text-base font-semibold text-slate-900">Không tìm thấy báo cáo cho phiên này</p>
          <p class="text-sm text-slate-500 max-w-md mx-auto">
            Phiên hội thoại có thể chưa kết thúc hoặc chưa có dữ liệu phản hồi.
          </p>
          <div class="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              class="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition cursor-pointer"
              (click)="navigateDashboard()"
            >
              Về Tổng quan
            </button>
            <button
              type="button"
              class="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer"
              (click)="navigateCoach()"
            >
              Bắt đầu phiên nói mới
            </button>
          </div>
        </section>
      } @else if (feedbackStatus() === 'PENDING') {
        <section class="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <div class="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <h2 class="text-base font-semibold text-slate-900">Đang phân tích bài nói của bạn</h2>
          <p class="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Hệ thống đang tổng hợp từ vựng, ngữ pháp và độ lưu loát. Trang sẽ tự động cập nhật sau giây lát.
          </p>
        </section>
      } @else if (feedbackStatus() === 'INSUFFICIENT_DATA') {
        <section class="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div class="space-y-1.5">
            <span class="inline-block px-2.5 py-0.5 text-xs font-medium rounded-md bg-amber-50 text-amber-800 border border-amber-200">
              Chưa đủ dữ liệu
            </span>
            <h2 class="text-lg font-semibold text-slate-900">Chưa thể chấm điểm phiên hội thoại này</h2>
            <p class="text-sm text-slate-600 leading-relaxed">
              {{ errorMessage() || 'Thời lượng nói hoặc số lượt hội thoại chưa đủ để đánh giá chính xác 5 tiêu chí. Bạn cần nói tối thiểu vài câu trọn vẹn để hệ thống phân tích.' }}
            </p>
          </div>

          <div class="bg-slate-50 border border-slate-200/80 rounded-xl divide-y divide-slate-200/70">
            @for (s of skillsList(); track s.name) {
              <div class="px-4 py-2.5 flex items-center justify-between text-xs">
                <span class="font-medium text-slate-700">{{ s.label }}</span>
                <span class="font-medium text-slate-400">N/A · Chưa đủ dữ liệu</span>
              </div>
            }
          </div>

          <div>
            <button
              type="button"
              class="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer"
              (click)="navigateCoach()"
            >
              Bắt đầu phiên nói mới
            </button>
          </div>
        </section>
      } @else if (feedbackStatus() === 'FAILED') {
        <section class="bg-white border border-rose-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div class="space-y-1">
            <span class="inline-block px-2.5 py-0.5 text-xs font-medium rounded-md bg-rose-50 text-rose-700 border border-rose-200">
              Quá trình phân tích gián đoạn
            </span>
            <h2 class="text-lg font-semibold text-slate-900">Chưa thể hoàn tất đánh giá</h2>
            <p class="text-sm text-slate-600">
              {{ errorMessage() || 'Kết nối phân tích tạm thời bị gián đoạn. Dữ liệu hội thoại của bạn vẫn được giữ an toàn.' }}
            </p>
          </div>
          <div class="flex flex-wrap gap-3 pt-1">
            @if (isRetryable()) {
              <button
                type="button"
                class="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition cursor-pointer disabled:opacity-50"
                [disabled]="isRetrying()"
                (click)="onRetryFeedback()"
              >
                {{ isRetrying() ? 'Đang thử lại...' : 'Thử chấm lại' }}
              </button>
            }
            <button
              type="button"
              class="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition cursor-pointer"
              (click)="navigateCoach()"
            >
              Quay lại AI Coach
            </button>
          </div>
        </section>
      } @else {
        <!-- Bento Overview Row -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Điểm giao tiếp tổng thể
                </span>
                @if (isPartial()) {
                  <span class="px-2 py-0.5 text-[11px] font-medium rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                    Đánh giá từng phần
                  </span>
                } @else {
                  <span class="px-2 py-0.5 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Hoàn tất
                  </span>
                }
              </div>

              <div class="flex items-baseline gap-1.5 mb-4">
                <span class="text-5xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {{ overallScore() !== null ? overallScore() : 'N/A' }}
                </span>
                @if (overallScore() !== null) {
                  <span class="text-lg font-medium text-slate-400">/100</span>
                }
              </div>

              <div class="h-2 w-full rounded-full bg-slate-100 overflow-hidden mb-3">
                <div
                  class="h-full rounded-full bg-blue-600 transition-all duration-500"
                  [style.width.%]="overallScore() ?? 0"
                ></div>
              </div>
              <p class="text-xs text-slate-500 leading-relaxed">
                Tổng hợp từ 5 chỉ số: Phát âm, Độ lưu loát, Từ vựng, Ngữ pháp và Tương tác hội thoại.
              </p>
            </div>

            <div class="grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 mt-5">
              <div>
                <div class="text-[11px] text-slate-400">Chủ đề</div>
                <div class="text-xs font-semibold text-slate-800 truncate mt-0.5">{{ topicTitle() }}</div>
              </div>
              <div>
                <div class="text-[11px] text-slate-400">Thời lượng</div>
                <div class="text-xs font-semibold text-slate-800 tabular-nums mt-0.5">{{ sessionDuration() }}s</div>
              </div>
              <div>
                <div class="text-[11px] text-slate-400">Thời gian nói</div>
                <div class="text-xs font-semibold text-slate-800 tabular-nums mt-0.5">{{ spokenDuration() }}s</div>
              </div>
            </div>
          </div>

          <div class="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col items-center justify-center">
            <div class="w-full flex items-center justify-between mb-2">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Hồ sơ 5 kỹ năng</span>
              <span class="text-[11px] text-slate-400">Thang 0–100</span>
            </div>
            <app-skill-radar-chart [scores]="radarScores()" [size]="200" />
          </div>
        </section>

        <!-- 5-Skill Breakdown -->
        <section class="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Chi tiết từng tiêu chí</h2>
            <span class="text-xs text-slate-400">Dữ liệu phiên hiện tại</span>
          </div>

          <div class="divide-y divide-slate-100">
            @for (s of skillsList(); track s.name) {
              <div class="py-3.5 first:pt-1 last:pb-1 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-medium text-slate-800">{{ s.label }}</span>
                    @if (s.isReference) {
                      <span
                        class="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200"
                        title="Chỉ số tham khảo từ nhận dạng giọng nói"
                      >
                        Tham khảo
                      </span>
                    }
                  </div>
                  @if (s.score !== null) {
                    <span class="text-sm font-semibold text-slate-900 tabular-nums">
                      {{ s.score }}<span class="text-xs font-normal text-slate-400">/100</span>
                    </span>
                  } @else {
                    <span class="text-xs font-medium text-slate-400" [title]="s.naReason || 'Chưa đủ dữ liệu'">
                      N/A ({{ s.naReason || 'Chưa đủ dữ liệu' }})
                    </span>
                  }
                </div>

                <div class="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  @if (s.score !== null) {
                    <div
                      class="h-full rounded-full transition-all duration-500"
                      [style.width.%]="s.score"
                      [style.background]="s.score >= 75 ? '#059669' : s.score >= 55 ? '#2563EB' : '#D97706'"
                    ></div>
                  }
                </div>
              </div>
            }
          </div>
        </section>

        <!-- Grammar Corrections -->
        @if (grammarErrors().length > 0) {
          <section class="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-semibold text-slate-900">Điểm ngữ pháp cần lưu ý</h2>
              <span class="text-xs font-medium text-slate-500 tabular-nums">{{ grammarErrors().length }} mẫu câu</span>
            </div>
            <div class="divide-y divide-slate-100">
              @for (ge of grammarErrors(); track $index) {
                <div class="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                    <span class="line-through text-rose-600">{{ ge.original }}</span>
                    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" class="text-slate-400 shrink-0">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
                    </svg>
                    <span class="font-medium text-emerald-700">{{ ge.correction }}</span>
                  </div>
                  <p class="text-xs text-slate-600 leading-relaxed">{{ ge.explanationVi }}</p>
                </div>
              }
            </div>
          </section>
        }

        <!-- Strengths & Improvements -->
        <section class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-600"></span>
              <h3 class="text-sm font-semibold text-slate-900">Điểm làm tốt</h3>
            </div>
            @if (strengths().length > 0) {
              <ul class="space-y-2.5">
                @for (str of strengths(); track str) {
                  <li class="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" class="text-emerald-600 shrink-0 mt-0.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>{{ str }}</span>
                  </li>
                }
              </ul>
            } @else {
              <p class="text-xs text-slate-400">Chưa có ghi nhận chi tiết cho phiên này.</p>
            }
          </div>

          <div class="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-amber-600"></span>
              <h3 class="text-sm font-semibold text-slate-900">Ưu tiên cải thiện</h3>
            </div>
            @if (improvements().length > 0) {
              <ul class="space-y-2.5">
                @for (imp of improvements(); track imp) {
                  <li class="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" class="text-amber-600 shrink-0 mt-0.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
                    </svg>
                    <span>{{ imp }}</span>
                  </li>
                }
              </ul>
            } @else {
              <p class="text-xs text-slate-400">Chưa có đề xuất chỉnh sửa cho phiên này.</p>
            }
          </div>
        </section>

        <!-- Next Practice -->
        @if (nextPractice(); as np) {
          <section class="bg-white border border-slate-200 border-l-4 border-l-blue-600 rounded-2xl p-5 space-y-1">
            <div class="text-xs font-semibold uppercase tracking-wider text-blue-700">Đề xuất buổi luyện tiếp theo</div>
            <p class="text-sm font-medium text-slate-900">{{ np }}</p>
          </section>
        }

        <!-- Actions -->
        <footer class="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            class="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition cursor-pointer"
            (click)="navigateDashboard()"
          >
            Về Tổng quan
          </button>
          <button
            type="button"
            class="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer"
            (click)="navigateCoach()"
          >
            Luyện nói chủ đề mới
          </button>
        </footer>
      }
    </main>
  `,
})
export class AiCoachReportComponent implements OnInit, OnDestroy {
  readonly appState = inject(AppStateService);
  private readonly coachService = inject(CoachService);
  private readonly gamificationService = inject(GamificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly sessionId = signal<string | null>(null);
  readonly sessionData = signal<CoachSession | null>(null);
  readonly feedback = signal<SessionFeedback | null>(null);
  readonly isRetrying = signal<boolean>(false);
  readonly isLoading = signal<boolean>(true);
  readonly reportUnavailable = signal(false);

  private pollSub: Subscription | null = null;
  private pollCount = 0;
  private readonly reportChanged = new Subject<void>();
  private routeSub?: Subscription;

  readonly feedbackStatus = computed(() => {
    if (this.reportUnavailable()) return 'EMPTY';
    const fb = this.feedback();
    if (!fb) {
      return this.isLoading() ? 'PENDING' : 'EMPTY';
    }
    return fb.status;
  });

  readonly overallScore = computed(() => this.feedback()?.overallScore ?? null);
  readonly isPartial = computed(() => this.feedback()?.partial ?? false);
  readonly isRetryable = computed(() => this.feedback()?.retryable ?? false);
  readonly errorMessage = computed(() => this.feedback()?.errorMessage ?? null);
  readonly strengths = computed(() => this.feedback()?.strengths ?? []);
  readonly improvements = computed(() => this.feedback()?.improvements ?? []);
  readonly nextPractice = computed(() => this.feedback()?.nextPractice ?? null);
  readonly formulaVersion = computed(() => this.feedback()?.formulaVersion ?? '2.0.0');

  readonly radarScores = computed<Record<string, number | null>>(() => {
    const out: Record<string, number | null> = {};
    for (const s of this.skillsList()) {
      out[s.name] = s.score;
    }
    return out;
  });

  readonly grammarErrors = computed(() => {
    const grammarSkill = this.feedback()?.skills?.find((s) => s.skillName === 'grammar');
    const errs = grammarSkill?.components?.['grammarErrors'];
    if (!Array.isArray(errs)) return [];
    return errs as { original: string; correction: string; explanationVi: string }[];
  });

  readonly topicTitle = computed(() => {
    return (
      this.sessionData()?.topic?.title ||
      'Luyện nói tự do cùng Alex'
    );
  });

  readonly sessionDuration = computed(() => {
    return Math.round(this.sessionData()?.durationSeconds ?? 0);
  });

  readonly spokenDuration = computed(() => {
    return Math.round(this.sessionData()?.spokenSeconds ?? 0);
  });

  readonly sessionLevel = computed(() => {
    return this.sessionData()?.level || 'A1';
  });

  readonly skillsList = computed<SkillDisplay[]>(() => {
    const defaultColorMap: Record<string, string> = {
      pronunciation: '#0284C7',
      fluency: '#2563EB',
      vocabulary: '#059669',
      grammar: '#7C3AED',
      interaction: '#EA580C',
    };

    const defaultLabels: Record<string, string> = {
      pronunciation: 'Phát âm (Pronunciation)',
      fluency: 'Độ lưu loát (Fluency)',
      vocabulary: 'Từ vựng (Vocabulary)',
      grammar: 'Ngữ pháp (Grammar)',
      interaction: 'Tương tác & Phản xạ (Interaction)',
    };

    const fb = this.feedback();
    if (!fb || !fb.skills || fb.skills.length === 0) {
      return Object.keys(defaultLabels).map((key) => ({
        name: key,
        label: defaultLabels[key],
        score: null,
        color: defaultColorMap[key] || '#2563EB',
        isReference: key === 'pronunciation',
        naReason: 'SESSION_INSUFFICIENT_DATA',
      }));
    }

    return fb.skills.map((s) => ({
      name: s.skillName,
      label: s.label || defaultLabels[s.skillName] || s.skillName,
      score: s.score,
      color: defaultColorMap[s.skillName] || '#2563EB',
      isReference: s.isReference,
      naReason: s.naReason,
    }));
  });

  ngOnInit(): void {
    this.routeSub = combineLatest([this.route.paramMap, this.route.queryParamMap]).pipe(
      map(([params, query]) => params.get('id') ?? query.get('sessionId')),
      distinctUntilChanged(),
    ).subscribe((id) => {
      this.reportChanged.next();
      this.stopPolling();
      this.sessionId.set(id);
      this.sessionData.set(null);
      this.feedback.set(null);
      this.reportUnavailable.set(false);
      this.isRetrying.set(false);
      this.isLoading.set(id !== null);
      if (id) {
        this.loadSessionInfo(id);
      } else {
        this.gamificationService.getProgressHistory(null, 1, 'COACH').pipe(
          takeUntil(this.reportChanged),
        ).subscribe({
          next: ({items}) => {
            const latest = items.at(0);
            if (latest) {
              this.sessionId.set(latest.id);
              this.isLoading.set(true);
              this.loadSessionInfo(latest.id);
            }
          },
          error: () => this.reportUnavailable.set(true),
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.reportChanged.next();
    this.reportChanged.complete();
    this.stopPolling();
  }

  private loadSessionInfo(sessionId: string): void {
    this.coachService.getSession(sessionId).pipe(takeUntil(this.reportChanged)).subscribe({
      next: (sess) => {
        this.sessionData.set(sess);
        this.loadFeedback(sessionId);
      },
      error: () => {
        this.reportUnavailable.set(true);
        this.isLoading.set(false);
      },
    });
  }

  loadFeedback(sessionId: string): void {
    this.stopPolling();
    this.isLoading.set(true);

    this.coachService.getFeedback(sessionId).pipe(takeUntil(this.reportChanged)).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.feedback.set(res);

        if (res.status === 'PENDING') {
          this.startPolling(sessionId);
        } else if (res.status === 'FEEDBACK_READY') {
          this.syncGamificationAfterSession();
        }
      },
      error: (err) => {
        this.feedback.set(null);
        if (err.status === 404) {
          this.sessionData.set(null);
          this.reportUnavailable.set(true);
        }
        this.isLoading.set(false);
        console.error('Error fetching feedback:', err);
      },
    });
  }

  private startPolling(sessionId: string): void {
    this.stopPolling();
    this.pollCount = 0;

    this.pollSub = interval(2000).subscribe(() => {
      this.pollCount++;
      if (this.pollCount > 30) {
        this.stopPolling();
        return;
      }

      this.coachService.getFeedback(sessionId).pipe(takeUntil(this.reportChanged)).subscribe({
        next: (res) => {
          this.feedback.set(res);
          if (res.status !== 'PENDING') {
            this.stopPolling();
            if (res.status === 'FEEDBACK_READY') {
              this.syncGamificationAfterSession();
            }
          }
        },
        error: (err) => {
          if (err.status === 404) {
            this.stopPolling();
            this.feedback.set(null);
            this.sessionData.set(null);
            this.reportUnavailable.set(true);
          }
          console.warn('Poll feedback error:', err);
        },
      });
    });
  }

  private stopPolling(): void {
    if (this.pollSub) {
      this.pollSub.unsubscribe();
      this.pollSub = null;
    }
  }

  onRetryFeedback(): void {
    const id = this.sessionId();
    if (!id || this.isRetrying()) return;

    this.isRetrying.set(true);
    this.coachService.retryFeedback(id).pipe(takeUntil(this.reportChanged)).subscribe({
      next: (res) => {
        this.isRetrying.set(false);
        this.feedback.set(res);
        this.startPolling(id);
      },
      error: (err) => {
        this.isRetrying.set(false);
        console.error('Retry feedback failed:', err);
      },
    });
  }

  private syncGamificationAfterSession(): void {
    this.appState.requestGamificationRefresh();
    this.gamificationService.getGamificationSummary().subscribe({
      next: (summary) => {
        const xp = summary.totalXp ?? summary.xp ?? 0;
        const streak = summary.currentStreak ?? 0;
        const level = summary.currentLevel ?? summary.level ?? 'A1';
        this.appState.updateGamification(xp, streak, level);
      },
      error: (err) => console.warn('Could not sync gamification after session:', err),
    });
  }

  navigateCoach(): void {
    void this.router.navigate(['/ai-coach']);
  }

  navigateDashboard(): void {
    void this.router.navigate(['/dashboard']);
  }
}
