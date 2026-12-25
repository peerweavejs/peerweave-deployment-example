# Application and framework boundary

Status: accepted, 2026-10-15; package source updated 2026-12-25.

Peerweave owns library APIs, protocol/native contracts and lightweight development examples.
This repository owns the deployed application, authentication and room policy, TURN credential
issuance, image builds, edge/relay configuration, operations and application verification.

The initial web UI is a copy of the reference examples with its MIT notices/fonts retained.
It can evolve independently. Only public package exports cross the boundary. The app installs
Peerweave from npm at exact versions, like any other consumer. Until 0.1.0 was published it used
checked-in archives instead. Updating is explicit; there are no sibling source imports.

Cost: application copies can diverge, and an app that needs a framework fix waits for its release.
Benefit: app releases, security maintenance and operations no longer define the framework's
development environment.
A third infrastructure repo is unnecessary while there is one deployment example.
