/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { OnboardingService } from './onboarding.service';
import { environment } from '../../../environments/environment';

describe('OnboardingService', () => {
  let service: OnboardingService;
  let httpMock: HttpTestingController;
  const base = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [OnboardingService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OnboardingService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches onboarding options and updates preferences', () => {
    service.getOptions().subscribe((res) => {
      expect(res.cefrLevels).toEqual(['A1', 'A2', 'B1']);
    });
    const optReq = httpMock.expectOne(`${base}/onboarding/options`);
    expect(optReq.request.method).toBe('GET');
    optReq.flush({ interests: [], goals: [], weakPoints: [], cefrLevels: ['A1', 'A2', 'B1'], placementQuestions: [], scriptedPrompts: [] });

    const prefs = { interests: ['travel'], goals: ['work'], weakPoints: ['fluency'] };
    service.updatePreferences(prefs).subscribe((res) => {
      expect(res.interests).toEqual(['travel']);
    });
    const prefReq = httpMock.expectOne(`${base}/me/preferences`);
    expect(prefReq.request.method).toBe('PUT');
    expect(prefReq.request.body).toEqual(prefs);
    prefReq.flush(prefs);
  });

  it('creates placement test, submits text answer, and completes placement test', () => {
    service.createPlacementTest().subscribe((res) => expect(res.id).toBe('pt-1'));
    const createReq = httpMock.expectOne(`${base}/placement-tests`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ id: 'pt-1', userId: 'u1', status: 'ACTIVE', questions: ['Q1'], createdAt: '2026-01-01T00:00:00Z' });

    const answerPayload = { requestId: 'req-1', questionIndex: 0, transcript: 'My name is An' };
    service.submitAnswer('pt-1', answerPayload).subscribe((res) => expect(res.requestId).toBe('req-1'));
    const ansReq = httpMock.expectOne(`${base}/placement-tests/pt-1/answers`);
    expect(ansReq.request.method).toBe('POST');
    expect(ansReq.request.body).toEqual(answerPayload);
    ansReq.flush({ id: 'ans-1', testId: 'pt-1', requestId: 'req-1', stage: 1, questionIndex: 0, transcript: 'My name is An', wordCount: 4, createdAt: '2026-01-01T00:00:01Z' });

    service.completePlacementTest('pt-1').subscribe((res) => expect(res.estimatedLevel).toBe('B1'));
    const compReq = httpMock.expectOne(`${base}/placement-tests/pt-1/complete`);
    expect(compReq.request.method).toBe('POST');
    compReq.flush({ testId: 'pt-1', estimatedLevel: 'B1', isInsufficientData: false, needsReassessment: false, score: 75 });
  });

  it('submits audio answer with optional promptId and responseLatencySeconds', () => {
    const wav = new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/wav' });
    service
      .submitAudioAnswer('pt-1', {
        audioWav: wav,
        requestId: 'req-audio-1',
        stage: 1,
        questionIndex: 0,
        promptId: 'prompt-1',
        responseLatencySeconds: 1.5,
      })
      .subscribe((res) => expect(res.id).toBe('ans-audio-1'));

    const req1 = httpMock.expectOne(`${base}/placement-tests/pt-1/audio-answers`);
    expect(req1.request.method).toBe('POST');
    const form1 = req1.request.body as FormData;
    expect(form1.get('request_id')).toBe('req-audio-1');
    expect(form1.get('stage')).toBe('1');
    expect(form1.get('question_index')).toBe('0');
    expect(form1.get('prompt_id')).toBe('prompt-1');
    expect(form1.get('response_latency_seconds')).toBe('1.5');
    req1.flush({ id: 'ans-audio-1', testId: 'pt-1', requestId: 'req-audio-1', stage: 1, questionIndex: 0, transcript: 'Hello', wordCount: 1, createdAt: '2026-01-01T00:00:01Z' });

    service
      .submitAudioAnswer('pt-1', {
        audioWav: wav,
        requestId: 'req-audio-2',
        stage: 2,
        questionIndex: 1,
      })
      .subscribe((res) => expect(res.id).toBe('ans-audio-2'));

    const req2 = httpMock.expectOne(`${base}/placement-tests/pt-1/audio-answers`);
    const form2 = req2.request.body as FormData;
    expect(form2.get('prompt_id')).toBeNull();
    expect(form2.get('response_latency_seconds')).toBeNull();
    req2.flush({ id: 'ans-audio-2', testId: 'pt-1', requestId: 'req-audio-2', stage: 2, questionIndex: 1, transcript: 'World', wordCount: 1, createdAt: '2026-01-01T00:00:02Z' });
  });

  it('sets level, completes onboarding, and translates text', () => {
    service.setLevel({ level: 'B2', source: 'SELF' }).subscribe((res) => expect(res.cefrLevel).toBe('B2'));
    const lvlReq = httpMock.expectOne(`${base}/me/level`);
    expect(lvlReq.request.method).toBe('PUT');
    expect(lvlReq.request.body).toEqual({ level: 'B2', source: 'SELF' });
    lvlReq.flush({ cefrLevel: 'B2', levelSource: 'SELF', needsReassessment: false });

    service.completeOnboarding().subscribe((res) => expect(res.cefrLevel).toBe('B2'));
    const doneReq = httpMock.expectOne(`${base}/me/onboarding/complete`);
    expect(doneReq.request.method).toBe('POST');
    doneReq.flush({ onboardingCompletedAt: '2026-01-01T00:00:00Z', cefrLevel: 'B2', levelSource: 'SELF', needsReassessment: false, interests: [], goals: [], weakPoints: [] });

    service.translate('How are you?').subscribe((res) => expect(res.translatedText).toBe('Bạn khỏe không?'));
    const trDefault = httpMock.expectOne(`${base}/coach/translate`);
    expect(trDefault.request.body).toEqual({ text: 'How are you?', targetLang: 'vi' });
    trDefault.flush({ originalText: 'How are you?', translatedText: 'Bạn khỏe không?' });

    service.translate('Hi', 'en').subscribe();
    const trCustom = httpMock.expectOne(`${base}/coach/translate`);
    expect(trCustom.request.body).toEqual({ text: 'Hi', targetLang: 'en' });
    trCustom.flush({ originalText: 'Hi', translatedText: 'Hi' });
  });
});
