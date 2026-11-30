import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  OnDestroy,
  signal,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AudioCaptureService } from '../../core/services/audio-capture.service';
import { AuthService } from '../../core/services/auth.service';
import {
  OnboardingService,
  OptionItem,
  PlacementTestResponse,
  PlacementCompleteResponse,
  AnswerResponse,
  ScriptedPlacementPrompt,
} from '../../core/services/onboarding.service';
import { PronunciationAssessResponse, ScenarioService } from '../../core/services/scenario.service';
import { AppStateService } from '../../core/services/app-state.service';
import { ToastService } from '../../core/services/toast.service';

type Phase =
  | 'intro'
  | 'mic-check'
  | 'test'
  | 'result'
  | 'manual'
  | 'interests'
  | 'goals'
  | 'weaknesses';
type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
type RecordState = 'idle' | 'recording' | 'processing' | 'done';

const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const LEVEL_DETAILS: Record<Level, { title: string; description: string; emoji: string }> = {
  A1: { title: 'A1 — Mới bắt đầu', description: 'Biết một vài từ cơ bản, đang tập nói câu hoàn chỉnh.', emoji: '🌱' },
  A2: { title: 'A2 — Sơ cấp', description: 'Nói được câu đơn giản về các chủ đề quen thuộc.', emoji: '🌿' },
  B1: { title: 'B1 — Trung cấp', description: 'Giao tiếp được trong các tình huống thông thường.', emoji: '🌳' },
  B2: { title: 'B2 — Trung cao cấp', description: 'Nói khá lưu loát và giải thích được quan điểm.', emoji: '🚀' },
  C1: { title: 'C1 — Cao cấp', description: 'Giao tiếp tự nhiên trong môi trường chuyên nghiệp.', emoji: '⭐' },
};

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen flex items-center justify-center p-4 sm:p-6" style="background:#0f172a; color:#f8fafc">
      <section class="w-full max-w-xl rounded-3xl p-6 sm:p-8 shadow-2xl border bg-slate-900 border-slate-800">
        <!-- Minimal Header -->
        <header class="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-xl flex items-center justify-center text-white bg-sky-600 text-sm font-bold shadow">🎙️</span>
            <strong class="text-sm font-700 text-slate-200">TalkWithMe</strong>
          </div>

          <div class="flex items-center gap-2 text-xs text-slate-400">
            <span>Bước {{ currentStep() }} / 5</span>
            <span>•</span>
            <span class="text-sky-400 font-600">{{ currentStepLabel() }}</span>
          </div>
        </header>

        <!-- Progress Bar -->
        <div class="h-1.5 w-full rounded-full bg-slate-800 mb-6 overflow-hidden">
          <div class="h-full bg-sky-500 transition-all duration-300" [style.width.%]="currentStep() * 20"></div>
        </div>

        @switch (phase()) {
          @case ('intro') {
            <div class="text-center py-4">
              <div class="text-5xl mb-4">🎯</div>
              <h1 class="text-2xl font-800 mb-2 text-slate-100">Bắt đầu hành trình tiếng Anh</h1>
              <p class="text-sm mb-8 text-slate-300 max-w-md mx-auto leading-relaxed">
                Nói chuyện trực tiếp với Coach Alex để hệ thống tự động xác định trình độ, hoặc tự chọn level phù hợp.
              </p>
              <div class="space-y-3 max-w-sm mx-auto">
                <button
                  type="button"
                  class="w-full py-3.5 px-6 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-lg shadow-sky-600/30 flex items-center justify-center gap-2 cursor-pointer"
                  (click)="goToMicCheck()"
                >
                  <span>🎙️ Voice Test để xác định level</span>
                </button>
                <button
                  type="button"
                  class="w-full py-3 px-6 rounded-2xl font-600 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition flex items-center justify-center cursor-pointer"
                  (click)="goToManualLevel()"
                >
                  Bỏ qua, tôi tự chọn level
                </button>
              </div>
            </div>
          }

          @case ('mic-check') {
            <div class="py-2">
              <h1 class="text-xl font-800 mb-2 text-slate-100">Kiểm tra micro</h1>
              <p class="text-sm mb-5 text-slate-300">
                Cho phép truy cập microphone để luyện nói với Coach Alex.
              </p>
              <div class="rounded-2xl p-6 text-center mb-6 bg-slate-800/80 border border-slate-700/80">
                <div class="text-4xl mb-3">{{ micReady() ? '✅' : '🎙️' }}</div>
                <strong class="text-slate-100 text-base block">{{ micReady() ? 'Micro đã sẵn sàng' : 'Sẵn sàng kiểm tra' }}</strong>
                <p class="text-xs mt-2 text-slate-400">
                  {{ micReady() ? 'Micro hoạt động tốt. Hãy sẵn sàng trả lời bằng tiếng Anh.' : 'Nhấn nút kiểm tra micro bên dưới để tiếp tục.' }}
                </p>
              </div>
              <div class="flex gap-3">
                <button
                  type="button"
                  class="flex-1 py-3 px-5 rounded-2xl font-600 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer"
                  (click)="back()"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  class="flex-1 py-3 px-5 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-lg shadow-sky-600/20 cursor-pointer disabled:opacity-50"
                  [disabled]="loading()"
                  (click)="checkMic()"
                >
                  {{ micReady() ? (loading() ? 'Đang chuẩn bị...' : 'Bắt đầu Voice Test →') : 'Kiểm tra micro' }}
                </button>
              </div>
            </div>
          }

          @case ('test') {
            <div class="space-y-4">
              <!-- Minimal Stage + Question Status Header -->
              <div class="flex items-center justify-between pb-2 border-b border-slate-800 gap-2">
                <h1 class="text-base sm:text-lg font-700 text-slate-100">
                  @if (placementStage() === 1) {
                    Giai đoạn 1/2: Phát âm chuẩn câu mẫu
                  } @else {
                    Giai đoạn 2/2: Hội thoại với Coach Alex
                  }
                </h1>
                <span class="text-xs px-2.5 py-1 rounded-full font-500 bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                  @if (placementStage() === 1) {
                    Câu {{ currentScriptedIdx() + 1 }} / {{ scriptedPrompts().length || 3 }}
                  } @else {
                    Câu {{ stage2DisplayStep() }} / 4
                  }
                </span>
              </div>

              @if (placementStage() === 1 && currentScriptedPrompt(); as sp) {
                <!-- STAGE 1: Scripted Pronunciation Card -->
                <div class="rounded-2xl p-4 sm:p-5 bg-slate-800 border border-slate-700/80 shadow-md space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-700 px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30">
                      Mục tiêu {{ sp.targetBand }} · Đọc thành tiếng
                    </span>
                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        class="px-2.5 py-1 rounded-lg text-xs font-500 bg-slate-700 hover:bg-slate-600 text-slate-200 transition cursor-pointer"
                        (click)="playScriptedSample(sp.text, false)"
                      >
                        🔈 Nghe mẫu
                      </button>
                      <button
                        type="button"
                        class="px-2.5 py-1 rounded-lg text-xs font-500 bg-slate-700 hover:bg-slate-600 text-slate-200 transition cursor-pointer"
                        (click)="playScriptedSample(sp.text, true)"
                      >
                        🐌 Chậm
                      </button>
                    </div>
                  </div>

                  <div class="text-lg sm:text-xl font-bold leading-relaxed text-slate-100">
                    @if (scriptedAssessResult(); as res) {
                      <div class="flex flex-wrap gap-x-2 gap-y-1">
                        @for (w of res.words; track $index) {
                          <span class="inline-flex items-baseline" [attr.title]="
                            w.errorType === 'Omission' ? 'Azure ghi nhận từ bị bỏ sót' :
                            w.accuracyScore !== null ? 'Độ chính xác từ: ' + w.accuracyScore + '/100' :
                            'Chưa có điểm cho từ này'
                          ">
                            @if (w.syllables.length > 0) {
                              @for (syl of w.syllables; track $index) {
                                <span
                                  [class.text-emerald-400]="syl.status === 'good'"
                                  [class.text-amber-300]="syl.status === 'fair'"
                                  [class.text-rose-400]="syl.status === 'poor'"
                                  [class.underline]="syl.status !== 'good'"
                                  [class.decoration-dotted]="syl.status === 'fair'"
                                >{{ syl.text }}</span>
                              }
                            } @else {
                              <span
                                [class.text-emerald-400]="w.status === 'good'"
                                [class.text-amber-300]="w.status === 'fair'"
                                [class.text-rose-400]="w.status === 'poor'"
                                [class.text-slate-400]="w.status === 'unassessed'"
                                [class.underline]="w.status === 'fair' || w.status === 'poor'"
                                [class.decoration-dotted]="w.status === 'fair'"
                              >{{ w.word }}</span>
                            }
                          </span>
                        }
                      </div>
                      <p class="mt-2 text-xs font-normal text-slate-300">
                        Xanh: rõ · Vàng gạch chấm: nên luyện · Đỏ gạch liền: cần nghe lại · Xám: chưa chấm.
                      </p>
                    } @else {
                      {{ sp.text }}
                    }
                  </div>

                  @if (sp.ipa) {
                    <div class="ipa-phonetic text-sm font-medium text-sky-300">/{{ sp.ipa }}/</div>
                  }
                  <div class="text-xs text-slate-400">{{ sp.translation }}</div>
                </div>

                @if (recordState() === 'done' && scriptedAssessResult(); as res) {
                  <div class="rounded-2xl p-4 bg-sky-950/60 border border-sky-600/35 space-y-3 text-xs">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="font-semibold text-slate-200">Điểm phát âm <span class="font-normal text-slate-400">· Tham khảo</span></span>
                      <span class="text-lg font-bold text-slate-100 tabular-nums">
                        {{ res.displayScore === null ? 'Chưa có điểm' : (res.displayScore + '/100') }}
                      </span>
                    </div>
                    <dl class="flex flex-wrap gap-x-5 gap-y-2 text-slate-300">
                      <div><dt class="inline">Độ chính xác</dt> <dd class="inline font-semibold tabular-nums">{{ res.accuracyScore ?? '—' }}</dd></div>
                      <div><dt class="inline">Ngữ điệu</dt> <dd class="inline font-semibold tabular-nums">{{ res.prosodyScore ?? '—' }}</dd></div>
                      <div><dt class="inline">Độ đầy đủ</dt> <dd class="inline font-semibold tabular-nums">{{ res.completenessScore ?? '—' }}</dd></div>
                    </dl>
                    <p class="text-slate-400">
                      Azure chấm từng chỉ số. TalkWithMe tính điểm câu bằng 70% độ chính xác và 30% ngữ điệu, hoặc dùng độ chính xác khi thiếu ngữ điệu.
                    </p>
                    @if (res.coachingTipVi) {
                      <p class="border-t border-slate-700 pt-2.5 text-sky-200">{{ res.coachingTipVi }}</p>
                    }
                  </div>
                }
              } @else {
                <!-- STAGE 2: Unscripted Coach Alex Question Card -->
                <div class="rounded-2xl p-4 sm:p-5 bg-slate-800 border border-slate-700/80 shadow-md">
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <div class="flex items-center gap-2">
                      <div class="w-7 h-7 rounded-full bg-sky-600 flex items-center justify-center text-white text-xs font-bold shadow">
                        A
                      </div>
                      <span class="text-xs font-700 text-sky-300">Coach Alex</span>
                    </div>

                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        class="px-2.5 py-1 rounded-lg text-xs font-500 transition cursor-pointer flex items-center gap-1"
                        [ngClass]="showQuestionTranslation() ? 'bg-sky-500/30 text-sky-200 border border-sky-400/40' : 'bg-slate-700 hover:bg-slate-600 text-slate-300'"
                        title="Xem bản dịch tiếng Việt"
                        (click)="toggleQuestionTranslation()"
                      >
                        <span>🌐</span>
                        <span>Dịch</span>
                      </button>

                      <button
                        type="button"
                        class="px-2.5 py-1 rounded-lg text-xs font-500 transition cursor-pointer flex items-center gap-1"
                        [ngClass]="isPlayingAi() ? 'bg-amber-400 text-slate-900 font-bold animate-pulse' : 'bg-slate-700 hover:bg-slate-600 text-slate-200'"
                        title="Nghe lại câu hỏi"
                        (click)="toggleAiAudio()"
                      >
                        <span>{{ isPlayingAi() ? '🔊' : '🔈' }}</span>
                        <span>{{ isPlayingAi() ? 'Đang đọc...' : 'Nghe lại' }}</span>
                      </button>
                    </div>
                  </div>

                  <p class="text-base sm:text-lg font-600 text-slate-100 leading-relaxed">
                    {{ currentQuestionText() }}
                  </p>

                  @if (showQuestionTranslation()) {
                    <div class="mt-2.5 pt-2 border-t border-slate-700 text-xs sm:text-sm text-sky-200 italic leading-relaxed">
                      {{ currentQuestionTranslation() }}
                    </div>
                  }
                </div>

                @if (recordState() === 'done') {
                  <div class="rounded-2xl p-4 bg-sky-950/70 border border-sky-600/40 shadow-sm">
                    <div class="flex items-center justify-between gap-2 mb-1.5">
                      <div class="flex items-center gap-2">
                        <div class="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-white text-xs font-bold">
                          👤
                        </div>
                        <span class="text-xs font-700 text-slate-300">Bạn</span>
                      </div>

                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          class="px-2.5 py-1 rounded-lg text-xs font-500 transition cursor-pointer flex items-center gap-1"
                          [ngClass]="showAnswerTranslation() ? 'bg-sky-500/40 text-sky-100 border border-sky-400' : 'bg-sky-900 hover:bg-sky-800 text-sky-200'"
                          title="Dịch câu nói của bạn"
                          (click)="toggleAnswerTranslation()"
                        >
                          <span>🌐</span>
                          <span>Dịch</span>
                        </button>

                        <button
                          type="button"
                          class="px-2.5 py-1 rounded-lg text-xs font-500 transition cursor-pointer flex items-center gap-1"
                          [ngClass]="isPlayingUser() ? 'bg-amber-400 text-slate-900 font-bold animate-pulse' : 'bg-sky-900 hover:bg-sky-800 text-sky-200'"
                          title="Nghe lại giọng thật của bạn"
                          (click)="playUserVoice()"
                        >
                          <span>{{ isPlayingUser() ? '🔊' : '🔈' }}</span>
                          <span>{{ isPlayingUser() ? 'Đang phát...' : 'Nghe lại' }}</span>
                        </button>
                      </div>
                    </div>

                    <div class="text-xs text-slate-400 font-500 mb-0.5">Transcript từ Azure Speech:</div>
                    <p class="text-sm sm:text-base text-slate-100 italic leading-relaxed">
                      “{{ lastTranscript() }}”
                    </p>

                    @if (showAnswerTranslation()) {
                      <div class="mt-2 pt-2 border-t border-sky-800/80 text-xs text-sky-200 italic leading-relaxed">
                        @if (loadingAnswerTranslation()) {
                          <span class="animate-pulse">Đang dịch...</span>
                        } @else {
                          <span>{{ answerTranslation() || 'Không thể lấy bản dịch' }}</span>
                        }
                      </div>
                    }
                  </div>
                }
              }

              <!-- Central Single Microphone Button -->
              <div class="py-4 flex flex-col items-center justify-center gap-2">
                <div class="relative flex items-center justify-center">
                  @if (recordState() === 'recording') {
                    <span class="absolute w-24 h-24 rounded-full bg-rose-500/25 animate-ping pointer-events-none"></span>
                    <span class="absolute w-20 h-20 rounded-full bg-rose-500/40 animate-pulse pointer-events-none"></span>
                  }

                  <button
                    type="button"
                    data-testid="coach-mic-btn"
                    class="relative z-10 w-16 h-16 sm:w-18 sm:h-18 rounded-full flex items-center justify-center transition-all duration-200 shadow-xl cursor-pointer focus:outline-none"
                    [ngClass]="
                      recordState() === 'recording'
                        ? 'bg-rose-600 hover:bg-rose-500 text-white scale-105 ring-4 ring-rose-400/50'
                        : 'bg-sky-600 hover:bg-sky-500 text-white hover:scale-105 ring-4 ring-sky-400/30'
                    "
                    [disabled]="recordState() === 'processing'"
                    [attr.aria-label]="recordState() === 'recording' ? 'Đang nói - Nhấn để dừng và hoàn tất' : 'Nhấn để bắt đầu nói'"
                    (click)="toggleSpeakingTurn()"
                  >
                    @if (recordState() === 'recording') {
                      <div class="flex items-center gap-1" title="Nhấn để hoàn tất câu nói">
                        <span class="w-1.5 h-4 bg-white rounded-full animate-[bounce_0.8s_infinite]"></span>
                        <span class="w-1.5 h-7 bg-white rounded-full animate-[bounce_0.8s_infinite_0.15s]"></span>
                        <span class="w-1.5 h-5 bg-white rounded-full animate-[bounce_0.8s_infinite_0.3s]"></span>
                        <span class="w-1.5 h-7 bg-white rounded-full animate-[bounce_0.8s_infinite_0.45s]"></span>
                        <span class="w-1.5 h-4 bg-white rounded-full animate-[bounce_0.8s_infinite_0.6s]"></span>
                      </div>
                      <span class="sr-only">Hoàn tất câu trả lời</span>
                    } @else {
                      <span class="text-2xl sm:text-3xl" title="Nhấn vào micro để bắt đầu nói">🎙️</span>
                      <span class="sr-only">Nhấn để bắt đầu nói</span>
                    }
                  </button>
                </div>

                @if (recordState() === 'recording') {
                  <p class="text-xs text-rose-300 font-500 animate-pulse text-center">
                    Đang thu âm... (Nhấn micro lần nữa để chấm điểm)
                  </p>
                } @else if (recordState() === 'processing') {
                  <p class="text-xs text-sky-300 font-500 animate-pulse text-center">
                    Đang phân tích giọng nói...
                  </p>
                } @else if (recordState() === 'done') {
                  <p class="text-xs text-slate-400 font-500 text-center">
                    Đã chấm xong! Nhấn micro để nói lại nếu muốn.
                  </p>
                } @else {
                  <p class="text-xs text-slate-400 font-500 text-center">
                    Nhấn vào micro để nói
                  </p>
                }
              </div>

              <!-- Next Action Button -->
              @if (recordState() === 'done') {
                <div class="pt-2 border-t border-slate-800">
                  @if (placementStage() === 1) {
                    <button
                      type="button"
                      class="btn-primary w-full py-3 px-6 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-md cursor-pointer"
                      (click)="nextScriptedOrEnterStage2()"
                    >
                      {{ currentScriptedIdx() < scriptedPrompts().length - 1 ? 'Câu mẫu tiếp theo →' : 'Sang Giai đoạn 2: Hội thoại với Coach Alex →' }}
                    </button>
                  } @else if (isConverged() || !hasMoreQuestions()) {
                    <button
                      type="button"
                      class="btn-primary w-full py-3 px-6 rounded-2xl font-700 text-sm text-white bg-emerald-600 hover:bg-emerald-500 transition shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      [disabled]="loading()"
                      (click)="finishPlacementTest()"
                    >
                      {{ loading() ? 'Đang hoàn tất...' : 'Xem kết quả đánh giá →' }}
                    </button>
                  } @else {
                    <div class="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        class="btn-primary flex-1 py-3 px-5 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        [disabled]="loading()"
                        (click)="nextQuestionOrFinish()"
                      >
                        <span>Câu hỏi tiếp theo →</span>
                      </button>

                      @if (canFinishEarly() && totalAnswered() >= 3) {
                        <button
                          type="button"
                          class="py-3 px-4 rounded-2xl font-600 text-xs text-emerald-300 bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/40 transition flex items-center justify-center cursor-pointer disabled:opacity-50"
                          [disabled]="loading()"
                          (click)="finishPlacementTest()"
                        >
                          <span>Hoàn tất & Xem kết quả ngay</span>
                        </button>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }

          @case ('result') {
            <div class="text-center py-3">
              <div class="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-700 tracking-wide uppercase mb-3">
                Kết quả đánh giá đầu vào
              </div>
              <h1 class="text-2xl font-800 mb-1 text-slate-100">
                Level đề xuất: <span class="text-sky-400">{{ assessedLevel() }}</span>
                @if (placementCompleteData()?.continuousBand; as band) {
                  <span class="text-sm font-semibold text-slate-400 ml-2">({{ band }}/5.0)</span>
                }
              </h1>
              <p class="text-sm mb-4 text-slate-300 max-w-md mx-auto leading-relaxed">
                {{ levelDetails[assessedLevel()].description }}
              </p>

              @if (placementCompleteData(); as pdata) {
                @if (pdata.explanationVi) {
                  <div class="p-3.5 rounded-2xl mb-4 text-left text-xs bg-slate-800/90 text-slate-200 border border-slate-700 max-w-md mx-auto leading-relaxed">
                    {{ pdata.explanationVi }}
                  </div>
                }
              }

              @if (isInsufficientData()) {
                <div class="p-3.5 rounded-2xl mb-5 text-left text-xs bg-amber-950/40 text-amber-300 border border-amber-500/40 max-w-md mx-auto">
                  ⚠️ <strong>Dữ liệu chưa đủ:</strong> Bạn nói khá ngắn hoặc âm lượng nhỏ, hệ thống gán tạm mức A1 và gắn cờ cần đánh giá lại trong các buổi luyện sau.
                </div>
              }

              <div class="space-y-3 max-w-sm mx-auto">
                <button
                  type="button"
                  class="btn-primary w-full py-3.5 px-6 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-lg shadow-sky-600/30 flex items-center justify-center cursor-pointer disabled:opacity-50"
                  [disabled]="loading()"
                  (click)="chooseAssessedLevel()"
                >
                  {{ loading() ? 'Đang lưu...' : 'Dùng level đề xuất (' + assessedLevel() + ') →' }}
                </button>
                <button
                  type="button"
                  class="w-full py-3 px-6 rounded-2xl font-600 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition flex items-center justify-center cursor-pointer"
                  (click)="phase.set('manual')"
                >
                  Tự chọn level khác
                </button>
              </div>
            </div>
          }

          @case ('manual') {
            <div>
              <h1 class="text-xl font-800 mb-2 text-slate-100">Tự chọn level</h1>
              <p class="text-xs mb-4 text-slate-300">Chọn mức độ phù hợp nhất với sự tự tin của bạn hiện tại.</p>
              <div class="space-y-2 mb-5">
                @for (lvl of levels; track lvl) {
                  <button
                    type="button"
                    class="w-full p-3.5 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all"
                    [attr.aria-pressed]="selectedLevel() === lvl"
                    [ngClass]="
                      selectedLevel() === lvl
                        ? 'bg-sky-950/50 border-sky-500 text-slate-100 ring-2 ring-sky-500/20'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                    "
                    (click)="selectedLevel.set(lvl)"
                  >
                    <span class="text-2xl">{{ levelDetails[lvl].emoji }}</span>
                    <span class="flex-1">
                      <strong class="text-slate-100 text-sm block">{{ levelDetails[lvl].title }}</strong>
                      <span class="block text-xs mt-0.5 text-slate-400">{{ levelDetails[lvl].description }}</span>
                    </span>
                    <span class="font-800 text-sky-400 text-lg">{{ selectedLevel() === lvl ? '✓' : '' }}</span>
                  </button>
                }
              </div>
              @if (error()) { <p class="text-xs mb-3 text-rose-400">{{ error() }}</p> }
              <div class="flex gap-3">
                <button
                  type="button"
                  class="btn-secondary flex-1 py-3 px-5 rounded-2xl font-600 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer"
                  (click)="back()"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  class="btn-primary flex-1 py-3 px-5 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-lg shadow-sky-600/30 cursor-pointer disabled:opacity-50"
                  [disabled]="loading()"
                  (click)="saveManualLevel()"
                >
                  {{ loading() ? 'Đang lưu...' : 'Tiếp tục →' }}
                </button>
              </div>
            </div>
          }

          @case ('interests') {
            <div>
              <h1 class="text-xl font-800 mb-2 text-slate-100">Bạn quan tâm chủ đề nào?</h1>
              <p class="text-xs mb-5 text-slate-300">Chọn ít nhất một sở thích để gợi ý bài học phù hợp.</p>
              <div class="flex flex-wrap gap-2 mb-6">
                @for (item of interestOptions(); track item.key) {
                  <button
                    type="button"
                    class="px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-500 cursor-pointer transition-all flex items-center gap-1.5"
                    [attr.aria-pressed]="selectedInterests().includes(item.key)"
                    [ngClass]="
                      selectedInterests().includes(item.key)
                        ? 'bg-sky-600 border-sky-500 text-white shadow'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                    "
                    (click)="toggleSelection(selectedInterests, item.key)"
                  >
                    <span>{{ item.label }}</span>
                    @if (selectedInterests().includes(item.key)) {
                      <span class="font-bold">✓</span>
                    }
                  </button>
                }
              </div>
              @if (error()) { <p class="text-xs mb-3 text-rose-400">{{ error() }}</p> }
              <div class="flex gap-3">
                <button
                  type="button"
                  class="btn-secondary flex-1 py-3 px-5 rounded-2xl font-600 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer"
                  (click)="back()"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  class="btn-primary flex-1 py-3 px-5 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-lg shadow-sky-600/30 cursor-pointer"
                  (click)="continueWithInterests()"
                >
                  Tiếp tục →
                </button>
              </div>
            </div>
          }

          @case ('goals') {
            <div>
              <h1 class="text-xl font-800 mb-2 text-slate-100">Mục tiêu học tập</h1>
              <p class="text-xs mb-5 text-slate-300">Chọn ít nhất một mục tiêu bạn muốn đạt được.</p>
              <div class="space-y-2 mb-6">
                @for (item of goalOptions(); track item.key) {
                  <button
                    type="button"
                    class="w-full p-3 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between text-xs sm:text-sm"
                    [attr.aria-pressed]="selectedGoals().includes(item.key)"
                    [ngClass]="
                      selectedGoals().includes(item.key)
                        ? 'bg-sky-950/60 border-sky-500 text-slate-100 ring-1 ring-sky-500/30'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                    "
                    (click)="toggleSelection(selectedGoals, item.key)"
                  >
                    <span class="font-500">{{ item.label }}</span>
                    <span class="font-800 text-sky-400">{{ selectedGoals().includes(item.key) ? '✓' : '' }}</span>
                  </button>
                }
              </div>
              @if (error()) { <p class="text-xs mb-3 text-rose-400">{{ error() }}</p> }
              <div class="flex gap-3">
                <button
                  type="button"
                  class="btn-secondary flex-1 py-3 px-5 rounded-2xl font-600 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer"
                  (click)="back()"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  class="btn-primary flex-1 py-3 px-5 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-lg shadow-sky-600/30 cursor-pointer"
                  (click)="continueWithGoals()"
                >
                  Tiếp tục →
                </button>
              </div>
            </div>
          }

          @case ('weaknesses') {
            <div>
              <h1 class="text-xl font-800 mb-2 text-slate-100">Kỹ năng muốn cải thiện</h1>
              <p class="text-xs mb-5 text-slate-300">Chọn ít nhất một kỹ năng cần luyện tập thêm.</p>
              <div class="space-y-2 mb-6">
                @for (item of weakPointOptions(); track item.key) {
                  <button
                    type="button"
                    class="w-full p-3 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between text-xs sm:text-sm"
                    [attr.aria-pressed]="selectedWeakPoints().includes(item.key)"
                    [ngClass]="
                      selectedWeakPoints().includes(item.key)
                        ? 'bg-sky-950/60 border-sky-500 text-slate-100 ring-1 ring-sky-500/30'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                    "
                    (click)="toggleSelection(selectedWeakPoints, item.key)"
                  >
                    <span class="font-500">{{ item.label }}</span>
                    <span class="font-800 text-sky-400">{{ selectedWeakPoints().includes(item.key) ? '✓' : '' }}</span>
                  </button>
                }
              </div>
              @if (error()) { <p class="text-xs mb-3 text-rose-400">{{ error() }}</p> }
              <div class="flex gap-3">
                <button
                  type="button"
                  class="btn-secondary flex-1 py-3 px-5 rounded-2xl font-600 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer"
                  (click)="back()"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  class="btn-primary flex-1 py-3 px-5 rounded-2xl font-700 text-sm text-white bg-sky-600 hover:bg-sky-500 transition shadow-lg shadow-sky-600/30 cursor-pointer disabled:opacity-50"
                  [disabled]="loading()"
                  (click)="submitAllAndComplete()"
                >
                  {{ loading() ? 'Đang hoàn tất...' : 'Hoàn tất & Vào Dashboard 🎉' }}
                </button>
              </div>
            </div>
          }
        }
      </section>
    </main>
  `,
})
export class OnboardingComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly onboardingService = inject(OnboardingService);
  private readonly appState = inject(AppStateService);
  private readonly toast = inject(ToastService);
  private readonly audioCapture = inject(AudioCaptureService);
  private readonly scenarioService = inject(ScenarioService);

  readonly phase = signal<Phase>('intro');
  readonly placementStage = signal<1 | 2>(1);
  readonly scriptedPrompts = signal<ScriptedPlacementPrompt[]>([]);
  readonly currentScriptedIdx = signal(0);
  readonly currentScriptedPrompt = computed<ScriptedPlacementPrompt | null>(
    () => this.scriptedPrompts()[this.currentScriptedIdx()] ?? null
  );
  readonly scriptedAssessResult = signal<PronunciationAssessResponse | null>(null);
  readonly placementCompleteData = signal<PlacementCompleteResponse | null>(null);
  readonly recordState = signal<RecordState>('idle');
  readonly micReady = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');

  // Catalog options
  readonly interestOptions = signal<OptionItem[]>([]);
  readonly goalOptions = signal<OptionItem[]>([]);
  readonly weakPointOptions = signal<OptionItem[]>([]);
  readonly testQuestions = signal<string[]>([]);

  // User selections
  readonly selectedLevel = signal<Level | ''>('');
  readonly assessedLevel = signal<Level>('B1');
  readonly isInsufficientData = signal(false);
  readonly selectedInterests = signal<string[]>([]);
  readonly selectedGoals = signal<string[]>([]);
  readonly selectedWeakPoints = signal<string[]>([]);

  // Placement Test State (Zero "Tier" jargon)
  readonly placementTestId = signal<string | null>(null);
  readonly currentQuestionIndex = signal(0);
  readonly currentQuestionText = signal(
    'Can you introduce yourself and tell me what you like to do in your free time?'
  );
  readonly currentQuestionTranslation = signal(
    'Bạn có thể giới thiệu bản thân và cho biết bạn thích làm gì vào thời gian rảnh không?'
  );
  readonly isConverged = signal<boolean>(false);
  readonly canFinishEarly = signal<boolean>(false);
  readonly totalAnswered = signal<number>(0);
  readonly currentEstimatedLevel = signal<string>('A1');
  readonly lastTranscript = signal('');

  // Translations
  readonly showQuestionTranslation = signal(false);
  readonly showAnswerTranslation = signal(false);
  readonly answerTranslation = signal('');
  readonly loadingAnswerTranslation = signal(false);

  // Audio Playback
  readonly isPlayingAi = signal(false);
  readonly isPlayingUser = signal(false);
  readonly userAudioUrl = signal<string | null>(null);
  private currentAudioElement: HTMLAudioElement | null = null;

  private recordingStartMs = 0;
  private stage2PromptShownAtMs = 0;
  private autoSpeakTimeout: ReturnType<typeof setTimeout> | null = null;

  private pendingNextQuestion: string | null = null;
  private pendingNextIndex: number | null = null;
  private pendingNextTranslation: string | null = null;

  readonly levels = LEVELS;
  readonly levelDetails = LEVEL_DETAILS;

  readonly currentStep = computed(() => {
    switch (this.phase()) {
      case 'intro':
      case 'mic-check':
        return 1;
      case 'test':
      case 'result':
      case 'manual':
        return 2;
      case 'interests':
        return 3;
      case 'goals':
        return 4;
      case 'weaknesses':
        return 5;
    }
  });

  readonly currentStepLabel = computed(() => {
    switch (this.phase()) {
      case 'intro':
        return 'Bắt đầu';
      case 'mic-check':
        return 'Kiểm tra micro';
      case 'test':
        return 'Voice Test';
      case 'result':
        return 'Kết quả level';
      case 'manual':
        return 'Chọn level';
      case 'interests':
        return 'Sở thích';
      case 'goals':
        return 'Mục tiêu';
      case 'weaknesses':
        return 'Kỹ năng cải thiện';
    }
  });

  readonly hasMoreQuestions = computed(() => {
    const total = this.testQuestions().length;
    return this.currentQuestionIndex() < (total > 0 ? total - 1 : 4);
  });

  readonly stage2DisplayStep = computed(() =>
    Math.min(4, this.totalAnswered() + (this.recordState() === 'done' ? 0 : 1))
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.cleanup();
    });
  }

  ngOnInit(): void {
    this.loadCatalogOptions();
  }

  ngOnDestroy(): void {
    this.cleanup();
  }

  private cleanup(): void {
    if (this.autoSpeakTimeout) {
      clearTimeout(this.autoSpeakTimeout);
      this.autoSpeakTimeout = null;
    }
    this.stopAudioPlayback();
    this.audioCapture.release();
  }

  loadCatalogOptions(): void {
    this.onboardingService.getOptions().subscribe({
      next: (opts) => {
        this.interestOptions.set(opts.interests);
        this.goalOptions.set(opts.goals);
        this.weakPointOptions.set(opts.weakPoints);
        if (opts.placementQuestions?.length) {
          this.testQuestions.set(opts.placementQuestions);
        }
        if (opts.scriptedPrompts?.length) {
          this.scriptedPrompts.set(opts.scriptedPrompts);
        }
      },
      error: () => {
        this.interestOptions.set([
          { key: 'travel', label: 'Du lịch' },
          { key: 'technology', label: 'Công nghệ' },
          { key: 'food', label: 'Ẩm thực' },
          { key: 'business', label: 'Kinh doanh' },
          { key: 'sports', label: 'Thể thao' },
          { key: 'music', label: 'Âm nhạc' },
          { key: 'movies_tv', label: 'Phim & TV' },
          { key: 'science', label: 'Khoa học' },
        ]);
        this.goalOptions.set([
          { key: 'daily_conversation', label: 'Giao tiếp hằng ngày tự nhiên' },
          { key: 'work_presentation', label: 'Thuyết trình công việc' },
          { key: 'job_interview', label: 'Phỏng vấn xin việc' },
          { key: 'study_abroad', label: 'Học tập ở nước ngoài' },
          { key: 'travel_solo', label: 'Du lịch tự túc' },
        ]);
        this.weakPointOptions.set([
          { key: 'pronunciation', label: 'Phát âm' },
          { key: 'response_speed', label: 'Tốc độ phản hồi' },
          { key: 'grammar', label: 'Ngữ pháp' },
          { key: 'vocabulary', label: 'Từ vựng' },
          { key: 'listening', label: 'Nghe hiểu' },
        ]);
      },
    });
  }

  toggleSelection(selection: ReturnType<typeof signal<string[]>>, key: string): void {
    selection.update((items) =>
      items.includes(key) ? items.filter((v) => v !== key) : [...items, key]
    );
    this.error.set('');
  }

  goToMicCheck(): void {
    this.phase.set('mic-check');
  }

  goToManualLevel(): void {
    this.phase.set('manual');
  }

  checkMic(): void {
    if (this.micReady()) {
      this.initPlacementTest();
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          this.micReady.set(true);
          stream.getTracks().forEach((t) => t.stop());
          this.toast.success('Micro đã sẵn sàng!');
        })
        .catch(() => {
          this.micReady.set(false);
          this.toast.error('Không thể truy cập microphone. Vui lòng cấp quyền micro.');
        });
    } else {
      this.micReady.set(true);
    }
  }

  initPlacementTest(): void {
    this.loading.set(true);
    this.error.set('');
    this.onboardingService.createPlacementTest().subscribe({
      next: (resp: PlacementTestResponse) => {
        this.loading.set(false);
        this.placementTestId.set(resp.id);
        if (resp.questions?.length) {
          this.testQuestions.set(resp.questions);
        }
        if (resp.scriptedPrompts?.length) {
          this.scriptedPrompts.set(resp.scriptedPrompts);
        }
        const startInStage1 = this.scriptedPrompts().length > 0;
        this.placementStage.set(startInStage1 ? 1 : 2);
        this.currentScriptedIdx.set(0);
        this.scriptedAssessResult.set(null);
        this.placementCompleteData.set(null);
        this.currentQuestionIndex.set(0);
        const qText =
          resp.initialQuestion ??
          (resp.questions?.[0] ||
            'Can you introduce yourself and tell me what you like to do in your free time?');
        this.currentQuestionText.set(qText);
        this.currentQuestionTranslation.set(
          resp.initialQuestionTranslation ??
            'Bạn có thể giới thiệu bản thân và cho biết bạn thích làm gì vào thời gian rảnh không?'
        );
        this.totalAnswered.set(0);
        this.isConverged.set(false);
        this.canFinishEarly.set(false);
        this.lastTranscript.set('');
        this.userAudioUrl.set(null);
        this.showQuestionTranslation.set(false);
        this.showAnswerTranslation.set(false);
        this.recordState.set('idle');
        this.phase.set('test');

        if (!startInStage1) {
          this.stage2PromptShownAtMs = Date.now();
          this.autoSpeakTimeout = setTimeout(() => {
            this.speakAiQuestion(qText);
          }, 400);
        }
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Không thể khởi tạo bài kiểm tra trình độ. Vui lòng thử lại.');
      },
    });
  }

  playScriptedSample(text: string, slow = false): void {
    this.scenarioService.playChunkAudio(text, null, slow);
  }

  async toggleSpeakingTurn(): Promise<void> {
    if (this.recordState() === 'recording') {
      await this.stopRecordingAndSubmit();
    } else if (this.recordState() === 'idle' || this.recordState() === 'done') {
      await this.startRecording();
    }
  }

  async startRecording(): Promise<void> {
    this.stopAudioPlayback();
    this.recordState.set('recording');
    this.recordingStartMs = Date.now();
    this.lastTranscript.set('');
    this.scriptedAssessResult.set(null);
    if (this.userAudioUrl()) {
      URL.revokeObjectURL(this.userAudioUrl()!);
      this.userAudioUrl.set(null);
    }
    this.showAnswerTranslation.set(false);
    this.answerTranslation.set('');

    try {
      await this.audioCapture.start();
    } catch {
      this.recordState.set('idle');
      this.toast.error('Không thể truy cập micro. Vui lòng cấp quyền micro.');
    }
  }

  async stopRecordingAndSubmit(): Promise<void> {
    if (this.recordState() !== 'recording') return;
    this.recordState.set('processing');

    const captured = this.audioCapture.stop();
    this.userAudioUrl.set(captured.audioUrl);

    const testId = this.placementTestId();
    if (!testId) {
      this.recordState.set('idle');
      this.toast.error('Phiên kiểm tra chưa sẵn sàng.');
      return;
    }

    const requestId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `req-${Date.now()}-${this.currentQuestionIndex()}`;

    const stage = this.placementStage();
    const promptId = stage === 1 ? this.currentScriptedPrompt()?.id : undefined;
    const questionIndex = stage === 1 ? this.currentScriptedIdx() : this.currentQuestionIndex();
    const latencySeconds =
      stage === 2 && this.stage2PromptShownAtMs > 0
        ? Math.max(0.2, (this.recordingStartMs - this.stage2PromptShownAtMs) / 1000)
        : undefined;

    this.onboardingService
      .submitAudioAnswer(testId, {
        audioWav: captured.wavBlob,
        requestId,
        stage,
        questionIndex,
        promptId,
        responseLatencySeconds: latencySeconds,
      })
      .subscribe({
        next: (ans: AnswerResponse) => {
          this.handleAnswerSuccess(ans, ans.transcript || '');
        },
        error: (err) => {
          this.recordState.set('idle');
          this.toast.error(
            err?.error?.message ||
              'Chưa nhận diện được giọng nói rõ ràng. Vui lòng nói to rõ hơn và thử lại!'
          );
        },
      });
  }

  private handleAnswerSuccess(ans: AnswerResponse, fallbackTranscript: string): void {
    const transcriptText = ans.transcript || fallbackTranscript;
    this.lastTranscript.set(transcriptText);

    if (ans.pronunciation) {
      this.scriptedAssessResult.set(ans.pronunciation);
    }
    if (ans.isConverged !== undefined) this.isConverged.set(ans.isConverged);
    if (ans.canFinishEarly !== undefined) this.canFinishEarly.set(ans.canFinishEarly);
    if (ans.totalAnswered !== undefined) this.totalAnswered.set(ans.totalAnswered);
    if (ans.currentEstimatedLevel) this.currentEstimatedLevel.set(ans.currentEstimatedLevel);

    this.pendingNextQuestion = ans.nextQuestion ?? null;
    this.pendingNextIndex = ans.nextQuestionIndex ?? null;
    this.pendingNextTranslation = ans.nextQuestionTranslation ?? null;

    this.recordState.set('done');
  }

  nextScriptedOrEnterStage2(): void {
    this.stopAudioPlayback();
    this.scriptedAssessResult.set(null);
    this.lastTranscript.set('');
    this.userAudioUrl.set(null);
    this.recordState.set('idle');

    if (this.currentScriptedIdx() < this.scriptedPrompts().length - 1) {
      this.currentScriptedIdx.update((i) => i + 1);
      return;
    }

    this.placementStage.set(2);
    this.currentQuestionIndex.set(0);
    this.stage2PromptShownAtMs = Date.now();
    const qText = this.currentQuestionText();
    if (qText) {
      this.autoSpeakTimeout = setTimeout(() => {
        this.speakAiQuestion(qText);
      }, 400);
    }
  }

  nextQuestionOrFinish(): void {
    this.stopAudioPlayback();

    if (this.isConverged() || (!this.hasMoreQuestions() && !this.pendingNextQuestion)) {
      this.finishPlacementTest();
      return;
    }

    let nextQText = '';
    if (this.pendingNextQuestion) {
      nextQText = this.pendingNextQuestion;
      this.currentQuestionText.set(nextQText);
      if (this.pendingNextTranslation) {
        this.currentQuestionTranslation.set(this.pendingNextTranslation);
      }
      if (this.pendingNextIndex !== null) {
        this.currentQuestionIndex.set(this.pendingNextIndex);
      } else {
        this.currentQuestionIndex.update((i) => i + 1);
      }
      this.pendingNextQuestion = null;
      this.pendingNextTranslation = null;
      this.pendingNextIndex = null;
    } else {
      this.currentQuestionIndex.update((i) => i + 1);
      const list = this.testQuestions();
      if (list[this.currentQuestionIndex()]) {
        nextQText = list[this.currentQuestionIndex()];
        this.currentQuestionText.set(nextQText);
      }
    }

    this.lastTranscript.set('');
    this.userAudioUrl.set(null);
    this.showQuestionTranslation.set(false);
    this.showAnswerTranslation.set(false);
    this.answerTranslation.set('');
    this.recordState.set('idle');
    this.stage2PromptShownAtMs = Date.now();

    if (nextQText) {
      this.autoSpeakTimeout = setTimeout(() => {
        this.speakAiQuestion(nextQText);
      }, 400);
    }
  }

  finishPlacementTest(): void {
    this.stopAudioPlayback();
    const testId = this.placementTestId();
    if (!testId) {
      this.toast.error('Không tìm thấy phiên kiểm tra.');
      return;
    }

    this.loading.set(true);
    this.onboardingService.completePlacementTest(testId).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.placementCompleteData.set(res);
        const lvl = (LEVELS.includes(res.estimatedLevel as Level)
          ? res.estimatedLevel
          : 'A1') as Level;
        this.assessedLevel.set(lvl);
        this.selectedLevel.set(lvl);
        this.isInsufficientData.set(res.isInsufficientData);
        this.phase.set('result');
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Không thể hoàn tất đánh giá trình độ. Vui lòng thử lại.');
      },
    });
  }

  // --- AI Coach Audio Playback (Speaker) ---

  speakAiQuestion(text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    this.stopAudioPlayback();
    this.isPlayingAi.set(true);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    utterance.pitch = 1.05;

    utterance.onend = () => {
      this.isPlayingAi.set(false);
    };
    utterance.onerror = () => {
      this.isPlayingAi.set(false);
    };

    window.speechSynthesis.speak(utterance);
  }

  toggleAiAudio(): void {
    if (this.isPlayingAi()) {
      this.stopAudioPlayback();
    } else {
      this.speakAiQuestion(this.currentQuestionText());
    }
  }

  // --- User Real Voice Playback ---

  playUserVoice(): void {
    const url = this.userAudioUrl();
    const text = this.lastTranscript();

    if (this.isPlayingUser()) {
      this.stopAudioPlayback();
      return;
    }

    this.stopAudioPlayback();

    if (url) {
      const audio = new Audio(url);
      this.currentAudioElement = audio;
      this.isPlayingUser.set(true);

      audio.onended = () => {
        this.isPlayingUser.set(false);
        this.currentAudioElement = null;
      };
      audio.onerror = () => {
        this.isPlayingUser.set(false);
        this.currentAudioElement = null;
        this.speakUtterance(text, () => this.isPlayingUser.set(false));
      };

      audio.play().catch(() => {
        this.isPlayingUser.set(false);
        this.currentAudioElement = null;
        this.speakUtterance(text, () => this.isPlayingUser.set(false));
      });
    } else {
      this.isPlayingUser.set(true);
      this.speakUtterance(text, () => this.isPlayingUser.set(false));
    }
  }

  private speakUtterance(text: string, onEnd: () => void): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 1.0;
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    window.speechSynthesis.speak(utterance);
  }

  stopAudioPlayback(): void {
    if (this.currentAudioElement) {
      try {
        this.currentAudioElement.pause();
        this.currentAudioElement.currentTime = 0;
      } catch {
        // Ignore audio pause errors
      }
      this.currentAudioElement = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis cancel errors
      }
    }
    this.isPlayingAi.set(false);
    this.isPlayingUser.set(false);
  }

  // --- Translation Toggles ---

  toggleQuestionTranslation(): void {
    this.showQuestionTranslation.update((v) => !v);
  }

  toggleAnswerTranslation(): void {
    this.showAnswerTranslation.update((v) => !v);
    if (this.showAnswerTranslation() && !this.answerTranslation() && this.lastTranscript()) {
      this.loadingAnswerTranslation.set(true);
      this.onboardingService.translate(this.lastTranscript()).subscribe({
        next: (res) => {
          this.loadingAnswerTranslation.set(false);
          this.answerTranslation.set(res.translatedText);
        },
        error: () => {
          this.loadingAnswerTranslation.set(false);
        },
      });
    }
  }

  // --- Steps 3, 4, 5 & Completion ---

  chooseAssessedLevel(): void {
    this.loading.set(true);
    this.onboardingService
      .setLevel({
        level: this.assessedLevel(),
        source: 'PLACEMENT',
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.selectedLevel.set(this.assessedLevel());
          this.phase.set('interests');
        },
        error: () => {
          this.loading.set(false);
          this.selectedLevel.set(this.assessedLevel());
          this.phase.set('interests');
        },
      });
  }

  saveManualLevel(): void {
    const lvl = this.selectedLevel();
    if (!lvl) {
      this.error.set('Vui lòng chọn một level để tiếp tục.');
      return;
    }
    this.error.set('');
    this.loading.set(true);

    this.onboardingService
      .setLevel({
        level: lvl,
        source: 'SELF',
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.phase.set('interests');
        },
        error: () => {
          this.loading.set(false);
          this.phase.set('interests');
        },
      });
  }

  continueWithInterests(): void {
    if (!this.selectedInterests().length) {
      this.error.set('Vui lòng chọn ít nhất một sở thích.');
      return;
    }
    this.error.set('');
    this.phase.set('goals');
  }

  continueWithGoals(): void {
    if (!this.selectedGoals().length) {
      this.error.set('Vui lòng chọn ít nhất một mục tiêu.');
      return;
    }
    this.error.set('');
    this.phase.set('weaknesses');
  }

  submitAllAndComplete(): void {
    if (!this.selectedWeakPoints().length) {
      this.error.set('Vui lòng chọn ít nhất một kỹ năng cần cải thiện.');
      return;
    }
    this.error.set('');
    this.loading.set(true);

    this.onboardingService
      .updatePreferences({
        interests: this.selectedInterests(),
        goals: this.selectedGoals(),
        weakPoints: this.selectedWeakPoints(),
      })
      .subscribe({
        next: () => {
          this.onboardingService.completeOnboarding().subscribe({
            next: () => {
              this.loading.set(false);
              this.toast.success('Chào mừng bạn đến với TalkWithMe!');
              this.authService.loadCurrentUser().then(() => {
                void this.router.navigateByUrl('/dashboard');
              });
            },
            error: (err) => {
              this.loading.set(false);
              this.toast.error(err?.error?.message || 'Không thể hoàn tất onboarding.');
            },
          });
        },
        error: (err) => {
          this.loading.set(false);
          this.toast.error(err?.error?.message || 'Không thể lưu tùy chọn.');
        },
      });
  }

  back(): void {
    this.stopAudioPlayback();
    this.error.set('');
    const prevMap: Record<Phase, Phase> = {
      intro: 'intro',
      'mic-check': 'intro',
      test: 'mic-check',
      result: 'test',
      manual: 'intro',
      interests: this.placementTestId() ? 'result' : 'manual',
      goals: 'interests',
      weaknesses: 'goals',
    };
    this.phase.set(prevMap[this.phase()]);
  }
}
