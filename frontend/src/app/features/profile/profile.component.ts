import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppStateService } from '../../core/services/app-state.service';
import { AuthService, mapApiError } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { ToastService } from '../../core/services/toast.service';
import { GamificationService } from '../../core/services/gamification.service';
import { OnboardingService, OptionItem } from '../../core/services/onboarding.service';
import { resolveAvatarUrl } from '../../core/utils/avatar.utils';

const DEFAULT_INTEREST_OPTIONS: OptionItem[] = [
  { key: 'travel', label: 'Du lịch' },
  { key: 'technology', label: 'Công nghệ' },
  { key: 'food', label: 'Ẩm thực' },
  { key: 'business', label: 'Kinh doanh' },
  { key: 'sports', label: 'Thể thao' },
  { key: 'music', label: 'Âm nhạc' },
  { key: 'movies_tv', label: 'Phim & TV' },
  { key: 'science', label: 'Khoa học' },
];

const DEFAULT_GOAL_OPTIONS: OptionItem[] = [
  { key: 'daily_conversation', label: 'Giao tiếp hằng ngày tự nhiên' },
  { key: 'work_presentation', label: 'Thuyết trình công việc' },
  { key: 'job_interview', label: 'Phỏng vấn xin việc' },
  { key: 'study_abroad', label: 'Học tập ở nước ngoài' },
  { key: 'travel_solo', label: 'Du lịch tự túc' },
];

