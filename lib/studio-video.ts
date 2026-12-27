// BytFrontier web video. Canonical source in BytFrontier/libs/video.
// Call from the click handler, after revealing the stage. Never await before openFilm.
export type FilmPrompt = 'play' | 'retry' | null;
export type FilmSession = {
  retry: () => void;
  destroy: () => void;
};

type FilmOptions = {
  /** Exactly one URL, chosen once at open. */
  src: string;
  /** Insert this fresh, source-less video into the visible stage synchronously. */
  mount: (video: HTMLVideoElement) => void;
  /** Show an in-place action or clear it. Its click handler must call session.retry(). */
  prompt: (reason: FilmPrompt) => void;
};

let active: FilmSession | undefined;

export function openFilm({ src, mount, prompt }: FilmOptions): FilmSession {
  active?.destroy();
  const lifetime = new AbortController();
  let binding: AbortController | undefined;
  let current: HTMLVideoElement | undefined;
  let position = 0;
  let timer: number | undefined;
  let attempt = 0;
  let suspended = false;
  let failure: FilmPrompt = null;
  let broken = false;

  function clearTimer() {
    window.clearTimeout(timer);
  }

  function display(reason: FilmPrompt) {
    if (reason === failure) return;
    failure = reason;
    prompt(reason);
  }

  function release() {
    ++attempt;
    clearTimer();
    binding?.abort();
    const video = current;
    current = undefined;
    if (!video) return;
    video.pause();
    video.remove();
    video.removeAttribute('src');
    // Only teardown calls load(). Calling it at startup resets Safari's play request.
    video.load();
  }

  function destroy() {
    lifetime.abort();
    release();
    if (active === session) active = undefined;
  }

  function fail(video: HTMLVideoElement) {
    if (current !== video || broken) return;
    broken = true;
    clearTimer();
    video.pause();
    video.controls = false;
    // Prevent failed native controls from covering the in-page recovery action.
    video.style.visibility = 'hidden';
    display('retry');
  }

  function monitor(video: HTMLVideoElement) {
    clearTimer();
    if (document.hidden || video.ended || broken) return;
    // Slow startup is not a decoder error. Keep the request and allow late progress.
    timer = window.setTimeout(() => {
      if (video === current && !document.hidden && !video.ended) display('retry');
    }, 10000);
  }

  function play(video: HTMLVideoElement) {
    const id = ++attempt;
    display(null);
    monitor(video);
    void video.play().catch((error: DOMException) => {
      if (id !== attempt || current !== video || suspended || broken) return;
      clearTimer();
      if (!video.error && (error.name === 'NotAllowedError' || error.name === 'AbortError')) {
        if (video.paused) display('play');
        else monitor(video);
      } else {
        fail(video);
      }
    });
  }

  function start() {
    release();
    broken = false;
    suspended = false;
    const video = document.createElement('video');
    current = video;
    binding = new AbortController();
    const { signal } = binding;
    video.playsInline = true;
    video.setAttribute('webkit-playsinline', '');
    video.muted = false;
    video.preload = 'metadata';
    mount(video);
    video.addEventListener('error', () => fail(video), { signal });
    video.addEventListener(
      'loadedmetadata',
      () => {
        if (position > 0 && position < video.duration) video.currentTime = position;
      },
      { signal },
    );
    video.addEventListener(
      'playing',
      () => {
        if (broken) return;
        video.controls = true;
        display(null);
        monitor(video);
      },
      { signal },
    );
    video.addEventListener('play', () => monitor(video), { signal });
    video.addEventListener(
      'seeked',
      () => {
        if (!broken && !video.error && !video.ended) position = video.currentTime;
      },
      { signal },
    );
    video.addEventListener(
      'timeupdate',
      () => {
        if (
          broken ||
          video.paused ||
          video.seeking ||
          video.ended ||
          video.error ||
          video.currentTime === position ||
          video.readyState < 2
        )
          return;
        position = video.currentTime;
        display(null);
        monitor(video);
      },
      { signal },
    );
    video.addEventListener(
      'pause',
      () => {
        if (!video.paused || video.error || broken) return;
        clearTimer();
        if (!video.controls && !suspended && !video.ended) display('play');
      },
      { signal },
    );
    video.addEventListener(
      'ended',
      () => {
        position = 0;
        clearTimer();
        display(null);
      },
      { signal },
    );
    video.src = src;
    play(video);
  }

  function retry() {
    const video = current;
    if (!video) return;
    // A denied gesture retains its buffer. A failed decoder gets a fresh element
    // and the same URL. Neither path changes orientation or silently switches files.
    if (!broken && !video.error && video.paused) play(video);
    else start();
  }

  function suspend() {
    if (!current || current.paused || current.ended || broken) return;
    suspended = true;
    clearTimer();
    current.pause();
  }

  function resume() {
    if (!current || !suspended || document.hidden || broken) return;
    suspended = false;
    if (current.paused) play(current);
  }

  const session = { retry, destroy };
  active = session;
  const { signal } = lifetime;
  for (const el of document.querySelectorAll<HTMLMediaElement>('audio,video')) {
    if (!el.paused) el.pause();
  }
  // Visibility observers can request a background loop while a dialog is up.
  document.addEventListener(
    'play',
    (event) => {
      if (
        event.target instanceof HTMLMediaElement &&
        event.target !== current &&
        current &&
        !current.paused
      )
        event.target.pause();
    },
    { capture: true, signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) suspend();
      else resume();
    },
    { signal },
  );
  window.addEventListener('pagehide', suspend, { signal });
  window.addEventListener('pageshow', resume, { signal });
  start();
  return session;
}
