/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CoachService } from './coach.service';
import { environment } from '../../../environments/environment';

describe('CoachService', () => {
  let service: CoachService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CoachService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CoachService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches coach topics without query param when q is empty or whitespace', () => {
    service.getTopics('   ').subscribe((res) => {
      expect(res.totalTopics).toBe(2);
    });

    const req = httpMock.expectOne((r) => r.url === `${apiUrl}/coach/topics` && !r.params.has('q'));
    expect(req.request.method).toBe('GET');
    req.flush({ recommended: [], groups: [], totalTopics: 2 });
  });

  it('fetches coach topics with trimmed query param', () => {
    service.getTopics('  travel  ').subscribe((res) => {
      expect(res.totalTopics).toBe(1);
    });

    const req = httpMock.expectOne(
      (r) => r.url === `${apiUrl}/coach/topics` && r.params.get('q') === 'travel'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ recommended: [], groups: [], totalTopics: 1 });
  });

  it('creates a coach session with optional topicId', () => {
    service.createSession('topic-1').subscribe((res) => {
      expect(res.id).toBe('sess-1');
    });
    const req1 = httpMock.expectOne(`${apiUrl}/coach/sessions`);
    expect(req1.request.method).toBe('POST');
    expect(req1.request.body).toEqual({ topicId: 'topic-1' });
    req1.flush({ id: 'sess-1', type: 'COACH', userId: 'u1', level: 'B1', status: 'CREATED', durationSeconds: 0, spokenSeconds: 0, transcripts: [] });

    service.createSession().subscribe((res) => {
      expect(res.id).toBe('sess-2');
    });
    const req2 = httpMock.expectOne(`${apiUrl}/coach/sessions`);
    expect(req2.request.body).toEqual({ topicId: null });
    req2.flush({ id: 'sess-2', type: 'COACH', userId: 'u1', level: 'B1', status: 'CREATED', durationSeconds: 0, spokenSeconds: 0, transcripts: [] });
  });

  it('gets session details, transcripts, and appends transcript segments', () => {
    service.getSession('sess-1').subscribe((res) => expect(res.id).toBe('sess-1'));
    const getReq = httpMock.expectOne(`${apiUrl}/coach/sessions/sess-1`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush({ id: 'sess-1', type: 'COACH', userId: 'u1', level: 'B1', status: 'ACTIVE', durationSeconds: 10, spokenSeconds: 5, transcripts: [] });

    const segment = { id: 'seg-1', speaker: 'USER' as const, text: 'Hello coach', startMs: 0, endMs: 1200, isFinal: true };
    service.addTranscript('sess-1', segment).subscribe((res) => expect(res.id).toBe('seg-1'));
    const addReq = httpMock.expectOne(`${apiUrl}/coach/sessions/sess-1/transcript`);
    expect(addReq.request.method).toBe('POST');
    expect(addReq.request.body).toEqual(segment);
    addReq.flush({ ...segment, sessionId: 'sess-1', seq: 1 });

    service.listTranscripts('sess-1').subscribe((items) => expect(items.length).toBe(1));
    const listDefaultReq = httpMock.expectOne(
      (r) => r.url === `${apiUrl}/coach/sessions/sess-1/transcript` && r.params.get('afterSeq') === '0'
    );
    expect(listDefaultReq.request.method).toBe('GET');
    listDefaultReq.flush([{ ...segment, sessionId: 'sess-1', seq: 1 }]);

    service.listTranscripts('sess-1', 5).subscribe((items) => expect(items.length).toBe(0));
    const listAfterReq = httpMock.expectOne(
      (r) => r.url === `${apiUrl}/coach/sessions/sess-1/transcript` && r.params.get('afterSeq') === '5'
    );
    listAfterReq.flush([]);
  });

  it('ends session, fetches feedback, retries feedback, gets WS ticket, translates, and gets suggestions', () => {
    service.endSession('sess-1').subscribe((res) => expect(res.status).toBe('ENDED'));
    const endDefault = httpMock.expectOne(`${apiUrl}/coach/sessions/sess-1/end`);
    expect(endDefault.request.body).toEqual({ reason: 'USER_REQUESTED' });
    endDefault.flush({ id: 'sess-1', status: 'ENDED', durationSeconds: 60, spokenSeconds: 30 });

    service.endSession('sess-1', 'TIMEOUT').subscribe();
    const endCustom = httpMock.expectOne(`${apiUrl}/coach/sessions/sess-1/end`);
    expect(endCustom.request.body).toEqual({ reason: 'TIMEOUT' });
    endCustom.flush({ id: 'sess-1', status: 'ENDED', durationSeconds: 60, spokenSeconds: 30 });

    service.getFeedback('sess-1').subscribe((res) => expect(res.status).toBe('FEEDBACK_READY'));
    const fbReq = httpMock.expectOne(`${apiUrl}/coach/sessions/sess-1/feedback`);
    expect(fbReq.request.method).toBe('GET');
    fbReq.flush({ sessionId: 'sess-1', status: 'FEEDBACK_READY', overallScore: 80, partial: false, retryable: false, skills: [], strengths: [], improvements: [] });

    service.retryFeedback('sess-1').subscribe((res) => expect(res.status).toBe('PENDING'));
    const retryReq = httpMock.expectOne(`${apiUrl}/coach/sessions/sess-1/feedback/retry`);
    expect(retryReq.request.method).toBe('POST');
    retryReq.flush({ sessionId: 'sess-1', status: 'PENDING', overallScore: null, partial: false, retryable: true, skills: [], strengths: [], improvements: [] });

    service.getWsTicket().subscribe((res) => expect(res.ticket).toBe('tk-1'));
    const ticketReq = httpMock.expectOne(`${apiUrl}/ws-tickets`);
    expect(ticketReq.request.method).toBe('POST');
    ticketReq.flush({ ticket: 'tk-1', expiresIn: 30 });

    service.translate('Good morning').subscribe((res) => expect(res.translatedText).toBe('Chào buổi sáng'));
    const trDefault = httpMock.expectOne(`${apiUrl}/coach/translate`);
    expect(trDefault.request.body).toEqual({ text: 'Good morning', targetLang: 'vi' });
    trDefault.flush({ originalText: 'Good morning', translatedText: 'Chào buổi sáng' });

    service.translate('Hello', 'fr').subscribe();
    const trCustom = httpMock.expectOne(`${apiUrl}/coach/translate`);
    expect(trCustom.request.body).toEqual({ text: 'Hello', targetLang: 'fr' });
    trCustom.flush({ originalText: 'Hello', translatedText: 'Bonjour' });

    service.getSuggestions('sess-1').subscribe((res) => expect(res.suggestions.length).toBe(1));
    const sugReq = httpMock.expectOne(`${apiUrl}/coach/sessions/sess-1/suggestions`);
    expect(sugReq.request.method).toBe('GET');
    sugReq.flush({ sessionId: 'sess-1', level: 'B1', suggestions: [{ text: 'I enjoy reading', translation: 'Tôi thích đọc sách' }] });
  });
});
