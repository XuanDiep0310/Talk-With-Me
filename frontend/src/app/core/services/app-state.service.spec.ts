/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { AppStateService, RoleplayResult } from './app-state.service';
import type { AiCoachCompletedSession, Scenario, User } from '../models/app.models';

describe('AppStateService', () => {
  let routerEvents$: Subject<unknown>;
  let routerSpy: { navigateByUrl: jasmine.Spy; events: Subject<unknown> };

  const sampleUser: User = {
    name: 'Tran Gia Bao',
    email: 'bao@example.com',
    level: 'B1',
    xp: 250,
    streak: 3,
    avatar: '',
    interests: ['Travel'],
    goals: ['Fluency'],
    weaknesses: ['Pronunciation'],
  };

  const sampleScenario: Scenario = {
    id: 'scen-1',
    title: 'Ordering Coffee',
    category: 'daily',
    level: 'A2',
    duration: '10m',
    description: 'Order a drink',
    objectives: ['Order'],
    vocabulary: [],
    image: '',
  };

  function createService(): AppStateService {
    routerEvents$ = new Subject<unknown>();
    routerSpy = {
      navigateByUrl: jasmine.createSpy('navigateByUrl').and.resolveTo(true),
      events: routerEvents$,
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [AppStateService, { provide: Router, useValue: routerSpy }],
    });
    return TestBed.inject(AppStateService);
  }

  beforeEach(() => {
    window.localStorage.clear();
    spyOn(window, 'scrollTo');
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('theme-dark');
  });

  it('initializes defaults when localStorage is empty and recovers from corrupted JSON', () => {
    window.localStorage.setItem('talk-with-me.mock-user', '{invalid');
    window.localStorage.setItem('talk-with-me.mock-settings', '{invalid');
    window.localStorage.setItem('talk-with-me.selected-topic', '{invalid');

    const service = createService();
    expect(service.user()).toBeNull();
    expect(service.isLoggedIn()).toBeFalse();
    expect(service.appUser().name).toBeTruthy();
    expect(service.userInitials().length).toBe(2);
    expect(service.userXpLevelProgress()).toBeGreaterThanOrEqual(0);
    expect(service.latestAiCoachSession()).toBeNull();
    expect(service.selectedTopic()).toBeNull();
    expect(service.settings().theme).toBe('light');
  });

  it('restores legacy settings and sanitizes invalid setting fields', () => {
    window.localStorage.setItem(
      'talk-with-me.settings',
      JSON.stringify({
        notifications: false,
        dailyReminder: 'bad',
        aiVoice: 'male',
        aiSpeed: 'invalid',
        theme: 'dark',
      })
    );
    window.localStorage.setItem('talk-with-me.mock-user', JSON.stringify(sampleUser));

    const service = createService();
    TestBed.flushEffects();

    expect(service.user()?.email).toBe('bao@example.com');
    expect(service.isLoggedIn()).toBeTrue();
    expect(service.settings()).toEqual({
      notifications: false,
      dailyReminder: true,
      aiVoice: 'male',
      aiSpeed: 'normal',
      theme: 'dark',
    });
    expect(document.documentElement.classList.contains('theme-dark')).toBeTrue();
  });

  it('syncs currentPage on NavigationEnd and navigates with go()', async () => {
    const service = createService();

    routerEvents$.next(new NavigationEnd(1, '/dashboard', '/dashboard'));
    expect(service.currentPage()).toBe('dashboard');

    routerEvents$.next(new NavigationEnd(2, '/', '/'));
    expect(service.currentPage()).toBe('landing');

    routerEvents$.next(new NavigationEnd(3, '/unknown-page', '/unknown-page'));
    expect(service.currentPage()).toBe('landing');

    await service.go('scenarios');
    expect(service.currentPage()).toBe('scenarios');
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/scenarios');

    await service.go('landing');
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('handles login, register, logout, profile update, gamification, and settings persistence', () => {
    const service = createService();

    service.login();
    expect(service.isLoggedIn()).toBeTrue();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/dashboard');

    service.register(sampleUser);
    expect(service.user()?.name).toBe('Tran Gia Bao');
    expect(service.totalXp()).toBe(250);
    expect(service.currentStreak()).toBe(3);
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/onboarding');

    service.updateGamification(1400, 8, 'B2');
    expect(service.totalXp()).toBe(1400);
    expect(service.currentStreak()).toBe(8);
    expect(service.user()?.level).toBe('B2');
    expect(service.userXpLevelProgress()).toBe(40);

    service.updateGamification(1500, 9);
    expect(service.totalXp()).toBe(1500);

    service.requestGamificationRefresh();
    expect(service.gamificationRefreshTick()).toBe(1);

    service.updateUserProfile({
      name: 'New Name',
      interests: ['Music'],
      goals: ['Interview'],
      avatar: '/a.png',
    });
    expect(service.user()?.name).toBe('New Name');
    expect(service.user()?.interests).toEqual(['Music']);

    service.updateSettings({ theme: 'system', aiSpeed: 'fast' });
    TestBed.flushEffects();
    expect(service.settings().aiSpeed).toBe('fast');

    service.logout();
    expect(service.user()).toBeNull();
    expect(window.localStorage.getItem('talk-with-me.mock-user')).toBeNull();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/');

    // Update gamification with level when user is null falls back to MOCK_USER
    service.updateGamification(50, 1, 'A2');
    expect(service.user()?.level).toBe('A2');
  });

  it('handles AI Coach topic selection, drafts, and completing sessions with deduplication', () => {
    const service = createService();
    service.setUser(sampleUser);

    service.startAiCoachSession('Non-Existent Topic');
    expect(service.selectedTopicId()).toBeNull();

    service.startAiCoachSession('Giới thiệu bản thân');
    expect(service.selectedTopicId()).toBe('Giới thiệu bản thân');
    expect(service.selectedTopic()).toBe('Giới thiệu bản thân');
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/ai-coach-session');

    service.saveAiSessionDraft({
      topic: 'Giới thiệu bản thân',
      startedAt: 1000,
      elapsed: 45,
      transcript: [{ id: 1, speaker: 'User', text: 'Hello', time: '00:05' }],
      turn: 1,
    });
    expect(service.aiSessionDraft()?.turn).toBe(1);

    const session: AiCoachCompletedSession = {
      id: 'coach-sess-1',
      topic: 'Giới thiệu bản thân',
      type: 'AI Coach',
      date: 'Hôm nay',
      duration: '10 phút',
      score: 85,
      emoji: '🎙️',
      completedAt: '2026-12-16T08:00:00Z',
      xp: 100,
      status: 'completed',
      overallScore: 85,
      skills: [
        { label: 'Fluency', score: 88 },
        { label: 'Pronunciation', score: 82 },
      ],
      strengths: ['Clear'],
      improvements: ['Pacing'],
    };

    service.completeAiCoachSession(session);
    expect(service.completedAiCoachSessions().length).toBe(1);
    expect(service.latestAiCoachSession()?.id).toBe('coach-sess-1');
    expect(service.aiSessionDraft()).toBeNull();
    expect(service.totalXp()).toBe(350);

    // Duplicate session id is ignored
    service.completeAiCoachSession(session);
    expect(service.completedAiCoachSessions().length).toBe(1);
  });

  it('handles scenario selection, roleplay completion (PASS & NOT PASSED), and streak transitions', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    window.localStorage.setItem('talk-with-me.last-learning-date', JSON.stringify(yesterdayKey));

    const service = createService();
    service.setUser(sampleUser);

    service.selectScenario(sampleScenario);
    expect(service.selectedScenario()?.id).toBe('scen-1');
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/scenario-detail');

    const failResult: RoleplayResult = {
      scenarioId: 'scen-1',
      scenarioTitle: 'Ordering Coffee',
      tasks: [{ id: 1, label: 'Order', pass: false }],
      passCount: 0,
      totalTasks: 1,
      xp: 0,
      status: 'NOT PASSED',
      completedAt: '2026-12-16T09:00:00Z',
    };
    service.completeRoleplay(failResult);
    expect(service.completedScenarioIds()).toEqual([]);

    const passResult: RoleplayResult = {
      scenarioId: 'scen-1',
      scenarioTitle: 'Ordering Coffee',
      tasks: [{ id: 1, label: 'Order', pass: true }],
      passCount: 1,
      totalTasks: 1,
      xp: 300,
      status: 'PASS',
      completedAt: '2026-12-16T09:05:00Z',
    };
    service.completeRoleplay(passResult);
    expect(service.completedScenarioIds()).toEqual(['scen-1']);
    // Consecutive day increments streak from 3 -> 4
    expect(service.currentStreak()).toBe(4);
    expect(service.totalXp()).toBe(550);

    // Completing same scenario again keeps unique scenarioIds & handles 0 totalTasks
    service.selectedScenario.set(null);
    service.completeRoleplay({
      ...passResult,
      totalTasks: 0,
      xp: 0,
      completedAt: '2026-12-16T09:10:00Z',
    });
    expect(service.completedScenarioIds()).toEqual(['scen-1']);

    // Streak reset when lastLearningDate is older than yesterday
    service.lastLearningDate.set('2020-01-01');
    service.recordActivity({
      id: 'act-old-streak',
      type: 'SCENARIO',
      title: 'Old Streak Test',
      topic: 'Old Streak Test',
      completedAt: '2026-12-16T10:00:00Z',
      date: 'Hôm nay',
      duration: '5m',
      score: 90,
      emoji: '🎭',
      xp: 50,
      status: 'completed',
    });
    expect(service.currentStreak()).toBe(1);
  });

  it('gracefully handles localStorage write exceptions', () => {
    const service = createService();
    spyOn(window.localStorage, 'setItem').and.throwError('QuotaExceededError');

    expect(() => service.updateSettings({ aiVoice: 'neutral' })).not.toThrow();
    expect(() =>
      service.saveAiSessionDraft({
        topic: 'Test',
        startedAt: 1,
        elapsed: 1,
        transcript: [],
        turn: 0,
      })
    ).not.toThrow();
    expect(() => service.selectScenario(sampleScenario)).not.toThrow();
  });
});
