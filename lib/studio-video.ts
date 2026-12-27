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
  /** Present an end card. Use the native ended event for completion analytics. */
  onFinish?: (video: HTMLVideoElement) => void;
};

let active: FilmSession | undefined;

// A silent scene only needs startup recovery. User-selected films can also
// retain their position if a fully buffered decoder stops later.
export function watchFirstFrame(video: HTMLVideoElement, resume: () => void) {
  return watchBufferedPlayback(video, resume);
}

function watchBufferedPlayback(
  video: HTMLVideoElement,
  resume: () => void,
  savePosition?: (time: number) => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  let startTimer: number | undefined;
  let stallTimer: number | undefined;
  function cancel() {
    window.clearTimeout(startTimer);
    window.clearTimeout(stallTimer);
    controller.abort();
  }
  video.addEventListener(
    'playing',
    () => {
      if (!video.getVideoPlaybackQuality) return cancel();
      const src = video.src;
      let waking = false;
      video.addEventListener(
        'pause',
        () => {
          // pause() queues an event. A viewer's pause must still win if it
          // arrives before our own pause event is delivered.
          if (!waking && video.paused) cancel();
        },
        { signal },
      );
      for (const event of ['seeking', 'emptied', 'error', 'ended']) {
        video.addEventListener(event, cancel, { signal });
      }
      const active = () =>
        !signal.aborted &&
        !document.hidden &&
        video.isConnected &&
        video.src === src &&
        !video.paused &&
        !video.ended &&
        !video.error &&
        !video.seeking &&
        video.playbackRate !== 0;
      const complete = () =>
        video.buffered.length === 1 &&
        video.buffered.start(0) <= 0.05 &&
        video.buffered.end(0) >= video.duration - 0.01;
      const frames = () => video.getVideoPlaybackQuality().totalVideoFrames;
      function reset() {
        cancel();
        video.load();
        resume();
      }
      // A decoder can stay frozen through both the end of the transfer and
      // another "playing" event. Only arm this check after an interruption.
      if (savePosition) {
        let interrupted = false;
        let awaitingBytes = false;
        let triedResume = false;
        let transfers = 0;
        const observe = (grace = false): void => {
          window.clearTimeout(stallTimer);
          stallTimer = undefined;
          if (!active()) return;
          const at = video.currentTime;
          if (video.duration - at < 0.15) return;
          const count = frames();
          const atTransfer = transfers;
          const full = complete();
          awaitingBytes = !grace && !full;
          stallTimer = window.setTimeout(() => {
            stallTimer = undefined;
            if (!active()) return;
            const elapsed = Math.abs(video.currentTime - at);
            const decoded = frames() !== count;
            // Allow a late frame, a late TimeRanges update, or a fresh
            // "playing" notification another window to settle. Playback can
            // advance briefly and then freeze without another waiting event.
            if (
              grace ||
              !full ||
              !complete() ||
              atTransfer !== transfers ||
              video.readyState < 2 ||
              decoded ||
              elapsed > 0.001
            )
              return observe();
            // A fully ready decoder may just need its clock restarted.
            // Try the existing buffer once before load() can fetch it again.
            if (!triedResume && at > 0.12 && video.readyState === 4 && video.playbackRate === 1) {
              triedResume = true;
              waking = true;
              video.pause();
              waking = false;
              resume();
              return observe(true);
            }
            savePosition(at);
            reset();
          }, 1500);
        };
        const wait = () => {
          interrupted = true;
          if (stallTimer === undefined) observe();
        };
        const checkBuffer = () => {
          if (interrupted && (stallTimer === undefined || (awaitingBytes && complete()))) observe();
        };
        video.addEventListener('waiting', wait, { signal });
        video.addEventListener('stalled', wait, { signal });
        video.addEventListener(
          'progress',
          () => {
            // Chromium can estimate the end of a progressive range as the
            // full duration while the last bytes are still in flight. Give
            // that transfer time to finish even if the range stops growing.
            if (video.networkState === 2) transfers++;
            checkBuffer();
          },
          { signal },
        );
        video.addEventListener('suspend', checkBuffer, { signal });
        // A buffer hold can finish without another waiting or playing event.
        video.addEventListener('ratechange', checkBuffer, { signal });
        video.addEventListener(
          'playing',
          () => {
            if (interrupted) observe(true);
          },
          { signal },
        );
      }
      // Never call load() on the tap or during a normal network wait. Both
      // guards share one reset budget and the original, visible element.
      if (frames() > 1 || video.currentTime > 0.12) return;
      const bufferedEnd = () => (video.buffered.length ? video.buffered.end(0) : 0);
      let previousEnd = bufferedEnd();
      function checkStart() {
        if (!active() || video.currentTime > 0.12 || frames() > 1) return;
        const end = bufferedEnd();
        // Firefox may signal playing with only 150 ms buffered. A live
        // transfer can still be filling the first GOP. Preserve that request.
        const growing = video.networkState === 2 && end > previousEnd;
        if (!complete() && (growing || video.readyState < 4)) {
          previousEnd = end;
          startTimer = window.setTimeout(checkStart, 2000);
          return;
        }
        if (video.readyState < 2 || end < 0.6 || video.buffered.start(0) > video.currentTime + 0.05)
          return;
        reset();
      }
      startTimer = window.setTimeout(checkStart, 2000);
    },
    { once: true, signal },
  );
  return cancel;
}

