/// <reference types="jasmine" />
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProfileComponent } from './profile.component';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { AppStateService } from '../../core/services/app-state.service';
import { ToastService } from '../../core/services/toast.service';
import { GamificationService } from '../../core/services/gamification.service';
import { OnboardingService } from '../../core/services/onboarding.service';
import { signal, WritableSignal } from '@angular/core';
import { of, throwError } from 'rxjs';
import type { MeResponse } from '../../core/services/auth.service';

describe('ProfileComponent', () => {
  let component: ProfileComponent;
  let fixture: ComponentFixture<ProfileComponent>;
  let mockAuthService: {
    currentUser: WritableSignal<MeResponse | null>;
    isAuthenticated: jasmine.Spy;
    loadCurrentUser: jasmine.Spy;
    logout: jasmine.Spy;
  };
  let mockUserService: jasmine.SpyObj<UserService>;
  let mockGamificationService: {
    getGamificationSummary: jasmine.Spy;
  };
  let mockOnboardingService: {
    getOptions: jasmine.Spy;
  };
  let mockAppState: {
    appUser: WritableSignal<{
      name: string;
      email: string;
      level: string;
      interests?: string[];
      goals?: string[];
      weaknesses?: string[];
    }>;
    totalXp: WritableSignal<number>;
    currentStreak: WritableSignal<number>;
    updateGamification: jasmine.Spy;
  };
  let mockToast: jasmine.SpyObj<ToastService>;

  const initialUser: MeResponse = {
    id: 'user-001',
    email: 'test@example.com',
    fullName: 'Nguyen Van A',
    avatarUrl: null,
    createdAt: '2026-01-01T00:00:00Z',
    interests: ['travel'],
    goals: ['daily_conversation'],
    weakPoints: ['pronunciation'],
  };

  beforeEach(async () => {
    mockAuthService = {
      currentUser: signal(initialUser),
      isAuthenticated: jasmine.createSpy('isAuthenticated').and.returnValue(true),
      loadCurrentUser: jasmine.createSpy('loadCurrentUser').and.returnValue(Promise.resolve()),
      logout: jasmine.createSpy('logout').and.returnValue(Promise.resolve()),
    };

    mockUserService = jasmine.createSpyObj<UserService>('UserService', [
      'updateMe',
      'uploadAvatar',
      'changePassword',
    ]);

    mockGamificationService = {
      getGamificationSummary: jasmine.createSpy('getGamificationSummary').and.returnValue(of({
        totalXp: 1250,
        currentStreak: 5,
        currentLevel: 'B1',
      })),
    };

    mockOnboardingService = {
      getOptions: jasmine.createSpy('getOptions').and.returnValue(of({
        interests: [
          { key: 'travel', label: 'Du lịch' },
          { key: 'technology', label: 'Công nghệ' },
          { key: 'food', label: 'Ẩm thực' },
        ],
        goals: [
          { key: 'daily_conversation', label: 'Giao tiếp hằng ngày tự nhiên' },
          { key: 'job_interview', label: 'Phỏng vấn xin việc' },
        ],
        weakPoints: [
          { key: 'pronunciation', label: 'Phát âm' },
          { key: 'grammar', label: 'Ngữ pháp' },
        ],
        cefrLevels: ['A1', 'A2', 'B1', 'B2', 'C1'],
        placementQuestions: [],
        scriptedPrompts: [],
      })),
    };

    mockAppState = {
      appUser: signal({ name: 'Nguyen Van A', email: 'test@example.com', level: 'B1' }),
      totalXp: signal(1250),
      currentStreak: signal(5),
      updateGamification: jasmine.createSpy('updateGamification'),
    };

    mockToast = jasmine.createSpyObj<ToastService>('ToastService', ['success', 'error', 'info']);

    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: UserService, useValue: mockUserService },
        { provide: GamificationService, useValue: mockGamificationService },
        { provide: OnboardingService, useValue: mockOnboardingService },
        { provide: AppStateService, useValue: mockAppState },
        { provide: ToastService, useValue: mockToast },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders profile with user display name, email, and initials', () => {
    expect(component.displayName()).toBe('Nguyen Van A');
    expect(component.displayEmail()).toBe('test@example.com');
    expect(component.userInitial()).toBe('A');
    expect(component.avatarUrl()).toBeNull();
  });

  describe('Edit Profile Name', () => {
    it('enters edit mode and populates draftName', () => {
      expect(component.editing()).toBeFalse();
      component.startEdit();
      expect(component.editing()).toBeTrue();
      expect(component.draftName()).toBe('Nguyen Van A');
    });

    it('cancels edit mode', () => {
      component.startEdit();
      component.cancelEdit();
      expect(component.editing()).toBeFalse();
    });

    it('saves updated profile name and updates currentUser', () => {
      component.startEdit();
      component.draftName.set('Nguyen Van B');

      const updatedUser = { ...initialUser, fullName: 'Nguyen Van B' };
      mockUserService.updateMe.and.returnValue(of(updatedUser));

      component.saveProfile();

      expect(mockUserService.updateMe).toHaveBeenCalledWith({
        fullName: 'Nguyen Van B',
        interests: ['travel'],
        goals: ['daily_conversation'],
        weakPoints: ['pronunciation'],
      });
      expect(mockAuthService.currentUser()?.fullName).toBe('Nguyen Van B');
      expect(component.editing()).toBeFalse();
      expect(mockToast.success).toHaveBeenCalledWith('Hồ sơ đã được cập nhật thành công!');
    });

    it('edits interests, goals, and weak points and restores on cancel', () => {
      component.startEdit();
      expect(component.draftInterests()).toEqual(['travel']);
      expect(component.draftGoals()).toEqual(['daily_conversation']);
      expect(component.draftWeakPoints()).toEqual(['pronunciation']);

      component.toggleSelection(component.draftInterests, 'technology');
      component.toggleSelection(component.draftInterests, 'travel');
      component.toggleSelection(component.draftGoals, 'job_interview');
      component.toggleSelection(component.draftWeakPoints, 'grammar');

      expect(component.draftInterests()).toEqual(['technology']);
      expect(component.draftGoals()).toEqual(['daily_conversation', 'job_interview']);
      expect(component.draftWeakPoints()).toEqual(['pronunciation', 'grammar']);

      component.cancelEdit();
      expect(component.editing()).toBeFalse();
      expect(component.draftInterests()).toEqual(['travel']);
      expect(component.draftGoals()).toEqual(['daily_conversation']);
      expect(component.draftWeakPoints()).toEqual(['pronunciation']);
    });

    it('saves updated interests, goals, and weak points with success toast', () => {
      component.startEdit();
      component.toggleSelection(component.draftInterests, 'technology');
      component.toggleSelection(component.draftGoals, 'job_interview');
      component.toggleSelection(component.draftWeakPoints, 'grammar');

      const updatedUser: MeResponse = {
        ...initialUser,
        interests: ['travel', 'technology'],
        goals: ['daily_conversation', 'job_interview'],
        weakPoints: ['pronunciation', 'grammar'],
      };
      mockUserService.updateMe.and.returnValue(of(updatedUser));

      component.saveProfile();

      expect(mockUserService.updateMe).toHaveBeenCalledWith({
        fullName: 'Nguyen Van A',
        interests: ['travel', 'technology'],
        goals: ['daily_conversation', 'job_interview'],
        weakPoints: ['pronunciation', 'grammar'],
      });
      expect(mockAuthService.currentUser()?.interests).toEqual(['travel', 'technology']);
      expect(mockAuthService.currentUser()?.goals).toEqual(['daily_conversation', 'job_interview']);
      expect(mockAuthService.currentUser()?.weakPoints).toEqual(['pronunciation', 'grammar']);
      expect(component.editing()).toBeFalse();
      expect(mockToast.success).toHaveBeenCalledWith('Cập nhật sở thích và mục tiêu thành công');
    });

    it('handles save error from API', () => {
      component.startEdit();
      component.draftName.set('Nguyen Van B');
      mockUserService.updateMe.and.returnValue(throwError(() => ({ status: 400, error: { message: 'Invalid name' } })));

      component.saveProfile();

      expect(mockToast.error).toHaveBeenCalled();
      expect(component.saving()).toBeFalse();
    });
  });

  describe('Upload Avatar', () => {
    it('rejects files larger than 2 MB', async () => {
      const largeBlob = new Blob(['x'.repeat(2.5 * 1024 * 1024)], { type: 'image/png' });
      const event = {
        target: {
          files: [largeBlob as File],
        },
      } as unknown as Event;

      await component.onFileSelected(event);

      expect(mockToast.error).toHaveBeenCalledWith('Ảnh đại diện không được vượt quá 2 MB.');
      expect(mockUserService.uploadAvatar).not.toHaveBeenCalled();
    });

    it('uploads valid image file and updates user avatar', async () => {
      const validFile = new File(['content'], 'avatar.png', { type: 'image/png' });
      const event = {
        target: {
          files: [validFile],
        },
      } as unknown as Event;

      mockUserService.uploadAvatar.and.returnValue(of({ avatarUrl: '/uploads/avatars/new.png' }));

      await component.onFileSelected(event);

      expect(mockUserService.uploadAvatar).toHaveBeenCalledWith(validFile);
      expect(mockToast.success).toHaveBeenCalledWith('Ảnh đại diện đã được cập nhật thành công!');
      expect(mockAuthService.loadCurrentUser).toHaveBeenCalled();
    });
  });

  describe('Change Password', () => {
    it('validates password length and complexity', () => {
      component.oldPassword = 'OldPass123!';
      component.newPassword.set('123');
      component.confirmNewPassword = '123';

      component.handleChangePassword();
      expect(mockToast.error).toHaveBeenCalledWith('Mật khẩu mới phải có ít nhất 6 ký tự.');

      component.newPassword.set('123456');
      component.confirmNewPassword = '123456';
      component.handleChangePassword();
      expect(mockToast.error).toHaveBeenCalledWith(
        'Mật khẩu quá đơn giản hoặc dễ đoán (như 123456, 111111...). Vui lòng chọn mật khẩu mạnh hơn.'
      );
    });

    it('rejects if new password is identical to old password', () => {
      component.oldPassword = 'SamePassword123!';
      component.newPassword.set('SamePassword123!');
      component.confirmNewPassword = 'SamePassword123!';

      component.handleChangePassword();
      expect(mockToast.error).toHaveBeenCalledWith('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
    });

    it('rejects if confirmation password does not match', () => {
      component.oldPassword = 'OldPassword123!';
      component.newPassword.set('NewPassword123!');
      component.confirmNewPassword = 'Different123!';

      component.handleChangePassword();
      expect(mockToast.error).toHaveBeenCalledWith('Mật khẩu xác nhận không khớp.');
    });

    it('successfully changes password and resets inputs', () => {
      component.oldPassword = 'OldPassword123!';
      component.newPassword.set('NewSecurePassword123!');
      component.confirmNewPassword = 'NewSecurePassword123!';

      mockUserService.changePassword.and.returnValue(of({ message: 'Success' }));

      component.handleChangePassword();

      expect(mockUserService.changePassword).toHaveBeenCalledWith({
        oldPassword: 'OldPassword123!',
        newPassword: 'NewSecurePassword123!',
      });
      expect(mockToast.success).toHaveBeenCalledWith('Mật khẩu đã được thay đổi thành công!');
      expect(component.oldPassword).toBe('');
      expect(component.newPassword()).toBe('');
      expect(component.confirmNewPassword).toBe('');
    });
  });

  it('triggers logout on button click', async () => {
    await component.logout();
    expect(mockAuthService.logout).toHaveBeenCalled();
  });
});
