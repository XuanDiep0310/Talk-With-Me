import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { formatDDMMYYYY } from '../../core/utils/date.utils';
import { AppStateService } from '../../core/services/app-state.service';
import { AuthService } from '../../core/services/auth.service';
import { CoachService, SessionFeedback } from '../../core/services/coach.service';
import { GamificationService } from '../../core/services/gamification.service';
import {
  ProgressSummaryResponse,
  ProgressSkillItem,
  ProgressHistoryItem,
  GamificationSummaryResponse,
  LearnerModelResponse,
  AdaptiveRecommendationItem,
} from '../../core/models/gamification.models';

export interface MilestoneItem {
  id: number;
  title: string;
  description: string;
  type: 'COACH' | 'SCENARIO' | 'CHALLENGE';
}

export interface StageItem {
  level: string;
  name: string;
  description: string;
  minScore: number;
  milestones: MilestoneItem[];
}

interface SkillPractice {
  measurement: string;
  exercise: string;
  example: string;
  route: '/ai-coach' | '/scenarios';
  action: string;
}

const SKILL_PRACTICE: Readonly<Record<string, SkillPractice | undefined>> = {
  pronunciation: {
    measurement: 'Độ chính xác của âm và ngữ điệu trong các lượt nói đã chấm. Điểm mang tính tham khảo.',
    exercise: 'Nghe mẫu, đọc lại một cụm ngắn rồi so bản thu. Chọn một âm để luyện trong cả câu.',
    example: 'I work with a small team.',
    route: '/scenarios',
    action: 'Luyện đọc theo mẫu',
  },
  fluency: {
    measurement: 'Độ trôi chảy, khoảng ngừng, từ đệm và khả năng duy trì mạch nói.',
    exercise: 'Kể về một việc đã làm trong 30 giây. Ngắt nhẹ giữa các ý rồi tiếp tục, kể cả khi cần tìm từ.',
    example: 'First, I … Then, I … In the end, I …',
    route: '/ai-coach',
    action: 'Luyện nói liền mạch',
  },
  vocabulary: {
    measurement: 'Độ đa dạng của từ và mức độ phù hợp của cách dùng từ với ngữ cảnh.',
    exercise: 'Chọn hai cụm trong một tình huống và dùng mỗi cụm trong một câu về bản thân.',
    example: 'Could I have …? / I’d prefer …',
    route: '/scenarios',
    action: 'Luyện cụm từ theo tình huống',
  },
  grammar: {
    measurement: 'Độ chính xác và phạm vi cấu trúc câu trong phần lời nói đã được nhận diện.',
    exercise: 'Kể một việc đã xảy ra bằng hai câu ở thì quá khứ. Đọc báo cáo sau buổi để xem câu nào cần sửa.',
    example: 'I took the bus because it was raining.',
    route: '/ai-coach',
    action: 'Luyện đặt câu với Coach',
  },
  interaction: {
    measurement: 'Mức độ bám câu hỏi, sự mạch lạc của câu trả lời và thời gian bắt đầu phản hồi.',
    exercise: 'Trả lời đúng ý, thêm một chi tiết và đặt lại một câu hỏi liên quan để chuyển lượt.',
    example: 'I usually walk to work. How about you?',
    route: '/ai-coach',
    action: 'Luyện trao đổi hai chiều',
  },
};

const SESSION_SIGNALS: Readonly<Record<string, Readonly<Record<string, string>> | undefined>> = {
  fluency: {
    speech_continuity: 'Giữ mạch nói',
    pause_score: 'Điểm khoảng ngừng',
    filler_word_score: 'Điểm từ đệm',
  },
  vocabulary: { vocabulary_diversity: 'Độ đa dạng từ vựng' },
  interaction: { gemini_coherence: 'Mạch lạc', gemini_interaction: 'Bám sát hội thoại' },
};