// Firefox can skip ahead to the next keyframe with the sound still playing.
// WebKitGTK and WPE can stop decoding short clips after an underrun. Limit
// their workaround to Linux WebKit. Apple platforms use their native clock.
function watchFilmBuffer(video: HTMLVideoElement, lifetime: AbortSignal, progress: () => void) {
  const firefox = /\bFirefox\//.test(navigator.userAgent);
  const linuxWebKit =
    navigator.platform?.startsWith('Linux') &&
    /AppleWebKit\//.test(navigator.userAgent) &&
    !/Android|Chrom(?:e|ium)\//.test(navigator.userAgent);
  if (!firefox && !linuxWebKit) return;
  const requested = performance.now();
  const watcher = new AbortController();
  const { signal } = watcher;
  let poll: number | undefined;
  let deadline: number | undefined;
  let idle: number | undefined;
  let opening = false;
  // Choose this after metadata is available. With 1080p video a short
  // lead can run out during the second GOP while audio continues.
  let openingLead = 1.6;
  let openingLimit = 1250;

  function bufferedUntil() {
    const ranges = video.buffered;
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= video.currentTime + 0.05 && ranges.end(i) >= video.currentTime)
        return ranges.end(i);
    }
    return 0;
  }
  function release() {
    if (poll === undefined) return;
    window.clearInterval(poll);
    window.clearTimeout(deadline);
    window.clearTimeout(idle);
    poll = undefined;
    opening = false;
    // Never change a speed the viewer selected or restart a paused video.
    if (video.playbackRate === 0) video.playbackRate = 1;
  }
  function stop() {
    watcher.abort();
    release();
  }
  function check() {
    if (poll === undefined) return;
    if (video.playbackRate !== 0) return stop();
    if (opening) {
      if (bufferedUntil() >= openingLead) release();
    } else if (bufferedUntil() >= video.duration - 0.05) stop();
  }
  function keepAlive() {
    if (linuxWebKit && poll !== undefined) {
      window.clearTimeout(idle);
      idle = window.setTimeout(stop, 4800);
    }
  }
  function hold(atStart: boolean) {
    if (video.playbackRate !== 1 || video.paused || video.seeking || video.ended || video.error)
      return stop();
    try {
      video.playbackRate = 0;
    } catch {
      return stop();
    }
    opening = atStart;
    // TimeRanges can update just after the final progress event.
    poll = window.setInterval(check, atStart ? 90 : 150);
    deadline = atStart
      ? window.setTimeout(release, openingLimit)
      : window.setTimeout(stop, linuxWebKit ? 31000 : 25000);
    keepAlive();
  }
  function approachEnd() {
    if (poll !== undefined || video.paused || video.seeking || video.error || video.ended) return;
    const remaining = video.duration - video.currentTime;
    if (!(remaining > 0.5 && remaining <= 8)) return;
    if (bufferedUntil() >= video.duration - 0.05) return stop();
    hold(false);
  }
  function underrun() {
    if (video.paused || video.seeking || video.error || video.ended) return;
    video.addEventListener('progress', progress, { signal });
    if (linuxWebKit) video.addEventListener('progress', keepAlive, { signal });
    video.addEventListener('timeupdate', approachEnd, { signal });
    approachEnd();
  }
  lifetime.addEventListener('abort', stop, { once: true });
  // An empty initial request can be replaced before the first frame.
  // Only a later pause or reset ends the tail guard.
  video.addEventListener(
    'playing',
    () => {
      if (linuxWebKit && !(video.duration <= 8)) return stop();
      for (const event of ['pause', 'seeking', 'error', 'emptied', 'ended'])
        video.addEventListener(event, stop, { signal });
      video.addEventListener('ratechange', check, { signal });
      video.addEventListener('waiting', underrun, { signal, once: true });
      // A slow Firefox start with less than one GOP can skip the entire
      // second and third seconds without ever reporting an underrun.
      if (video.videoWidth * video.videoHeight >= 1920 * 1080) {
        openingLead = 3.4;
        openingLimit = 4300;
      }
      if (
        firefox &&
        video.duration > 8 &&
        video.currentTime <= 0.12 &&
        performance.now() - requested >= 275 &&
        bufferedUntil() < openingLead
      )
        hold(true);
    },
    { signal, once: true },
  );
}

