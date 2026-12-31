export type InputSignals = {
  audible?: boolean;
  dark?: boolean;
  still?: boolean;
  small?: boolean;
  faceMissing?: boolean;
  distant?: boolean;
};

export function audible(samples: Float32Array, rate: number) {
  // Sustained sound only. Music and speech cannot be distinguished here.
  const size = Math.max(1, Math.round(rate / 10));
  let blocks = 0;
  for (let i = 0; i + size <= samples.length; i += size) {
    let energy = 0;
    for (let j = i; j < i + size; j++) energy += samples[j] ** 2;
    if (energy / size > 0.0001 && ++blocks >= 4) return true;
  }
  return false;
}

export function picture(frames: number[][], width: number, height: number): InputSignals {
  if (frames.length < 3 || !frames[0].length) return {};
  const dark = frames.every(f => f.filter(v => v < 42).length > f.length * .9);
  const still = frames.slice(1).every(f =>
    f.filter((v, i) => Math.abs(v - frames[0][i]) > 14).length < f.length * .005);
  return {dark, still, small: Math.min(width, height) < 240};
}

type FaceBox = {boundingBox: {height: number}};
type Detector = {detect(source: HTMLVideoElement): Promise<FaceBox[]>};

export function framing(samples: FaceBox[][], height: number): InputSignals {
  if (samples.length < 4 || !height) return {};
  if (samples.every(f => f.length === 0)) return {faceMissing: true};
  const single = samples.filter(f => f.length === 1);
  // Never infer that the largest person is the signer in a multi-person frame.
  if (single.length >= 3 && samples.every(f => f.length <= 1) &&
      single.every(f => f[0].boundingBox.height / height < .09)) return {distant: true};
  return {};
}

export async function inspectLocal(file: File, signal: AbortSignal): Promise<InputSignals> {
  if (!file.size || signal.aborted) return {};
  const video = document.createElement("video");
  const url = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  const wait = (name: string) => new Promise<void>((resolve, reject) => {
    const done = () => {
      video.removeEventListener(name, ready);
      video.removeEventListener("error", fail);
      signal.removeEventListener("abort", fail);
    };
    function ready() { done(); resolve(); }
    function fail() { done(); reject(new Error("Sample unavailable")); }
    video.addEventListener(name, ready);
    video.addEventListener("error", fail);
    signal.addEventListener("abort", fail);
  });
  try {
    const loaded = wait("loadedmetadata");
    video.src = url;
    await loaded;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return {};
    const out: InputSignals = {};
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 64;
    const ctx = canvas.getContext("2d", {willReadFrequently: true});
    const Face = (window as unknown as {FaceDetector?: new () => Detector}).FaceDetector;
    let detector: Detector | undefined;
    try { if (Face) detector = new Face(); } catch { /* optional browser feature */ }
    const frames: number[][] = [];
    const faces: FaceBox[][] = [];
    if (ctx) for (const fraction of [.18, .42, .63, .82]) {
      if (signal.aborted) return {};
      const sought = wait("seeked");
      video.currentTime = video.duration * fraction;
      await sought;
      ctx.drawImage(video, 0, 0, 96, 64);
      const pixels = ctx.getImageData(0, 0, 96, 64).data;
      const gray: number[] = [];
      for (let i = 0; i < pixels.length; i += 4)
        gray.push(.299 * pixels[i] + .587 * pixels[i+1] + .114 * pixels[i+2]);
      frames.push(gray);
      if (detector) try {
        faces.push(await detector.detect(video));
      } catch { detector = undefined; }
    }
    Object.assign(out, picture(frames, video.videoWidth, video.videoHeight));
    Object.assign(out, framing(faces, video.videoHeight));
    if (!signal.aborted && file.size <= 20*1024*1024 && video.duration <= 120) {
      try {
        const audio = new OfflineAudioContext(1, 1, 16000);
        const buffer = await file.arrayBuffer();
        if (signal.aborted) return {};
        const data = await audio.decodeAudioData(buffer);
        out.audible = false;
        for (let channel = 0; channel < data.numberOfChannels; channel++) {
          if (audible(data.getChannelData(channel), data.sampleRate)) {
            out.audible = true;
            break;
          }
        }
      } catch { /* missing audio or unsupported codec is inconclusive */ }
    }
    return out;
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
