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

function isLinuxWebKit() {
  return (
    navigator.platform?.startsWith('Linux') &&
    /AppleWebKit\//.test(navigator.userAgent) &&
    !/Android|Chrom(?:e|ium)\//.test(navigator.userAgent)
  );
}

// WebKit can announce playback before it sends the events for our seek.
// Only resume observation after the saved position has actually been restored.
function restoredPosition(video: HTMLVideoElement, time: number) {
  return (
    !video.paused &&
    !video.seeking &&
    !video.ended &&
    !video.error &&
    video.playbackRate === 1 &&
    Math.abs(video.currentTime - time) < 0.5
  );
}

function watchBufferedPlayback(
  video: HTMLVideoElement,
  resume: () => void,
  recovery?: { restoredAt: number } | ((time: number) => void),
) {
  const resumeOnly = typeof recovery === 'object';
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
    resumeOnly ? 'seeked' : 'playing',
    () => {
      if (resumeOnly && !restoredPosition(video, recovery.restoredAt)) return cancel();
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
        // After a seek the retained range may begin at the restored frame.
        video.buffered.start(0) <= (resumeOnly ? video.currentTime + 0.05 : 0.05) &&
        video.buffered.end(0) >= video.duration - 0.01;
      const frames = () => video.getVideoPlaybackQuality().totalVideoFrames;
      function reset() {
        cancel();
        video.load();
        resume();
      }
      // A decoder can stay frozen through both the end of the transfer and
      // another "playing" event. Only arm this check after an interruption.
      if (recovery) {
        let interrupted = false;
        let awaitingBytes = false;
        const linuxFilm = isLinuxWebKit() && Number.isFinite(video.duration) && video.duration > 8;
        let stillWindows = 0;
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
            if (grace || video.readyState < 2 || decoded || elapsed > 0.001) {
              stillWindows = 0;
              return observe();
            }
            stillWindows++;
            const downloaded = full && complete() && atTransfer === transfers;
            // Linux WebKit can report anything from HAVE_CURRENT_DATA to
            // HAVE_ENOUGH_DATA while delivery grows past a frozen picture.
            // Wait for two stationary windows and four seconds of continuous
            // lead. Keep the request and never seek ahead of the viewer.
            const bufferedStall =
              linuxFilm &&
              stillWindows >= 2 &&
              video.buffered.length === 1 &&
              video.buffered.start(0) <= at &&
              video.buffered.end(0) >= at + 4;
            // Other engines can report a full range before delivery finishes.
            // Only try their existing buffer if the complete decoder is ready.
            if (
              !triedResume &&
              at > 0.12 &&
              video.playbackRate === 1 &&
              (bufferedStall || (downloaded && (linuxFilm || video.readyState === 4)))
            ) {
              triedResume = true;
              waking = true;
              video.pause();
              waking = false;
              resume();
              if (resumeOnly) return cancel();
              return observe(true);
            }
            if (!downloaded) return observe();
            if (resumeOnly) return cancel();
            recovery(at);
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
      if (resumeOnly || frames() > 1 || video.currentTime > 0.12) return;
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
// WebKitGTK and WPE can stop decoding near the end after an underrun. Limit
// their workaround to Linux WebKit. Apple platforms use their native clock.
function watchFilmBuffer(
  video: HTMLVideoElement,
  lifetime: AbortSignal,
  progress: () => void,
  restoredAt?: number,
) {
  const firefox = /\bFirefox\//.test(navigator.userAgent);
  const linuxWebKit = isLinuxWebKit();
  if (!firefox && !linuxWebKit) return;
  const requested = performance.now();
  const watcher = new AbortController();
  const { signal } = watcher;
  let poll: number | undefined;
  let deadline: number | undefined;
  let idle: number | undefined;
  let opening = false;
  let observedEnd = 0;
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
    const end = bufferedUntil();
    if (opening) {
      if (end >= openingLead) release();
    } else if (end >= video.duration - 0.05) stop();
    else if (linuxWebKit && end > observedEnd + 0.05) {
      // This backend can extend TimeRanges without a progress event.
      observedEnd = end;
      keepAlive();
      progress();
    }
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
    const tail = linuxWebKit && video.duration > 8 ? 4 : 8;
    if (!(remaining > 0.5 && remaining <= tail)) return;
    observedEnd = bufferedUntil();
    if (observedEnd >= video.duration - 0.05) return stop();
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
    restoredAt === undefined ? 'playing' : 'seeked',
    () => {
      if (restoredAt !== undefined && !restoredPosition(video, restoredAt)) return stop();
      // A decoder wake queues pause and play together. Linux WebKit can
      // deliver that old pause after playback has already resumed. Keep
      // the last-scene buffer guard for the rest of the same transfer.
      video.addEventListener(
        'pause',
        () => {
          if (!linuxWebKit || video.paused) stop();
        },
        { signal },
      );
      for (const event of ['seeking', 'error', 'emptied', 'ended'])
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

// A stalled request can end as an unsupported-format error before a single
// byte arrives. In a fresh document, waiting another 30s can age out the
// connection. On an older page, allow time to retire a stale connection.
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
      const delay = performance.now() < 15000 ? 5000 : 30000;
      timer = window.setTimeout(() => {
        if (!video.paused && video.networkState === 2) retry();
        else stop();
      }, delay);
    },
    { once: true, signal },
  );
  return retry;
}

function playedThrough(video: HTMLVideoElement, margin: number) {
  const ranges = video.played;
  const i = ranges.length - 1;
  return (
    i >= 0 && ranges.end(i) >= video.duration - margin && ranges.end(i) - ranges.start(i) >= 0.15
  );
}

function watchLinuxFilmEnd(
  video: HTMLVideoElement,
  signal: AbortSignal,
  previousTime: () => number,
  onRewind: () => void,
) {
  if (!isLinuxWebKit()) return;
  // GStreamer can return to zero between the end of the stream and
  // delivery of the ended event. Leave an intentional replay alone.
  let rewind = -Infinity;
  let input = -Infinity;
  const noteInput = () => {
    input = performance.now();
  };
  for (const event of ['pointerdown', 'keydown', 'click'])
    video.addEventListener(event, noteInput, { signal, capture: true });
  video.addEventListener(
    'seeking',
    () => {
      if (
        !video.seeking &&
        // The clock was already at 0.004641 s when one such event arrived.
        // Allow less than half a frame at the studio's 30 fps ceiling.
        video.currentTime < 1 / 60 &&
        !video.paused &&
        !video.loop &&
        video.playbackRate === 1 &&
        previousTime() >= video.duration - 0.65 &&
        performance.now() - input >= 1600 &&
        playedThrough(video, 0.001)
      ) {
        rewind = performance.now();
        onRewind();
      }
    },
    { signal },
  );
  video.addEventListener(
    'play',
    () => {
      // The first pause may be followed by one delayed restart with an
      // already advancing clock. A fresh start at zero must still work.
      if (
        rewind > input &&
        performance.now() - rewind < 1600 &&
        !video.seeking &&
        video.currentTime > 0.1 &&
        video.currentTime < 2
      )
        video.pause();
      rewind = -Infinity;
    },
    { signal },
  );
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
    return playedThrough(video, 0.042);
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

  function pauseOtherMedia() {
    for (const el of document.querySelectorAll<HTMLMediaElement>('audio,video')) {
      if (el !== current && !el.paused) el.pause();
    }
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
    const progress = () => {
      if (broken || video.paused || video.ended || video.error) return;
      display(null);
      monitor(video);
    };
    watchFilmBuffer(video, signal, progress);
    const resumeVideo = () => play(video);
    const cancelWatch = watchBufferedPlayback(video, resumeVideo, (time) => {
      position = time;
      // The reset stops the original checks. After restoration, the last
      // scene may still need to buffer. Only the retained data can be used
      // if frames stall again. Never grant a second load().
      if (isLinuxWebKit() && video.duration > 8) {
        watchFilmBuffer(video, signal, progress, time);
        const cancelResume = watchBufferedPlayback(video, resumeVideo, { restoredAt: time });
        signal.addEventListener('abort', cancelResume, { once: true });
      }
    });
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
    watchLinuxFilmEnd(
      video,
      signal,
      () => position,
      () => finish(video),
    );
    video.addEventListener(
      'play',
      () => {
        // Native controls can resume a film after a preview started during
        // a pause. Reclaim playback before the film starts rendering again.
        if (video.paused) return;
        pauseOtherMedia();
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
  pauseOtherMedia();
  // Keep ownership through pauses. A preview that starts during a pause
  // can still have queued audio when the native resume event arrives.
  // destroy() releases the listener before other media can start again.
  document.addEventListener(
    'play',
    (event) => {
      if (current && event.target instanceof HTMLMediaElement && event.target !== current)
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