const DEFAULT_WEAK_POINT_OPTIONS: OptionItem[] = [
  { key: 'pronunciation', label: 'Phát âm' },
  { key: 'response_speed', label: 'Tốc độ phản hồi' },
  { key: 'grammar', label: 'Ngữ pháp' },
  { key: 'vocabulary', label: 'Từ vựng' },
  { key: 'listening', label: 'Nghe hiểu' },
];

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-5 md:p-8 max-w-3xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-800" style="font-weight:800;color:#1e293b">Hồ sơ cá nhân</h1>
        @if (!editing()) {
          <button class="btn-secondary cursor-pointer" (click)="startEdit()">✏️ Chỉnh sửa thông tin</button>
        } @else {
          <div class="flex gap-2">
            <button class="btn-secondary cursor-pointer" (click)="cancelEdit()">Hủy</button>
            <button class="btn-primary cursor-pointer" [disabled]="!draftName().trim() || saving()" (click)="saveProfile()">
              {{ saving() ? 'Đang lưu...' : 'Lưu thay đổi' }}
            </button>
          </div>
        }
      </div>

      <!-- Thông tin cá nhân & Avatar -->
      <div class="card p-6">
        <div class="flex items-center gap-6 flex-wrap">
          <!-- Avatar với Icon Camera -->
          <div class="relative">
            <button
              type="button"
              class="relative group cursor-pointer bg-transparent border-0 p-0 text-left rounded-full focus:outline-none focus:ring-2 focus:ring-sky-500"
              (click)="fileInput.click()"
              title="Nhấn để đổi ảnh đại diện"
              aria-label="Đổi ảnh đại diện"
            >
              @if (avatarUrl()) {
                <img
                  [src]="avatarUrl()!"
                  [alt]="displayName()"
                  class="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md bg-slate-100 transition-all group-hover:brightness-90"
                />
              } @else {
                <div class="w-24 h-24 rounded-full bg-[#286FB4] text-white flex items-center justify-center font-800 text-3xl border-4 border-white shadow-md select-none group-hover:brightness-90 transition-all">
                  {{ userInitial() }}
                </div>
              }

              <!-- Hover overlay -->
              <div class="absolute inset-0 rounded-full bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <svg class="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>

              <!-- Badge icon máy ảnh ở góc phải -->
              <div class="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#286FB4] text-white flex items-center justify-center shadow-md border-2 border-white">
                @if (uploading()) {
                  <svg class="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" class="opacity-25"></circle>
                    <path fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" class="opacity-75"></path>
                  </svg>
                } @else {
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                }
              </div>
            </button>

            <!-- Input file ẩn -->
            <input
              #fileInput
              type="file"
              accept="image/jpeg,image/png,image/webp"
              class="hidden"
              (change)="onFileSelected($event)"
              [disabled]="uploading()"
            />
          </div>

          <div class="flex-1 space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span class="text-xs block mb-1.5" style="color:#94a3b8">HỌ VÀ TÊN</span>
                @if (editing()) {
                  <input class="input-field text-sm" [value]="draftName()" (input)="updateName($event)" required maxlength="80" />
                } @else {
                  <div class="text-sm font-600" style="color:#1e293b">{{ displayName() }}</div>
                }
              </div>
              <div>
                <span class="text-xs block mb-1.5" style="color:#94a3b8">EMAIL</span>
                <div class="text-sm" style="color:#64748b">{{ displayEmail() }}</div>
              </div>
            </div>

            @if (uploading()) {
              <div class="text-xs text-sky-600 font-500">Đang tải ảnh đại diện lên máy chủ...</div>
            } @else {
              <div class="text-xs text-slate-400">Nhấn vào ảnh đại diện hoặc biểu tượng máy ảnh để tải ảnh mới (JPEG, PNG, WebP tối đa 2 MB).</div>
            }
          </div>
        </div>
      </div>

      <!-- Thống kê học tập -->
      <div class="grid grid-cols-3 gap-4">
        @for (s of userStats(); track s.label) {
          <div class="card p-4 text-center">
            <div class="text-2xl mb-1">{{s.emoji}}</div>
            <div class="font-800 text-base" [style.color]="s.color">{{s.value}}</div>
            <div class="text-xs" style="color:#94a3b8">{{s.label}}</div>
          </div>
        }
      </div>

      <!-- Đổi mật khẩu -->
      <div class="card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-700 text-base" style="font-weight: 700; color: #1e293b">🔒 Đổi mật khẩu</h2>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label for="oldPasswordInput" class="text-xs block mb-1 font-600" style="color:#374151">Mật khẩu hiện tại</label>
            <input
              id="oldPasswordInput"
              type="password"
              class="input-field text-sm"
              placeholder="••••••••"
              [(ngModel)]="oldPassword"
              name="oldPassword"
            />
          </div>
          <div>
            <label for="newPasswordInput" class="text-xs block mb-1 font-600" style="color:#374151">Mật khẩu mới</label>
            <input
              id="newPasswordInput"
              type="password"
              class="input-field text-sm"
              placeholder="Tối thiểu 6 ký tự"
              [value]="newPassword()"
              (input)="updateNewPassword($event)"
              name="newPassword"
            />
            <!-- Password strength indicator (consistent with register) -->
            <div class="flex gap-1 mt-1.5">
              @for (bar of passwordBars(); track bar.index) {
                <div class="flex-1 h-1 rounded-full transition-all" [style.background]="bar.color"></div>
              }
            </div>
            <div class="text-[11px] mt-1" style="color: #94a3b8">
              Độ mạnh: <span class="font-600" [style.color]="passwordStrengthColor()">{{ passwordStrengthText() }}</span>
            </div>
          </div>
          <div>
            <label for="confirmNewPasswordInput" class="text-xs block mb-1 font-600" style="color:#374151">Xác nhận mật khẩu mới</label>
            <input
              id="confirmNewPasswordInput"
              type="password"
              class="input-field text-sm"
              placeholder="Nhập lại mật khẩu"
              [(ngModel)]="confirmNewPassword"
              name="confirmNewPassword"
            />
          </div>
        </div>

        <div class="flex justify-end pt-2">
          <button
            class="btn-primary text-sm cursor-pointer"
            (click)="handleChangePassword()"
            [disabled]="pwdLoading() || !oldPassword || !newPassword"
          >
            {{ pwdLoading() ? 'Đang cập nhật...' : 'Cập nhật mật khẩu' }}
          </button>
        </div>
      </div>

      <!-- Sở thích, Mục tiêu & Kỹ năng cần cải thiện (Màn 26) -->
      <div class="card p-6">
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-700 text-base" style="color:#1e293b">🎯 Sở thích</h2>
          @if (editing()) {
            <span class="text-xs" style="color:#64748b">Chọn nhiều chủ đề yêu thích</span>
          }
        </div>
        @if (editing()) {
          <div class="flex flex-wrap gap-2">
            @for (item of interestOptions(); track item.key) {
              <button
                type="button"
                class="px-3.5 py-1.5 rounded-xl text-xs font-600 border transition-all cursor-pointer flex items-center gap-1.5"
                [attr.aria-pressed]="draftInterests().includes(item.key)"
                [ngClass]="
                  draftInterests().includes(item.key)
                    ? 'bg-[#286FB4] text-white border-[#286FB4] shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:bg-sky-50'
                "
                (click)="toggleSelection(draftInterests, item.key)"
              >
                <span>{{ draftInterests().includes(item.key) ? '✓' : '+' }}</span>
                <span>{{ item.label }}</span>
              </button>
            }
          </div>
        } @else if (userInterests().length > 0) {
          <div class="flex flex-wrap gap-2">
            @for (interest of userInterests(); track interest) {
              <span class="px-3.5 py-1.5 rounded-xl text-xs font-600 bg-sky-50 text-sky-700 border border-sky-200">
                {{ formatInterest(interest) }}
              </span>
            }
          </div>
        } @else {
          <p class="text-xs" style="color:#94a3b8">Chưa có sở thích nào được thiết lập.</p>
        }
      </div>

      <div class="card p-6">
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-700 text-base" style="color:#1e293b">🚀 Mục tiêu học tập</h2>
          @if (editing()) {
            <span class="text-xs" style="color:#64748b">Có thể chọn nhiều mục tiêu</span>
          }
        </div>
        @if (editing()) {
          <div class="space-y-2">
            @for (item of goalOptions(); track item.key) {
              <button
                type="button"
                class="w-full p-3 rounded-xl text-xs font-600 border transition-all cursor-pointer flex items-center justify-between text-left"
                [attr.aria-pressed]="draftGoals().includes(item.key)"
                [ngClass]="
                  draftGoals().includes(item.key)
                    ? 'bg-sky-50 text-sky-800 border-sky-400 ring-1 ring-sky-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50/50 hover:border-sky-200'
                "
                (click)="toggleSelection(draftGoals, item.key)"
              >
                <span>{{ item.label }}</span>
                <span
                  class="w-5 h-5 rounded-md flex items-center justify-center text-xs border"
                  [ngClass]="
                    draftGoals().includes(item.key)
                      ? 'bg-[#286FB4] text-white border-[#286FB4]'
                      : 'bg-white text-transparent border-slate-300'
                  "
                >
                  ✓
                </span>
              </button>
            }
          </div>
        } @else if (userGoals().length > 0) {
          <div class="space-y-2">
            @for (goal of userGoals(); track goal) {
              <div class="p-3 rounded-xl text-xs font-600 bg-slate-50 text-slate-700 border border-slate-200 flex items-center gap-2">
                <span class="text-sky-600">✓</span>
                <span>{{ formatGoal(goal) }}</span>
              </div>
            }
          </div>
        } @else {
          <p class="text-xs" style="color:#94a3b8">Chưa có mục tiêu nào được thiết lập.</p>
        }
      </div>

      <div class="card p-6">
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-700 text-base" style="color:#1e293b">💡 Kỹ năng cần cải thiện</h2>
          @if (editing()) {
            <span class="text-xs" style="color:#64748b">Chọn nhiều kỹ năng muốn luyện</span>
          }
        </div>
        @if (editing()) {
          <div class="flex flex-wrap gap-2">
            @for (item of weakPointOptions(); track item.key) {
              <button
                type="button"
                class="px-3.5 py-2 rounded-xl text-xs font-600 border transition-all cursor-pointer flex items-center gap-2"
                [attr.aria-pressed]="draftWeakPoints().includes(item.key)"
                [ngClass]="
                  draftWeakPoints().includes(item.key)
                    ? 'bg-sky-50 text-sky-800 border-sky-400 ring-1 ring-sky-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50/50 hover:border-sky-200'
                "
                (click)="toggleSelection(draftWeakPoints, item.key)"
              >
                <span
                  class="w-4 h-4 rounded flex items-center justify-center text-[10px] border"
                  [ngClass]="
                    draftWeakPoints().includes(item.key)
                      ? 'bg-[#286FB4] text-white border-[#286FB4]'
                      : 'bg-white text-transparent border-slate-300'
                  "
                >
                  ✓
                </span>
                <span>{{ item.label }}</span>
              </button>
            }
          </div>
        } @else if (userWeakPoints().length > 0) {
          <div class="flex flex-wrap gap-2">
            @for (weakPoint of userWeakPoints(); track weakPoint) {
              <span class="px-3.5 py-1.5 rounded-xl text-xs font-600 bg-amber-50 text-amber-800 border border-amber-200">
                {{ formatWeakPoint(weakPoint) }}
              </span>
            }
          </div>
        } @else {
          <p class="text-xs" style="color:#94a3b8">Chưa có kỹ năng cần cải thiện nào được thiết lập.</p>
        }
      </div>

      @if (editing()) {
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-secondary cursor-pointer" (click)="cancelEdit()">Hủy</button>
          <button
            type="button"
            class="btn-primary cursor-pointer"
            [disabled]="!draftName().trim() || saving()"
            (click)="saveProfile()"
          >
            {{ saving() ? 'Đang lưu...' : 'Lưu thay đổi' }}
          </button>
        </div>
      }

      <div class="card p-6">
        <button
          type="button"
          class="w-full py-3 rounded-xl text-sm font-600 cursor-pointer transition-all duration-200 hover:bg-rose-50 hover:border-rose-300 hover:shadow-sm active:scale-[0.99] flex items-center justify-center gap-2"
          style="background:#FFF5F5;color:#DF4C73;border:1.5px solid #fecdd3"
          (click)="logout()"
        >
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Đăng xuất tài khoản
        </button>
      </div>
    </div>
  `
})
export class ProfileComponent implements OnInit {
  readonly appState = inject(AppStateService);
  readonly authService = inject(AuthService);
  readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);
  private readonly gamificationService = inject(GamificationService);
  private readonly onboardingService = inject(OnboardingService);

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.gamificationService.getGamificationSummary().subscribe({
        next: (summary) => {
          const xp = summary.totalXp ?? summary.xp ?? 0;
          const streak = summary.currentStreak ?? 0;
          const level = summary.currentLevel ?? summary.level ?? 'A1';
          this.appState.updateGamification(xp, streak, level);
        }
      });
      this.onboardingService.getOptions().subscribe({
        next: (options) => {
          if (options.interests?.length) this.interestOptions.set(options.interests);
          if (options.goals?.length) this.goalOptions.set(options.goals);
          if (options.weakPoints?.length) this.weakPointOptions.set(options.weakPoints);
        },
        error: () => {
          // Keep default catalog options when options endpoint is unavailable
        },
      });
    }
  }

  readonly editing = signal(false);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly savedMessage = signal('');
  readonly errorMessage = signal('');

  // Password change state
  oldPassword = '';
  readonly newPassword = signal('');
  confirmNewPassword = '';
  readonly pwdLoading = signal(false);
  readonly pwdSuccess = signal('');
  readonly pwdError = signal('');

  updateNewPassword(event: Event): void {
    this.newPassword.set((event.target as HTMLInputElement).value);
    this.pwdError.set('');
  }

  readonly isWeakPassword = computed(() => {
    const val = this.newPassword().trim().toLowerCase();
    const commonWeak = new Set([
      '123456', '1234567', '12345678', '123456789',
      'password', 'password123', 'qwerty', '111111',
      '000000', '123123', 'admin123', 'abc123456', 'abcdef'
    ]);
    if (commonWeak.has(val)) return true;
    if (val.length >= 6 && new Set(val).size === 1) return true;
    return false;
  });

  readonly passwordStrengthText = computed(() => {
    const pwd = this.newPassword();
    const len = pwd.length;
    if (len === 0) return 'Nhập mật khẩu';
    if (this.isWeakPassword()) return 'Quá yếu (dễ đoán)';
    if (len < 6) return 'Quá ngắn';
    if (len < 8) return 'Trung bình';
    if (len < 12) return 'Mạnh';
    return 'Rất mạnh';
  });

  readonly passwordStrengthColor = computed(() => {
    const pwd = this.newPassword();
    if (pwd.length === 0) return '#94a3b8';
    if (this.isWeakPassword() || pwd.length < 6) return '#ef4444';
    if (pwd.length < 8) return '#f59e0b';
    return '#16a34a';
  });

  readonly passwordBars = computed(() => {
    const pwd = this.newPassword();
    const len = pwd.length;
    if (len === 0) {
      return [1, 2, 3, 4].map(i => ({ index: i, color: '#E2F0F9' }));
    }
    if (this.isWeakPassword() || len < 6) {
      return [1, 2, 3, 4].map(i => ({ index: i, color: i === 1 ? '#ef4444' : '#E2F0F9' }));
    }
    const strength = len < 8 ? 2 : len < 12 ? 3 : 4;
    const colors = ['#E2F0F9', '#f59e0b', '#f59e0b', '#22c55e', '#16a34a'];
    return [1, 2, 3, 4].map(i => ({
      index: i,
      color: i <= strength ? colors[strength] : '#E2F0F9'
    }));
  });

  readonly displayName = computed(() => {
    return this.authService.currentUser()?.fullName ?? this.appState.appUser().name ?? 'Người dùng';
  });

  readonly displayEmail = computed(() => {
    return this.authService.currentUser()?.email ?? this.appState.appUser().email ?? '';
  });

  readonly avatarUrl = computed(() => {
    return resolveAvatarUrl(this.authService.currentUser()?.avatarUrl);
  });

  readonly userInitial = computed(() => {
    const name = this.displayName().trim();
    if (!name) return 'U';
    const parts = name.split(/\s+/);
    return parts[parts.length - 1][0].toUpperCase();
  });

  readonly draftName = signal('');
  readonly draftInterests = signal<string[]>([]);
  readonly draftGoals = signal<string[]>([]);
  readonly draftWeakPoints = signal<string[]>([]);

  readonly interestOptions = signal<OptionItem[]>(DEFAULT_INTEREST_OPTIONS);
  readonly goalOptions = signal<OptionItem[]>(DEFAULT_GOAL_OPTIONS);
  readonly weakPointOptions = signal<OptionItem[]>(DEFAULT_WEAK_POINT_OPTIONS);

  readonly userStats = computed(() => [
    { label: 'Level hiện tại', value: this.authService.currentUser()?.cefrLevel || this.appState.appUser().level || 'A1', emoji: '🎓', color: '#286FB4' },
    { label: 'Tổng XP', value: `${(this.appState.totalXp() ?? 0).toLocaleString()} XP`, emoji: '⭐', color: '#f59e0b' },
    { label: 'Streak', value: `${this.appState.currentStreak() ?? 0} ngày`, emoji: '🔥', color: '#ea580c' }
  ]);

  readonly userInterests = computed(() => {
    return this.authService.currentUser()?.interests ?? this.appState.appUser().interests ?? [];
  });

  readonly userGoals = computed(() => {
    return this.authService.currentUser()?.goals ?? this.appState.appUser().goals ?? [];
  });

  readonly userWeakPoints = computed(() => {
    return this.authService.currentUser()?.weakPoints ?? this.appState.appUser().weaknesses ?? [];
  });

  private formatOptionLabel(options: OptionItem[], key: string): string {
    return options.find(item => item.key === key)?.label ?? key;
  }

  formatInterest(key: string): string {
    return this.formatOptionLabel(this.interestOptions(), key);
  }

  formatGoal(key: string): string {
    return this.formatOptionLabel(this.goalOptions(), key);
  }

  formatWeakPoint(key: string): string {
    return this.formatOptionLabel(this.weakPointOptions(), key);
  }

  toggleSelection(target: WritableSignal<string[]>, key: string): void {
    target.update(items =>
      items.includes(key) ? items.filter(item => item !== key) : [...items, key]
    );
  }

  private syncDraftsFromCurrent(): void {
    this.draftName.set(this.displayName());
    this.draftInterests.set([...this.userInterests()]);
    this.draftGoals.set([...this.userGoals()]);
    this.draftWeakPoints.set([...this.userWeakPoints()]);
  }

  startEdit(): void {
    this.syncDraftsFromCurrent();
    this.savedMessage.set('');
    this.errorMessage.set('');
    this.editing.set(true);
  }

  updateName(event: Event): void {
    this.draftName.set((event.target as HTMLInputElement).value);
  }

  cancelEdit(): void {
    this.syncDraftsFromCurrent();
    this.editing.set(false);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];

    if (file.size > 2 * 1024 * 1024) {
      this.toast.error('Ảnh đại diện không được vượt quá 2 MB.');
      return;
    }

    this.uploading.set(true);

    this.userService.uploadAvatar(file).subscribe({
      next: (resp) => {
        this.uploading.set(false);
        this.toast.success('Ảnh đại diện đã được cập nhật thành công!');
        // Update currentUser signal immediately with the returned avatarUrl (includes timestamp query)
        this.authService.currentUser.update(user => user ? { ...user, avatarUrl: resp.avatarUrl } : null);
        // Refresh local user state from server
        void this.authService.loadCurrentUser();
      },
      error: (err) => {
        this.toast.error(mapApiError(err) || 'Không thể tải ảnh lên.');
        this.uploading.set(false);
      }
    });
  }

  private arraysEqual(a: string[], b: string[]): boolean {
    if (a.length !== b.length) return false;
    const sortedA = [...a].sort();
    const sortedB = [...b].sort();
    return sortedA.every((val, idx) => val === sortedB[idx]);
  }

  async saveProfile(): Promise<void> {
    const name = this.draftName().trim();
    if (!name) return;

    const nextInterests = [...this.draftInterests()];
    const nextGoals = [...this.draftGoals()];
    const nextWeakPoints = [...this.draftWeakPoints()];
    const preferencesChanged =
      !this.arraysEqual(nextInterests, this.userInterests()) ||
      !this.arraysEqual(nextGoals, this.userGoals()) ||
      !this.arraysEqual(nextWeakPoints, this.userWeakPoints());

    this.saving.set(true);

    this.userService.updateMe({
      fullName: name,
      interests: nextInterests,
      goals: nextGoals,
      weakPoints: nextWeakPoints,
    }).subscribe({
      next: (updated) => {
        this.authService.currentUser.set(updated);
        this.saving.set(false);
        this.editing.set(false);
        this.toast.success(
          preferencesChanged
            ? 'Cập nhật sở thích và mục tiêu thành công'
            : 'Hồ sơ đã được cập nhật thành công!'
        );
      },
      error: (err) => {
        this.toast.error(mapApiError(err) || 'Không thể lưu thông tin.');
        this.saving.set(false);
      }
    });
  }

  handleChangePassword(): void {
    const newPwd = this.newPassword().trim();

    if (newPwd.length < 6) {
      this.toast.error('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    if (this.isWeakPassword()) {
      this.toast.error('Mật khẩu quá đơn giản hoặc dễ đoán (như 123456, 111111...). Vui lòng chọn mật khẩu mạnh hơn.');
      return;
    }

    if (this.oldPassword && this.oldPassword.trim() === newPwd) {
      this.toast.error('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
      return;
    }

    if (newPwd !== this.confirmNewPassword.trim()) {
      this.toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }

    this.pwdLoading.set(true);
    this.userService.changePassword({
      oldPassword: this.oldPassword,
      newPassword: newPwd,
    }).subscribe({
      next: () => {
        this.pwdLoading.set(false);
        this.toast.success('Mật khẩu đã được thay đổi thành công!');
        this.oldPassword = '';
        this.newPassword.set('');
        this.confirmNewPassword = '';
      },
      error: (err) => {
        this.pwdLoading.set(false);
        const code = err?.error?.code;
        if (code === 'INVALID_OLD_PASSWORD') {
          this.toast.error('Mật khẩu hiện tại không chính xác.');
        } else if (code === 'PASSWORD_SAME_AS_OLD') {
          this.toast.error('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
        } else if (code === 'PASSWORD_TOO_WEAK') {
          this.toast.error(err?.error?.message || 'Mật khẩu quá đơn giản hoặc dễ đoán.');
        } else {
          this.toast.error(err?.error?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại.');
        }
      }
    });
  }

  async logout(): Promise<void> {
    await this.authService.logout();
  }
}
