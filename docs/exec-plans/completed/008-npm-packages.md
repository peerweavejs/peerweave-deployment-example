# Install Peerweave from npm

Status: complete, 2026-12-25.

Peerweave 0.1.0 is on npm. The checked-in archives also said 0.1.0 but were built from an earlier
commit, `1cae95b`, so they lacked its last fixes: typed peer errors, and a clear `UNAVAILABLE` error
where a browser has no screen sharing.

- [x] Require exact npm versions in `pnpm check:repo`, and see it fail on the archives.
- [x] Pin the four packages at 0.1.0 and remove the overrides, archives, manifest and refresh tool.
- [x] Group Peerweave updates in Dependabot, because the packages depend on each other.
- [x] Run the full gate, the image build and both Docker deployment checks.

Decisions:

- The repository check reads the lockfile. It rejects version ranges, a second copy of a package and
  any source other than the npm registry. Each case was tried and rejected.
- `minimumReleaseAgeExclude` names the four exact versions, because 0.1.0 was two days old and a
  three-day minimum age is in use. The entries can go after 2026-12-26.
- No app source changed.
