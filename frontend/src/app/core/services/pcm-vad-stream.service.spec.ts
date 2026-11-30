/// <reference types="jasmine" />
import { PcmVadStreamService } from './pcm-vad-stream.service';

describe('PcmVadStreamService turn detection', () => {
  let service: PcmVadStreamService;
  let processor: ScriptProcessorNode;
  let now: number;
  let onSpeechStart: jasmine.Spy;
  let onSpeechEnd: jasmine.Spy;

  beforeEach(async () => {
    service = new PcmVadStreamService();
    processor = jasmine.createSpyObj<ScriptProcessorNode>('processor', ['connect', 'disconnect']);
    const source = jasmine.createSpyObj<MediaStreamAudioSourceNode>('source', ['connect']);
    const stream = jasmine.createSpyObj<MediaStream>('stream', ['getTracks']);
    stream.getTracks.and.returnValue([]);
    spyOn(navigator.mediaDevices, 'getUserMedia').and.resolveTo(stream);
    spyOn(window, 'AudioContext').and.returnValue({
      sampleRate: 16000,
      createMediaStreamSource: () => source,
      createScriptProcessor: () => processor,
      close: () => Promise.resolve(),
    } as unknown as AudioContext);
    now = 0;
    spyOn(performance, 'now').and.callFake(() => now);
    onSpeechStart = jasmine.createSpy('onSpeechStart');
    onSpeechEnd = jasmine.createSpy('onSpeechEnd');
    await service.start({ onSpeechStart, onSpeechEnd, onAudioChunk: () => undefined });
  });

  afterEach(() => service.stop());

  function frame(atMs: number, amplitude: number): void {
    now = atMs;
    const samples = new Float32Array(2048).fill(amplitude);
    processor.onaudioprocess?.({
      inputBuffer: { getChannelData: () => samples },
    } as unknown as AudioProcessingEvent);
  }

  it('keeps one turn across a pause longer than the old silence window', () => {
    frame(0, 0.1);
    frame(128, 0.1);
    frame(256, 0);
    frame(1152, 0);
    expect(onSpeechEnd).not.toHaveBeenCalled();

    frame(1280, 0.1);
    frame(1408, 0);
    frame(2816, 0);
    expect(onSpeechStart).toHaveBeenCalledOnceWith(false);
    expect(onSpeechEnd).toHaveBeenCalledTimes(1);
  });

  it('retains a hesitation extension even if it arrives before the next capture starts', () => {
    service.extendSilenceWindow(2200);
    frame(0, 0.1);
    frame(128, 0.1);
    frame(256, 0);
    frame(1664, 0);
    expect(onSpeechEnd).not.toHaveBeenCalled();

    frame(2560, 0);
    expect(onSpeechEnd).toHaveBeenCalledTimes(1);
  });
});
