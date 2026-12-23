# Keep the remaining member when a peer leaves

Status: complete, 2026-12-23.

When a member left, the relay cleared the other member's session. A signal that member had already
sent was then rejected with `SESSION_MISMATCH`, which the packaged adapter treats as fatal, so the
remaining participant lost the room instead of returning to waiting.

- [x] Reproduce with the packaged adapter: 40 of 40 forced races closed the remaining channel.
- [x] Add a relay test for late signals before and after re-pairing; see it fail with two extra
  `SESSION_MISMATCH` replies.
- [x] Remember up to 64 sessions each member has held and discard signals for them.
- [x] Keep rejecting sessions the member never held, including another member's earlier session.
- [x] Rerun the race: 40 of 40 remaining channels return to waiting.

The relay is the right place for the fix because only it knows which sessions a member held. The
adapter and wire protocol are unchanged. The framework's reference relay received the same change.
