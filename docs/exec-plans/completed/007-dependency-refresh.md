# Refresh dependencies, images and packaged framework

Status: complete, 2026-12-23.

`pnpm audit` reported a critical Vite advisory and high-severity ones in ws and parse5. ws ships in
the production relay image.

- [x] Update npm dependencies and pnpm 12.30.1 within a three-day minimum release age. The expired
  `minimumReleaseAgeExclude` entries are gone.
- [x] Vendor Peerweave from framework commit `1cae95b`, which applies early signals in arrival order.
- [x] Update Gyral from 0.3.8 to 0.3.10. Neither release has a codemod or an API change used here.
  Gyral 0.3.9 enables development checks for npm installs; a console probe of all four pages,
  including a call with chat, showed none.
- [x] Update image digests: Node 24.22.0 to 24.24.0, Traefik 3.7.14 to 3.8.3, Coturn 4.18.0 to
  4.19.2, the rebuilt nginx 1.30.6 and the Docker socket proxy.
- [x] Update the Node pin and three GitHub Actions in CI.
- [x] Run the full gate, the image build and both Docker deployment checks.

Decisions:

- The socket proxy project deprecated version tags in 0.6.0, so Compose follows its supported `lts`
  tag, still pinned by digest.
- Traefik 3.8 rejects basic-auth passwords over 1,024 bytes. No configuration change was needed.
- Biome 2.6 also reads Markdown and YAML. Their formatters stay off, and the Traefik TURN file is
  excluded because it is a Go template rather than valid YAML.

Operators must rebuild the app images and recreate the Traefik and Coturn containers to receive
these versions. Recreating Coturn interrupts active allocations; see [reliability](../../RELIABILITY.md).
