## BytFrontier web video

Follow the playback standard in `BytFrontier/BytFrontier` under `libs/video/README.md`. Use `lib/studio-video.ts` for user-started films. Sync it with the canonical player using `libs/video/tools/sync.cjs` in that repository. Keep `public/media/studio-reel.mp4` byte-identical to the studio reel. Test on the canonical www host.

- Keep masters separate. Use one fast-start H.264 8-bit yuv420p MP4 with AAC-LC per distinct orientation. Exclude subtitle tracks, backup sources, direct playback links and third-party players.
- Open a visible inline player and request sound in the original tap. Never preload a trailer. Keep its source through rotation. Retry the same URL, release media on close and prevent overlapping playback. Decorative loops must honor reduced motion and data saving.
- Verify real 206 byte ranges and matching content on the production hostname. Test moving frames, decoded sound, interruptions, rotation, closing and reopening in the shared browser suite. Record physical devices and emulation separately.

## Summit banner

The mountain painting, mask, sprite sheet and renderer come from the BytFrontier website. Edit the originals in `apps/bytfrontier-web`, then run `node scripts/sync-summit.mjs ../BytFrontier` here. Add `--check` to verify all seven files without writing them. Keep the canvas and the still image aligned at each breakpoint. Stop decorative work when offscreen, behind the reel, or when the visitor prefers less motion or data.

Use the studio Playwright installation to check moving pixels, rotation, reel handoff and static fallbacks. Run against a production build and repeat on the canonical www domain after release.

```bash
export NODE_PATH="../BytFrontier/apps/bytfrontier-web/node_modules"
node scripts/check-summit.mjs http://localhost:3000/ webkit
node scripts/check-summit.mjs http://localhost:3000/ chrome
```