@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
      min-height: 100%;
      --diagnostic-muted: #f8fafc;
      --diagnostic-track: #f1f5f9;
      --diagnostic-accent: #1e40af;
      --diagnostic-negative: #be123c;
      --diagnostic-selected: #eff6ff;
    }

    :host-context(.theme-dark) {
      background-color: var(--bg-app);
      --diagnostic-muted: #172234;
      --diagnostic-track: #334155;
      --diagnostic-accent: #93c5fd;
      --diagnostic-negative: #fda4af;
      --diagnostic-selected: #1e3a5f;
    }
  `],
  template: `
    <div class="p-4 sm:p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <!-- Top Header & Segmented Tabs -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div class="space-y-1">
          <h1 class="text-2xl font-bold tracking-tight text-[var(--text-main)]">Chẩn đoán kỹ năng & Lộ trình</h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">
            Theo dõi năng lực giao tiếp qua từng phiên học và các điểm cần tập trung cải thiện.
          </p>
        </div>

        <nav class="inline-flex max-w-full flex-wrap gap-1 p-1 bg-[var(--diagnostic-muted)] border border-[var(--border-card)] rounded-xl self-start sm:self-auto" aria-label="Chế độ xem tiến độ">
          <button
            type="button"
            (click)="tab.set('skills')"
            [attr.aria-pressed]="tab() === 'skills'"
            class="min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
            [ngClass]="tab() === 'skills' ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
          >
            Chẩn đoán kỹ năng
          </button>
          <button
            type="button"
            (click)="tab.set('history')"
            [attr.aria-pressed]="tab() === 'history'"
            class="min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
            [ngClass]="tab() === 'history' ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
          >
            Lịch sử buổi học
          </button>
          <button
            type="button"
            (click)="tab.set('roadmap')"
            [attr.aria-pressed]="tab() === 'roadmap'"
            class="min-h-11 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
            [ngClass]="tab() === 'roadmap' ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'"
          >
            Lộ trình CEFR
          </button>
        </nav>
      </div>

      @if (tab() !== 'skills') {
        <section class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          @for (m of metrics(); track m.label) {
            <div class="bg-white border border-slate-200 rounded-xl p-4">
              <div class="text-xs text-slate-500">{{ m.label }}</div>
              <div class="text-xl font-bold text-slate-900 tabular-nums mt-1">{{ m.val }}</div>
            </div>
          }
        </section>
      }

      @if (tab() === 'skills') {
        @if (skillsState() === 'loading') {
          <section class="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]" role="status">
            Đang tải kết quả luyện nói…
          </section>
        } @else if (skillsState() === 'error') {
          <section class="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 flex flex-wrap items-center justify-between gap-4">
            <p class="text-sm text-[var(--text-main)]" role="status">Chưa tải được điểm kỹ năng.</p>
            <button type="button" (click)="loadSkills()" class="min-h-11 rounded-lg border border-blue-200 px-4 text-sm font-semibold text-[var(--diagnostic-accent)] hover:bg-[var(--diagnostic-selected)]">
              Thử lại
            </button>
          </section>
        } @else if (!hasDiagnosticData()) {
          <section class="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 sm:p-8">
            <h2 class="text-lg font-bold text-[var(--text-main)]">Chưa có điểm kỹ năng</h2>
            <p class="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
              Hoàn thành một buổi nói với AI Coach để xem điểm từng kỹ năng và chọn nội dung nên luyện tiếp.
            </p>
            <a routerLink="/ai-coach" class="mt-4 inline-flex min-h-11 items-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800">
              Bắt đầu với AI Coach
            </a>
          </section>
        } @else {
          <section aria-labelledby="next-practice-title" class="grid gap-5 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div class="rounded-2xl border border-[var(--border-card)] bg-slate-900 p-6 text-white sm:p-7">
              @if (focusSkill(); as focus) {
                <p class="text-sm font-semibold text-sky-300">Ưu tiên buổi tới</p>
                <h2 id="next-practice-title" class="mt-2 text-2xl font-bold tracking-tight">{{ focus.label }}</h2>
                <p class="mt-3 max-w-md text-sm leading-relaxed text-slate-200">{{ focusReason() }}</p>
                @if (focusRecommendation(); as rec) {
                  <a
                    [routerLink]="rec.kind === 'SCENARIO' ? ['/scenarios', rec.targetId] : ['/ai-coach']"
                    [queryParams]="rec.kind === 'COACH' ? { topic: rec.targetId } : null"
                    class="mt-5 inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl bg-white px-4 py-2 text-left text-sm font-semibold text-slate-900 hover:bg-sky-100"
                  >
                    <span>{{ rec.title }}</span><span aria-hidden="true">→</span>
                  </a>
                } @else {
                  @if (practiceBySkill[focus.skill]; as practice) {
                    <a [routerLink]="practice.route" class="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-sky-100">
                      {{ practice.action }} <span aria-hidden="true">→</span>
                    </a>
                  }
                }
              } @else {
                <h2 id="next-practice-title" class="text-xl font-bold">Luyện nói thêm để có gợi ý</h2>
                <p class="mt-2 text-sm leading-relaxed text-slate-200">Khi có thêm kết quả, bạn sẽ thấy kỹ năng nên ưu tiên ở đây.</p>
              }
            </div>

            <div class="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 sm:p-7">
              <h2 class="font-bold text-[var(--text-main)]">Kết quả gần đây</h2>
              <div class="mt-4 grid grid-cols-2 gap-3 sm:gap-5">
                <div class="min-w-0">
                  <p class="text-sm text-[var(--text-muted)]">Điểm giao tiếp</p>
                  <p class="mt-1 text-2xl font-bold tabular-nums text-[var(--text-main)]">
                    {{ summaryData()?.overallScore ?? '—' }}@if ((summaryData()?.overallScore ?? null) !== null) {<span class="text-sm font-normal text-[var(--text-muted)]"> / 100</span>}
                  </p>
                </div>
                <div class="min-w-0 border-l border-[var(--border-card)] pl-3 sm:pl-5">
                  <p class="text-sm text-[var(--text-muted)]">Buổi có điểm tổng</p>
                  <p class="mt-1 text-2xl font-bold tabular-nums text-[var(--text-main)]">{{ summaryData()?.completedSessions ?? '—' }}</p>
                </div>
              </div>
              <p class="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">Điểm giao tiếp là trung bình tối đa 5 buổi gần nhất có điểm tổng.</p>
              @if (learnerModel(); as lm) {
                @if (lm.sessionCount > 0 || lm.scriptedCount > 0 || lm.unscriptedCount > 0) {
                  <details class="mt-4 border-t border-[var(--border-card)] pt-3 text-sm">
                    <summary class="min-h-11 cursor-pointer font-semibold text-[var(--text-main)]">
                      Ước lượng CEFR <span class="ml-1 text-[var(--diagnostic-accent)]">{{ lm.estimatedCefr }}</span>
                    </summary>
                    <p class="mt-1 leading-relaxed text-[var(--text-muted)]">{{ lm.explanationVi }}</p>
                    <p class="mt-2 text-xs text-[var(--text-muted)]">
                      @switch (lm.confidence) {
                        @case ('HIGH') { Độ tin cậy cao }
                        @case ('MEDIUM') { Độ tin cậy vừa }
                        @default { Dữ liệu ban đầu }
                      }
                      · {{ lm.sessionCount }} buổi đánh giá
                    </p>
                  </details>
                }
              }
            </div>
          </section>

          <section aria-labelledby="skill-details-title" class="space-y-3">
            <div>
              <h2 id="skill-details-title" class="text-lg font-bold text-[var(--text-main)]">Chi tiết kỹ năng</h2>
              <p class="mt-1 text-sm text-[var(--text-muted)]">Chọn kỹ năng để xem số liệu và bài tập gợi ý.</p>
            </div>
            <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
              <div class="overflow-hidden rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)]">
                @for (s of skills(); track s.skill) {
                  <button
                    type="button"
                    class="relative grid w-full min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-[var(--border-card)] px-4 py-3 text-left last:border-b-0 hover:bg-[var(--diagnostic-muted)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--diagnostic-accent)]"
                    [ngClass]="s.skill === selectedSkill()?.skill ? 'bg-[var(--diagnostic-selected)] border-l-4 border-l-blue-700' : 'border-l-4 border-l-transparent'"
                    [attr.aria-pressed]="s.skill === selectedSkill()?.skill"
                    aria-controls="skill-evidence"
                    (click)="selectedSkillKey.set(s.skill)"
                  >
                    <span class="min-w-0">
                      <span class="block text-sm font-semibold text-[var(--text-main)]">{{ s.label }}</span>
                      <span class="mt-1 block text-xs text-[var(--text-muted)]">
                        @if ((s.current ?? null) !== null) { {{ s.statusLabel }} }
                        @else if ((learnerModel()?.rawDimensions?.[s.skill] ?? null) !== null) { Ước lượng dài hạn }
                        @else { Chưa đo được }
                        @if (s.skill === 'pronunciation') { · Tham khảo }
                      </span>
                    </span>
                    <span class="text-sm font-bold tabular-nums text-[var(--text-main)]">
                      {{ s.current ?? learnerModel()?.rawDimensions?.[s.skill] ?? '—' }}
                      <span class="pl-1 font-normal text-[var(--text-muted)]" aria-hidden="true">›</span>
                    </span>
                  </button>
                }
              </div>

              @if (selectedSkill(); as s) {
                <article id="skill-evidence" class="min-w-0 overflow-hidden rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)]" aria-labelledby="selected-skill-title">
                  <div class="space-y-4 p-5 sm:p-6">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 id="selected-skill-title" class="text-lg font-bold text-[var(--text-main)]">{{ s.label }}</h3>
                        <p class="mt-1 text-sm text-[var(--text-muted)]">{{ selectedSkillSource() }}</p>
                      </div>
                      @if (selectedSkillScore() !== null) {
                        <p class="text-2xl font-bold tabular-nums text-[var(--text-main)]">
                          {{ selectedSkillScore() }}<span class="text-sm font-normal text-[var(--text-muted)]"> / 100</span>
                        </p>
                      }
                    </div>
                    <p class="text-sm leading-relaxed text-[var(--text-main)]">{{ practiceBySkill[s.skill]?.measurement ?? s.description }}</p>

                    @if (learnerModel(); as lm) {
                      @if (s.skill === 'pronunciation') {
                        @if ((lm.scriptedPronunciation ?? null) !== null || (lm.unscriptedPronunciation ?? null) !== null) {
                          <dl class="grid gap-2 rounded-xl border border-[var(--border-card)] px-3 py-3 text-sm sm:grid-cols-2">
                            <div><dt class="text-[var(--text-muted)]">Đọc theo mẫu</dt><dd class="font-bold tabular-nums text-[var(--text-main)]">{{ lm.scriptedPronunciation ?? '—' }}</dd></div>
                            <div><dt class="text-[var(--text-muted)]">Hội thoại tự do</dt><dd class="font-bold tabular-nums text-[var(--text-main)]">{{ lm.unscriptedPronunciation ?? '—' }}</dd></div>
                          </dl>
                        }
                        @if (lm.phonemeTroubleSpots.length) {
                          <div class="space-y-2">
                            <p class="text-sm font-semibold text-[var(--text-main)]">Âm nên nghe lại</p>
                            <ul class="space-y-1">
                              @for (ph of lm.phonemeTroubleSpots.slice(0, 3); track ph.ipaPhoneme) {
                                <li class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums text-[var(--text-main)]">
                                  <strong class="ipa-phonetic min-w-9 text-[var(--diagnostic-accent)]">/{{ ph.ipaPhoneme }}/</strong>
                                  <span>{{ ph.avgAccuracy }}/100 · {{ ph.errorCount }}/{{ ph.attemptCount }} lần được gắn cờ</span>
                                </li>
                              }
                            </ul>
                          </div>
                        }
                      }
                      @let responseLatency = lm.avgResponseLatencyMs ?? null;
                      @if (s.skill === 'interaction' && responseLatency !== null) {
                        <p class="rounded-lg bg-[var(--diagnostic-muted)] p-3 text-sm text-[var(--text-main)]">
                          Thời gian trung bình để bắt đầu trả lời
                          <strong class="ml-1 text-[var(--text-main)]">{{ responseLatency / 1000 | number:'1.1-1' }} giây</strong>
                        </p>
                      }
                    }
                    @if (recentReports().length) {
                      <div class="space-y-2">
                        <p class="text-sm font-semibold text-[var(--text-main)]">Điểm kỹ năng qua các buổi</p>
                        @for (entry of recentReports(); track entry.session.id) {
                          <button type="button" (click)="selectedReportId.set(entry.session.id)" [attr.aria-pressed]="activeReportId() === entry.session.id"
                            class="flex w-full min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--diagnostic-selected)]"
                            [ngClass]="activeReportId() === entry.session.id ? 'bg-[var(--diagnostic-selected)] font-semibold' : ''">
                            <span><strong>{{ formatDate(entry.session.date) }}</strong> · {{ entry.session.topic }}</span>
                            <strong class="shrink-0 tabular-nums">{{ reportScore(entry.feedback, s.skill) ?? '—' }}</strong>
                          </button>
                        }
                      </div>
                    }
                    @if (selectedReport()?.session; as session) {
                      @if (selectedSessionSignals().length || grammarCorrection()) {
                        <section class="space-y-2 rounded-xl border border-[var(--border-card)] p-3" aria-label="Dữ liệu từ buổi Coach gần nhất">
                          <p class="text-sm font-semibold text-[var(--text-main)]">Chi tiết buổi {{ formatDate(session.date) }}</p>
                          @if (selectedSessionSignals().length) {
                            <dl class="space-y-1 text-sm">
                              @for (metric of selectedSessionSignals(); track metric.label) {
                                <div class="flex flex-wrap justify-between gap-2">
                                  <dt class="text-[var(--text-main)]">{{ metric.label }}</dt>
                                  <dd class="font-semibold tabular-nums text-[var(--text-main)]">{{ metric.score }}/100</dd>
                                </div>
                              }
                            </dl>
                          }
                          @if (grammarCorrection(); as correction) {
                            <dl class="space-y-1 text-sm text-[var(--text-main)]">
                              <div><dt class="inline font-medium">Bạn nói</dt> <dd class="inline" lang="en">“{{ correction.original }}”</dd></div>
                              <div><dt class="inline font-medium">Thử nói</dt> <dd class="inline font-semibold text-[var(--diagnostic-accent)]" lang="en">“{{ correction.correction }}”</dd></div>
                            </dl>
                          }
                        </section>
                      }
                      <a [routerLink]="historyRoute(session)" class="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--diagnostic-accent)] underline underline-offset-4">
                        Xem báo cáo buổi này <span aria-hidden="true">↗</span>
                      </a>
                    }
                  </div>
                  @if (practiceBySkill[s.skill]; as practice) {
                    <div class="space-y-2 border-t border-[var(--border-card)] bg-[var(--diagnostic-muted)] px-5 py-4 sm:px-6">
                      <p class="text-sm font-semibold text-[var(--text-main)]">Bài tập gợi ý</p>
                      <p class="text-sm leading-relaxed text-[var(--text-main)]">{{ practice.exercise }}</p>
                      <p class="border-l-2 border-blue-300 pl-3 text-sm font-medium text-[var(--text-main)]" lang="en">{{ practice.example }}</p>
                      <a [routerLink]="practice.route" class="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--diagnostic-accent)] hover:underline">
                        {{ practice.action }} <span aria-hidden="true">→</span>
                      </a>
                    </div>
                  }
                </article>
              }
            </div>
          </section>
        }
      }

      <!-- TAB 2: SESSION HISTORY -->
      @if (tab() === 'history') {
        @if (historyItems().length === 0) {
          <section class="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <p class="text-sm font-semibold text-slate-900">Chưa có buổi học nào được lưu</p>
            <p class="text-xs text-slate-500">Các phiên luyện nói AI Coach hoặc tình huống sau khi hoàn thành sẽ hiển thị tại đây.</p>
          </section>
        } @else {
          <section class="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            @for (s of historyItems(); track s.id) {
              <a [routerLink]="historyRoute(s)" class="p-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition">
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2 py-0.5 text-[11px] font-medium rounded bg-slate-100 text-slate-700">
                      {{ s.type }}
                    </span>
                    <span class="text-sm font-semibold text-slate-900 truncate">{{ s.topic }}</span>
                  </div>
                  <div class="text-xs text-slate-500 tabular-nums">{{ formatDate(s.date) }} · {{ s.duration }}</div>
                </div>

                <div class="text-right shrink-0 tabular-nums">
                  <div
                    class="text-sm font-bold"
                    [ngClass]="(s.score ?? 0) >= 70 ? 'text-emerald-700' : 'text-amber-700'"
                  >
                    {{ s.score !== null ? s.score + '/100' : 'Chưa có điểm' }}
                  </div>
                  <span class="text-xs font-medium text-blue-700">Xem chi tiết →</span>
                </div>
              </a>
            }
          </section>

          @if (historyHasMore()) {
            <div class="text-center pt-1">
              <button
                type="button"
                class="px-5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition cursor-pointer"
                (click)="loadMoreHistory()"
              >
                Xem thêm buổi học cũ hơn
              </button>
            </div>
          }
        }
      }

      <!-- TAB 3: CEFR ROADMAP -->
      @if (tab() === 'roadmap') {
        <!-- Current Goal & Advancement Checklist -->
        @if (advancementInfo(); as adv) {
          <section class="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div class="text-xs font-semibold uppercase tracking-wider text-blue-700">Mục tiêu thăng hạng</div>
                <h2 class="text-lg font-semibold text-slate-900 mt-0.5">
                  Điều kiện lên trình độ {{ adv.targetLevel || 'C1' }}
                </h2>
              </div>
              <span
                class="self-start sm:self-auto px-3 py-1 rounded-lg text-xs font-semibold"
                [ngClass]="adv.allMet ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'"
              >
                {{ adv.allMet ? 'Đủ điều kiện thăng cấp' : 'Đang tích lũy điều kiện' }}
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              @for (cond of adv.conditions; track cond.label) {
                <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                  <div>
                    <div class="text-xs text-slate-500">{{ cond.label }}</div>
                    <div class="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
                      {{ cond.current }} / {{ cond.target }} {{ cond.unit }}
                    </div>
                  </div>
                  @if (cond.met) {
                    <span class="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  } @else {
                    <span class="w-2 h-2 rounded-full bg-slate-300 shrink-0 mr-1.5"></span>
                  }
                </div>
              }
            </div>
          </section>
        }

        <!-- CEFR Stage Progression -->
        <section class="space-y-4">
          @for (stage of stages; track stage.level) {
            <article
              class="bg-white border rounded-2xl p-5 sm:p-6 space-y-4"
              [ngClass]="isCurrentLevel(stage.level) ? 'border-blue-300' : 'border-slate-200'"
            >
              <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div class="flex items-center gap-3">
                  <span
                    class="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold"
                    [ngClass]="
                      isCurrentLevel(stage.level)
                        ? 'bg-blue-600 text-white'
                        : isLevelAchieved(stage.level)
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                    "
                  >
                    {{ stage.level }}
                  </span>
                  <div>
                    <h3 class="text-base font-semibold text-slate-900">{{ stage.name }}</h3>
                    <p class="text-xs text-slate-500">{{ stage.description }}</p>
                  </div>
                </div>
                @if (isCurrentLevel(stage.level)) {
                  <span class="self-start sm:self-auto px-2.5 py-0.5 text-[11px] font-semibold rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                    Đang học
                  </span>
                }
              </div>

              <div class="divide-y divide-slate-100 border-t border-slate-100">
                @for (m of stage.milestones; track m.id) {
                  <div class="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <span
                        class="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                        [ngClass]="
                          getMilestoneStatus(m.id) === 'conquered'
                            ? 'bg-emerald-100 text-emerald-700'
                            : getMilestoneStatus(m.id) === 'current'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-500'
                        "
                      >
                        @if (getMilestoneStatus(m.id) === 'conquered') {
                          ✓
                        } @else {
                          {{ m.id }}
                        }
                      </span>
                      <div class="min-w-0">
                        <div class="flex items-center gap-2">
                          <span class="text-sm font-medium text-slate-900 truncate">{{ m.title }}</span>
                          <span class="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                            {{ m.type === 'COACH' ? 'AI Coach' : m.type === 'SCENARIO' ? 'Tình huống' : 'Thử thách' }}
                          </span>
                        </div>
                        <p class="text-xs text-slate-500 truncate mt-0.5">{{ m.description }}</p>
                      </div>
                    </div>

                    <div class="shrink-0 self-end sm:self-center">
                      @if (getMilestoneStatus(m.id) === 'conquered') {
                        <span class="text-xs font-medium text-emerald-700">Đã hoàn thành</span>
                      } @else if (getMilestoneStatus(m.id) === 'current') {
                        <button
                          type="button"
                          class="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition cursor-pointer"
                          (click)="practiceMilestone(m)"
                        >
                          Luyện ngay
                        </button>
                      } @else {
                        <span class="text-xs text-slate-400">Chưa mở khóa</span>
                      }
                    </div>
                  </div>
                }
              </div>
            </article>
          }
        </section>
      }
    </div>
  `
})
export class ProgressComponent implements OnInit {
  readonly appState = inject(AppStateService);
  private readonly authService = inject(AuthService);
  private readonly coachService = inject(CoachService);
  private readonly gamificationService = inject(GamificationService);

  readonly tab = signal<"skills" | "history" | "roadmap">("skills");

  readonly stages: StageItem[] = [
    {
      level: 'A1',
      name: 'Nhập Môn & Giao Tiếp Sinh Tồn',
      description: 'Cụm từ cơ bản, chào hỏi và phản xạ hàng ngày',
      minScore: 0,
      milestones: [
        { id: 1, title: 'Chào hỏi & Làm quen', description: 'Làm chủ các câu chào, hỏi thăm và giới thiệu bản thân cơ bản.', type: 'COACH' },
        { id: 2, title: 'Nghề nghiệp & Gia đình', description: 'Nói về công việc, sở thích đơn giản và người thân trong gia đình.', type: 'COACH' },
        { id: 3, title: 'Mua sắm & Hỏi giá tiền', description: 'Hỏi giá, kích cỡ và cách thanh toán trong cửa hàng tiện lợi.', type: 'SCENARIO' },
        { id: 4, title: 'Gọi món tại nhà hàng', description: 'Xem menu, gọi món ăn, đồ uống và yêu cầu thanh toán hóa đơn.', type: 'SCENARIO' },
        { id: 5, title: 'Thử thách: Vượt ải A1', description: 'Hội thoại tổng hợp 5 lượt nói liên tục không ngắt quãng.', type: 'CHALLENGE' },
      ],
    },
    {
      level: 'A2',
      name: 'Giao Tiếp Đời Sống Thường Nhật',
      description: 'Hỏi đường, du lịch, sinh hoạt và cảm xúc quen thuộc',
      minScore: 40,
      milestones: [
        { id: 6, title: 'Hỏi đường & Di chuyển', description: 'Hỏi đường đến ga tàu, bắt taxi và mô tả vị trí trong thành phố.', type: 'SCENARIO' },
        { id: 7, title: 'Đặt phòng khách sạn', description: 'Thực hiện thủ tục check-in, hỏi tiện ích và đổi phòng khi cần.', type: 'SCENARIO' },
        { id: 8, title: 'Sở thích & Hoạt động cuối tuần', description: 'Kể về kế hoạch cuối tuần, phim ảnh và các hoạt động giải trí.', type: 'COACH' },
        { id: 9, title: 'Thời tiết & Dự định du lịch', description: 'Miêu tả thời tiết các mùa và thảo luận điểm đến kỳ nghỉ.', type: 'COACH' },
        { id: 10, title: 'Thử thách: Vượt ải A2', description: 'Bài test phản xạ tình huống bất ngờ với phản hồi dưới 3 giây.', type: 'CHALLENGE' },
      ],
    },
    {
      level: 'B1',
      name: 'Giao Tiếp Độc Lập & Công Sở',
      description: 'Diễn đạt ý kiến, thảo luận công việc và quan điểm cá nhân',
      minScore: 55,
      milestones: [
        { id: 11, title: 'Họp nhóm & Báo cáo công việc', description: 'Cập nhật tiến độ dự án và trao đổi ý kiến với đồng nghiệp.', type: 'COACH' },
        { id: 12, title: 'Diễn đạt ý kiến & Thuyết phục', description: 'Nêu quan điểm đồng tình hoặc phản bác một cách lịch thiệp.', type: 'COACH' },
        { id: 13, title: 'Xử lý khiếu nại khách hàng', description: 'Lắng nghe, xoa dịu và đưa ra giải pháp thỏa đáng cho đối tác.', type: 'SCENARIO' },
        { id: 14, title: 'Thuyết trình ngắn 3 phút', description: 'Trình bày ý tưởng giải pháp mới một cách có cấu trúc rõ ràng.', type: 'COACH' },
        { id: 15, title: 'Thử thách: Chinh phục B1', description: 'Hội thoại độc lập 10 lượt nói với vốn từ vựng phong phú.', type: 'CHALLENGE' },
      ],
    },
    {
      level: 'B2',
      name: 'Lưu Loát & Tranh Biện Chuyên Sâu',
      description: 'Đàm phán kinh doanh, giải quyết vấn đề và phỏng vấn',
      minScore: 70,
      milestones: [
        { id: 16, title: 'Đàm phán & Thương lượng hợp đồng', description: 'Thương lượng giá cả, điều khoản giao hàng và thời hạn thanh toán.', type: 'SCENARIO' },
        { id: 17, title: 'Phân tích & Đề xuất giải pháp', description: 'Đào sâu nguyên nhân gốc rễ và bảo vệ giải pháp trước ban quản lý.', type: 'SCENARIO' },
        { id: 18, title: 'Tranh luận chủ đề công nghệ & Xã hội', description: 'Tranh biện về tác động của công nghệ và xu hướng làm việc linh hoạt.', type: 'COACH' },
        { id: 19, title: 'Phỏng vấn tuyển dụng chuyên sâu', description: 'Trả lời các câu hỏi hành vi theo mô hình STAR chuyên nghiệp.', type: 'COACH' },
        { id: 20, title: 'Thử thách: Làm chủ B2', description: 'Nói lưu loát tự nhiên trên 120 từ/phút không dùng từ đệm.', type: 'CHALLENGE' },
      ],
    },
    {
      level: 'C1',
      name: 'Bậc Thầy Ngôn Ngữ & Bản Ngữ',
      description: 'Diễn đạt tinh tế, sắc thái thành ngữ và lãnh đạo thảo luận',
      minScore: 85,
      milestones: [
        { id: 21, title: 'Sắc thái & Thành ngữ nâng cao', description: 'Áp dụng thành ngữ, lối nói ẩn dụ và sắc thái từ vựng tinh tế.', type: 'COACH' },
        { id: 22, title: 'Diễn thuyết truyền cảm hứng', description: 'Nghệ thuật sử dụng ngữ điệu và kết nối cảm xúc với người nghe.', type: 'COACH' },
        { id: 23, title: 'Quản trị xung đột đa văn hóa', description: 'Hòa giải bất đồng và gắn kết các quan điểm đa quốc gia.', type: 'COACH' },
        { id: 24, title: 'Tư duy phản biện sắc bén', description: 'Nhận diện ngụy biện và phản biện logic trong các vấn đề trừu tượng.', type: 'COACH' },
        { id: 25, title: 'Đỉnh Vinh Quang C1', description: 'Chạm mốc hoàn thiện mọi tiêu chuẩn CEFR Bậc thầy giao tiếp.', type: 'CHALLENGE' },
      ],
    },
  ];

  readonly summaryData = signal<ProgressSummaryResponse | null>(null);
  readonly skills = signal<ProgressSkillItem[]>([]);
  readonly skillsState = signal<'loading' | 'error' | 'ready'>('loading');
  readonly selectedSkillKey = signal<string | null>(null);
  readonly historyItems = signal<ProgressHistoryItem[]>([]);
  readonly historyNextCursor = signal<string | null>(null);
  readonly historyHasMore = signal<boolean>(false);
  readonly gamificationSummary = signal<GamificationSummaryResponse | null>(null);
  readonly learnerModel = signal<LearnerModelResponse | null>(null);
  readonly recentReports = signal<{session: ProgressHistoryItem; feedback: SessionFeedback}[]>([]);
  readonly selectedReportId = signal<string | null>(null);
  readonly practiceBySkill = SKILL_PRACTICE;

  readonly hasDiagnosticData = computed(() =>
    this.skills().some((skill) => this.diagnosticScore(skill) !== null)
  );

  readonly focusSkill = computed(() => {
    const measured = this.skills().filter((skill) => this.diagnosticScore(skill) !== null);
    const limiting = this.learnerModel()?.limitingDimensions ?? [];
    const modelFocus = limiting
      .map((key) => measured.find((skill) => skill.skill === key))
      .find((skill) => skill !== undefined);
    if (modelFocus) return modelFocus;

    const recent = measured.filter((skill) => skill.current != null);
    const comparable = recent.length ? recent : measured;
    return comparable.reduce<ProgressSkillItem | null>((lowest, skill) =>
      lowest === null || (this.diagnosticScore(skill) ?? Infinity) < (this.diagnosticScore(lowest) ?? Infinity)
        ? skill : lowest, null
    );
  });

  readonly focusReason = computed(() => {
    const skill = this.focusSkill();
    if (!skill) return '';
    if (this.learnerModel()?.limitingDimensions.includes(skill.skill)) {
      return skill.current != null
        ? `Điểm gần đây là ${skill.current}/100. Đây là kỹ năng hồ sơ học tập đề xuất ưu tiên để tiến bộ về CEFR.`
        : 'Hồ sơ học tập đề xuất ưu tiên kỹ năng này để tiến bộ về CEFR.';
    }
    return skill.current != null
      ? `Điểm hiện tại của kỹ năng này là ${skill.current}/100, thấp nhất trong các kỹ năng đã có điểm buổi gần đây.`
      : `Ước lượng dài hạn của kỹ năng này là ${this.diagnosticScore(skill)}/100. Hãy luyện thêm để có điểm từ các buổi mới.`;
  });

  readonly focusRecommendation = computed<AdaptiveRecommendationItem | undefined>(() => {
    const skill = this.focusSkill();
    if (!skill) return undefined;
    const route = this.practiceBySkill[skill.skill]?.route;
    return this.learnerModel()?.recommendations.find((rec) =>
      (route === '/scenarios' && rec.kind === 'SCENARIO') ||
      (route === '/ai-coach' && rec.kind === 'COACH')
    );
  });

  readonly selectedSkill = computed(() =>
    this.skills().find((skill) => skill.skill === this.selectedSkillKey()) ?? this.focusSkill()
  );
  readonly selectedSkillScore = computed(() => {
    const skill = this.selectedSkill();
    return skill ? this.diagnosticScore(skill) : null;
  });
  readonly selectedSkillSource = computed(() => {
    if (this.selectedSkill()?.current != null) return 'Điểm từ tối đa 5 buổi gần nhất';
    if (this.selectedSkillScore() !== null) return 'Ước lượng từ hồ sơ học tập';
    return 'Chưa có điểm cho kỹ năng này';
  });
  readonly selectedReport = computed(() =>
    this.recentReports().find(entry => entry.session.id === this.selectedReportId()) ?? this.recentReports().at(0) ?? null
  );
  readonly activeReportId = computed(() => this.selectedReport()?.session.id ?? null);
  private readonly selectedSessionSkill = computed(() =>
    this.selectedReport()?.feedback.skills?.find((skill) => skill.skillName === this.selectedSkill()?.skill)
  );
  readonly selectedSessionSignals = computed(() => {
    const skill = this.selectedSessionSkill();
    if (!skill) return [];
    return Object.entries(SESSION_SIGNALS[skill.skillName] ?? {}).flatMap(([key, label]) => {
      const score = skill.components?.[key];
      return typeof score === 'number' ? [{ label, score }] : [];
    });
  });
  readonly grammarCorrection = computed(() => {
    const skill = this.selectedSessionSkill();
    if (skill?.skillName !== 'grammar') return null;
    const errors = skill.components?.['grammar_errors'] ?? skill.components?.['grammarErrors'];
    if (!Array.isArray(errors)) return null;
    const example = errors.find((item) =>
      typeof item?.original === 'string' && typeof item?.correction === 'string' &&
      item.original.trim() && item.correction.trim()
    );
    return example ? { original: String(example.original), correction: String(example.correction) } : null;
  });

  private diagnosticScore(skill: ProgressSkillItem): number | null {
    return skill.current ?? this.learnerModel()?.rawDimensions[skill.skill] ?? null;
  }

  readonly currentLevel = computed(() => {
    return this.gamificationSummary()?.currentLevel ?? this.summaryData()?.level ?? this.authService.currentUser()?.cefrLevel ?? 'A1';
  });

  readonly advancementInfo = computed(() => {
    return this.gamificationSummary()?.advancement ?? null;
  });

  readonly metrics = computed(() => {
    const totalXpVal = this.summaryData()?.totalXp ?? this.appState.totalXp() ?? 0;
    const streakVal = this.summaryData()?.currentStreak ?? this.appState.currentStreak() ?? 0;
    return [
      { val: `${Number(totalXpVal).toLocaleString()} XP`, label: "Tổng XP" },
      { val: `${streakVal} ngày`, label: "Streak hiện tại" },
      { val: `Level ${this.currentLevel()}`, label: "Trình độ CEFR" }
    ];
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    if (!this.authService.isAuthenticated()) return;

    this.gamificationService.getProgressSummary().subscribe({
      next: (summary) => this.summaryData.set(summary),
      error: () => this.summaryData.set(null),
    });

    this.loadSkills();

    this.gamificationService.getProgressHistory(null, 15).subscribe({
      next: (res) => {
        this.historyItems.set(res.items);
        this.historyNextCursor.set(res.nextCursor ?? null);
        this.historyHasMore.set(res.hasMore);
        const recent = res.items.filter(session => session.status === 'FEEDBACK_READY').slice(0, 5);
        if (!recent.length) return;
        forkJoin(recent.map(session => this.coachService.getFeedback(session.id).pipe(
          map(feedback => feedback.status === 'FEEDBACK_READY' ? {session, feedback} : null),
          catchError(() => of(null)),
        ))).subscribe(reports => this.recentReports.set(reports.filter(report => report !== null)));
      }
    });

    this.gamificationService.getGamificationSummary().subscribe({
      next: (sum) => {
        this.gamificationSummary.set(sum);
        const xp = sum.totalXp ?? sum.xp ?? 0;
        const streak = sum.currentStreak ?? 0;
        const level = sum.currentLevel ?? sum.level ?? 'A1';
        this.appState.updateGamification(xp, streak, level);
      }
    });

    this.gamificationService.getLearnerModel().subscribe({
      next: (model) => this.learnerModel.set(model),
      error: () => undefined,
    });
  }

  loadSkills(): void {
    this.skillsState.set('loading');
    this.gamificationService.getProgressSkills().subscribe({
      next: (res) => {
        this.skills.set(res.skills);
        this.skillsState.set('ready');
      },
      error: () => this.skillsState.set('error'),
    });
  }

  historyRoute(session: ProgressHistoryItem): string[] {
    return session.sessionType === 'ROLEPLAY'
      ? ['/scenario-result', session.id]
      : ['/ai-coach/sessions', session.id, 'feedback'];
  }

  reportScore(feedback: SessionFeedback, skill: string): number | null {
    return feedback.skills?.find(item => item.skillName === skill)?.score ?? null;
  }

  loadMoreHistory(): void {
    const cursor = this.historyNextCursor();
    if (!cursor) return;

    this.gamificationService.getProgressHistory(cursor, 15).subscribe({
      next: (res) => {
        this.historyItems.update(prev => [...prev, ...res.items]);
        this.historyNextCursor.set(res.nextCursor ?? null);
        this.historyHasMore.set(res.hasMore);
      }
    });
  }

  readonly currentMilestoneId = computed(() => {
    const lvl = this.currentLevel().toUpperCase();
    const sessions = this.summaryData()?.completedSessions ?? 0;
    if (lvl === 'A1') return Math.min(5, Math.max(1, 1 + sessions));
    if (lvl === 'A2') return Math.min(10, Math.max(6, 6 + Math.floor(sessions / 2)));
    if (lvl === 'B1') return Math.min(15, Math.max(11, 11 + Math.floor(sessions / 3)));
    if (lvl === 'B2') return Math.min(20, Math.max(16, 16 + Math.floor(sessions / 4)));
    return Math.min(25, Math.max(21, 21 + Math.floor(sessions / 5)));
  });

  readonly completedMilestonesCount = computed(() => {
    return Math.max(0, this.currentMilestoneId() - 1);
  });

  getMilestoneStatus(id: number): 'conquered' | 'current' | 'locked' {
    const cur = this.currentMilestoneId();
    if (id < cur) return 'conquered';
    if (id === cur) return 'current';
    return 'locked';
  }

  practiceMilestone(m: MilestoneItem): void {
    if (m.type === 'SCENARIO') {
      this.appState.go('scenarios');
    } else {
      this.appState.go('ai-coach');
    }
  }

  isCurrentLevel(lvl: string): boolean {
    return this.currentLevel().toUpperCase() === lvl.toUpperCase();
  }

  isLevelAchieved(lvl: string): boolean {
    const ranks = ['A1', 'A2', 'B1', 'B2', 'C1'];
    const curIdx = ranks.indexOf(this.currentLevel().toUpperCase());
    const targetIdx = ranks.indexOf(lvl.toUpperCase());
    return curIdx > targetIdx;
  }

  formatDate(dateStr: string | null | undefined): string {
    return formatDDMMYYYY(dateStr);
  }
}