// On an idle connection a browser can signal stalled before any response,
// then wait indefinitely or report an unsupported format. A quick load()
// can select another stale connection. Give the browser time to retire it.
function watchInitialRequest(video: HTMLVideoElement, signal: AbortSignal, reload: () => void) {
  let timer: number | undefined;
  let settled = false;
  function stop() {
    settled = true;
    window.clearTimeout(timer);
    timer = undefined;
  }
  function empty() {
    return (
      !settled &&
      video.isConnected &&
      !video.controls &&
      !video.readyState &&
      !video.buffered.length &&
      !document.hidden
    );
  }
  function retry() {
    if (timer === undefined || !empty()) return false;
    stop();
    reload();
    return true;
  }
  signal.addEventListener('abort', stop, { once: true });
  for (const event of ['progress', 'loadedmetadata', 'pause', 'playing', 'seeking', 'emptied'])
    video.addEventListener(event, stop, { once: true, signal });
  video.addEventListener(
    'stalled',
    () => {
      if (!empty() || video.networkState !== 2 || video.paused || video.error) return;
      timer = window.setTimeout(() => {
        if (!video.paused && video.networkState === 2) retry();
        else stop();
      }, 30000);
    },
    { once: true, signal },
  );
  return retry;
}

export function openFilm({ src, mount, prompt, onFinish }: FilmOptions): FilmSession {
  active?.destroy();
  const lifetime = new AbortController();
  let binding: AbortController | undefined;
  let recoverEmpty: (() => boolean) | undefined;
  let current: HTMLVideoElement | undefined;
  let position = 0;
  let timer: number | undefined;
  let attempt = 0;
  let suspended = false;
  let failure: FilmPrompt = null;
  let broken = false;
  let finished = false;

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
    recoverEmpty = undefined;
    const video = current;
    current = undefined;
    if (!video) return;
    video.pause();
    video.remove();
    video.removeAttribute('src');
    // Release the detached decoder. Never call load() during the initial tap.
    video.load();
  }

  function destroy() {
    lifetime.abort();
    release();
    if (active === session) active = undefined;
  }

  function fail(video: HTMLVideoElement, rejected = false) {
    if (current !== video || broken) return;
    // The initial play promise may reject before the native error event.
    // Resolve both through the same guard before hiding the failed surface.
    if ((video.error || rejected) && recoverEmpty?.()) return;
    broken = true;
    clearTimer();
    video.pause();
    video.controls = false;
    // Prevent failed native controls from covering the in-page recovery action.
    video.style.visibility = 'hidden';
    display('retry');
  }

  function finish(video: HTMLVideoElement) {
    if (current !== video || finished || broken) return;
    finished = true;
    clearTimer();
    position = 0;
    if (!video.ended && !video.paused) video.pause();
    display(null);
    onFinish?.(video);
  }

  // WebKit can display the last picture and consume the audio without firing
  // ended. Require a played interval through the last frame, not just a seek.
  function lastFrame(video: HTMLVideoElement) {
    const left = video.duration - video.currentTime;
    if (
      !(left >= 0 && left <= 0.042) ||
      video.paused ||
      video.seeking ||
      video.error ||
      video.readyState < 2 ||
      video.playbackRate <= 0
    )
      return false;
    const played = video.played;
    const i = played.length - 1;
    return (
      i >= 0 && played.end(i) >= video.duration - 0.042 && played.end(i) - played.start(i) >= 0.15
    );
  }

  function monitor(video: HTMLVideoElement) {
    clearTimer();
    if (document.hidden || video.ended || broken || finished) return;
    const at = video.currentTime;
    const final = lastFrame(video);
    // The manual retry stays available even during a long wait for headers.
    timer = window.setTimeout(
      () => {
        if (video !== current || document.hidden || video.ended || finished || broken) return;
        if (lastFrame(video)) {
          if (!final || at !== video.currentTime) return monitor(video);
          return finish(video);
        }
        if (final) return monitor(video);
        display('retry');
      },
      final ? 1500 : 10000,
    );
  }

  function play(video: HTMLVideoElement) {
    const id = ++attempt;
    finished = false;
    display(null);
    monitor(video);
    void video.play().catch((error: DOMException) => {
      if (id !== attempt || current !== video || suspended || broken) return;
      clearTimer();
      if (!video.error && (error.name === 'NotAllowedError' || error.name === 'AbortError')) {
        if (video.paused) display('play');
        else monitor(video);
      } else {
        fail(video, true);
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
    watchFilmBuffer(video, signal, () => {
      if (broken || video.paused || video.ended || video.error) return;
      display(null);
      monitor(video);
    });
    const cancelWatch = watchBufferedPlayback(
      video,
      () => play(video),
      (time) => {
        position = time;
      },
    );
    signal.addEventListener('abort', cancelWatch, { once: true });
    let reloaded = false;
    recoverEmpty = watchInitialRequest(video, signal, () => {
      // The transfer and decoder guards share one reset per element.
      reloaded = true;
      cancelWatch();
      video.load();
      play(video);
    });
    video.addEventListener(
      'error',
      () => {
        // load() clears the error from the abandoned request. Its queued
        // notification must not cover newly decoded frames.
        if (!reloaded || video.error) fail(video);
      },
      { signal },
    );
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
    video.addEventListener(
      'play',
      () => {
        finished = false;
        monitor(video);
      },
      { signal },
    );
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
        if (!video.paused || video.error || broken || finished) return;
        if (video.ended) return finish(video);
        clearTimer();
        if (!video.controls && !suspended) display('play');
      },
      { signal },
    );
    video.addEventListener('ended', () => finish(video), { signal });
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
