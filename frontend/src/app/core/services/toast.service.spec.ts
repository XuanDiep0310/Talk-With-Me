/// <reference types="jasmine" />
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ToastService] });
    service = TestBed.inject(ToastService);
  });

  it('adds info toast by default and auto-dismisses after duration', fakeAsync(() => {
    service.show('Default notice');
    expect(service.toasts().length).toBe(1);
    expect(service.toasts()[0].type).toBe('info');
    expect(service.toasts()[0].message).toBe('Default notice');

    tick(3500);
    expect(service.toasts().length).toBe(0);
  }));

  it('supports success, error, and info shortcuts with custom durations', fakeAsync(() => {
    service.success('Saved');
    service.error('Failed');
    service.info('Tip', 1000);
    expect(service.toasts().map((t) => t.type)).toEqual(['success', 'error', 'info']);

    tick(1000);
    expect(service.toasts().map((t) => t.type)).toEqual(['success', 'error']);

    tick(2500);
    expect(service.toasts().map((t) => t.type)).toEqual(['error']);

    tick(500);
    expect(service.toasts().length).toBe(0);
  }));

  it('does not auto-dismiss when duration is 0 and supports manual dismiss', fakeAsync(() => {
    service.show('Sticky alert', 'error', 0);
    const id = service.toasts()[0].id;

    tick(10000);
    expect(service.toasts().length).toBe(1);

    service.dismiss(id);
    expect(service.toasts().length).toBe(0);
  }));
});
