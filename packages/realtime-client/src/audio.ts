export type AudioSinkOptions = {
  /** Optional existing element; if omitted one is created and attached to DOM body */
  element?: HTMLAudioElement;
  /** Whether to auto-play when a remote track arrives */
  autoPlay?: boolean;
};

export class RemoteAudioSink {
  private element: HTMLAudioElement;
  private stream: MediaStream;

  constructor(opts: AudioSinkOptions = {}) {
    this.element = opts.element ?? document.createElement("audio");
    this.element.autoplay = opts.autoPlay ?? true;
    this.element.playsInline = true;
    this.element.controls = false;
    if (!opts.element) {
      // Attach to DOM in a subtle way so audio can play
      this.element.style.display = "none";
      document.body.appendChild(this.element);
    }
    this.stream = new MediaStream();
    this.element.srcObject = this.stream;
  }

  attachTrack(track: MediaStreamTrack) {
    this.stream.addTrack(track);
  }

  clear() {
    for (const t of this.stream.getTracks()) this.stream.removeTrack(t);
  }

  get audioElement(): HTMLAudioElement {
    return this.element;
  }
}

