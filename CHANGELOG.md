# Changelog

## 0.0.666 - 2026-12-31

### Changed
- Overlap rollback preparation with terminal setup and reuse verified workspace fingerprints (df212d7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.665 - 2026-12-30

### Changed
- Recognize completed database cutover during writer shutdown and guard release regressions in CI (be6d9d4)
- Verify schema 85 reuses migration indexes during candidate preparation (dbf5cf8)
- Pack expired terminal receipts, deduplicate archived blocks and retire verified recovery copies after 30 days (efeddc5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.664 - 2026-12-27

### Changed
- Bound terminal replay to 30 days and retire redundant storage without losing results or resume offsets (898eb38)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.663 - 2026-12-26

### Changed
- Handle a competing exclusive claim during legacy review lease recovery (5f7374e)
- Scan retained log bodies once, isolate storage work and preserve verified reference state (dc09f28)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.662 - 2026-12-25

### Changed
- Reduce routine lease and log storage, advance historical verification and compact SoloMap offline with one candidate (6aace3e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.661 - 2026-12-20

### Changed
- combine synchronous inline content staging and empty reference publication commits (948429e)

### Fixed
- preserve the configured agent across delayed sidebar settings and manual selection (b2845f0)
- keep the selected CLI and terminal per launch, honor close requests and isolate startup from reference scans (bfc4914)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.660 - 2026-11-30

### Added
- close project security remediation loop (6426f92)
- track project security observations and remediation thresholds (811a67b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.659 - 2026-11-26

- Maintenance release.

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.658 - 2026-11-25

### Fixed
- reconcile closed conversations and stream terminal echo (648d6d3)

### Tests
- wait for persisted output before continuing the live session (e9c5ea5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.657 - 2026-11-21

### Changed
- Show automatic reclamation in database overview (77c1fd8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.656 - 2026-11-21

### Changed
- Keep sidebar view selection stable during refreshes (49768ba)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.655 - 2026-11-19

### Changed
- Enable reference-gated content collection in production Runtime (0c26c5d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.654 - 2026-11-19

### Changed
- Drive cold receipt catch-up from the pending queue (62e0618)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.653 - 2026-11-19

### Added
- complete learning and database lifecycle cutover (f952e11)

### Changed
- Keep active run preparation stable during storage maintenance (eaef66a)
- Fix lifecycle regressions that blocked the SoloMap release (69dfdce)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.652 - 2026-11-11

### Fixed
- show Source branch automatically and align card styling (2ee519d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.651 - 2026-11-10

### Fixed
- reduce runtime write amplification (ad1e053)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.650 - 2026-11-09

### Fixed
- cache immutable conversation pages in runtime (a2303c9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.649 - 2026-11-09

### Fixed
- isolate sidebar conversation revisions (10b3f29)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.648 - 2026-11-09

### Fixed
- incrementally hydrate conversation history (3c6e13e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.647 - 2026-11-09

### Fixed
- stop conversation refresh CPU loops (ca74a71)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.646 - 2026-11-09

### Fixed
- bound runtime projection CPU usage (7210f83)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.645 - 2026-11-09

### Fixed
- make interactive terminal output consistently responsive (eb6f9e6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.644 - 2026-11-09

### Fixed
- keep agent terminal input responsive (af6b8f4)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.643 - 2026-11-08

### Added
- add local Source project card (2a3ffdb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.642 - 2026-11-08

### Fixed
- keep rejected notices recoverable (bddc859)
- prevent repeated automation sounds (9c7c64d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.641 - 2026-11-07

### Fixed
- restore default roadmaps after runtime migration (a88088c)

### Docs
- enforce authority execution separation (5f6c060)

### Tests
- retry review output finalization conflicts (9b05b77)
- keep task-ingress fixture alive in CI (bd8c75f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.640 - 2026-11-02

### Added
- complete concurrent runtime architecture migration (e4717d9)

### Fixed
- harden runtime recovery and bounded test cleanup (bc679a0)

### Tests
- isolate runtime regression fixtures (4c9e7c8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.635 - 2026-10-31

### Changed
- isolate interactive concurrency domains (ed25371)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.634 - 2026-10-31

### Fixed
- bound lobby joins and enforce unique names (bd32e11)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.633 - 2026-10-30

### Fixed
- prioritize local terminal launches (392178a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.632 - 2026-10-29

### Fixed
- make pasted attachments locally responsive (b0f2262)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.631 - 2026-10-29

### Fixed
- safely reclaim legacy growth topology (e3629e5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.630 - 2026-10-28

### Fixed
- bound growth history and make UI actions durable (cb67c03)

### Docs
- define Project Atlas design system (84bdb9a)
- add OPC community design directions (31f8785)
- record conversation terminal release (ff695be)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.629 - 2026-10-27

### Fixed
- stabilize conversation terminal lifecycle (2231f87)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.628 - 2026-10-27

### Fixed
- restore direct agent terminals after host reload (5d55dbb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.627 - 2026-10-26

### Fixed
- close continuation and sidebar race regressions (116b0fd)
- resolve dependency security advisories (d297b0d)

### Docs
- close conversation launch repair ledger (c20d8d3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.626 - 2026-10-26

### Fixed
- bind diagnostic errors to their trace sink (124b421)
- unify Agent conversation input contracts (5472788)

### Docs
- record conversation launch release evidence (03ff9ea)

### Tests
- close release environment gaps (ed2cefe)
- isolate Agent CLI fixtures in release checks (059d3ee)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.625 - 2026-10-26

### Fixed
- guarantee responsive agent conversation launch (f4128e8)

### Docs
- require full implementation audit before changes (9b419a7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.622 - 2026-10-25

### Fixed
- isolate agent launches by project (499608c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.621 - 2026-10-25

### Fixed
- make agent terminal delivery observable and recoverable (d8622a3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.620 - 2026-10-22

### Fixed
- route agent reporting through MCP (7d98b4b)
- measure consented acquisition actions (5012c0a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.619 - 2026-10-22

### Fixed
- restore smart kernel Codex conversations (0faf351)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.618 - 2026-10-22

### Changed
- Document local-first concurrency constraints (e1ac81d)

### Fixed
- harden agent CLI tool execution loop (31e3aad)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.617 - 2026-10-21

### Changed
- Fix local-first loading races and terminal stop backpressure (73347dd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.616 - 2026-10-21

### Fixed
- unblock continuation when terminal output is paused (57a05c4)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.615 - 2026-10-21

### Changed
- SoloMap pre-session auto-backup [2026-10-21T10:23:49.113Z] (7796dcd)

### Fixed
- stabilize project conversation launches during refresh (de45429)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.614 - 2026-10-21

### Added
- let intelligence and Telegram read project card data (5d011e3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.613 - 2026-10-20

### Fixed
- use the patched MCP SDK release (2eaaaf1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.612 - 2026-10-20

### Added
- track Solo, Step and Flow results after launch (eefa38f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.611 - 2026-10-20

### Fixed
- connect project conversation launch tools (5828133)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.610 - 2026-10-20

### Fixed
- allow local memory metadata writes (59e74fc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.609 - 2026-10-19

### Fixed
- restore project data card loading (ac2f105)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.608 - 2026-10-19

### Fixed
- unblock security repair launch (0fd644c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.607 - 2026-10-19

### Fixed
- complete native tool recovery (3a93495)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.606 - 2026-10-19

- Maintenance release.

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.605 - 2026-10-19

### Added
- adopt Pi Core native conversation runtime (c6f8c48)

### Docs
- define Pi core native execution blueprint (6448a07)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.604 - 2026-10-19

### Fixed
- recover from tool execution failures (4804a94)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.603 - 2026-10-18

### Added
- support safe project path updates (18d777b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.602 - 2026-10-18

### Changed
- SoloMap pre-session auto-backup [2026-10-18T14:45:08.236Z] (4ddb755)

### Fixed
- preserve sidebar actions during refresh (dfcf703)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.601 - 2026-10-18

### Fixed
- restore automatic project card refresh (d23c797)

### Docs
- require physical fixture cleanup (054e7c7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.600 - 2026-10-18

### Fixed
- preserve active conversations during recovery (d191a36)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.599 - 2026-10-18

### Fixed
- show local portfolio before background judgment (27b7335)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.598 - 2026-10-18

### Changed
- Fix strategy pyramid loading and diagnostics (033fbdd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.597 - 2026-10-18

### Changed
- Fix bound-session test isolation (bd7d265)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.596 - 2026-10-18

### Changed
- Fix local-first sidebar signal loading (6f16e03)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.595 - 2026-10-18

### Fixed
- share canonical data root across projects (ea04a54)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.594 - 2026-10-18

### Fixed
- preserve external signals during local refresh (f178597)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.593 - 2026-10-18

### Added
- 接入 Pi Harness 原生上下文压缩 (6d744c3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.592 - 2026-10-17

### Added
- start project conversations from MCP (cc50363)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.591 - 2026-10-17

### Fixed
- harden agent and lobby connections (7ac36f8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.590 - 2026-10-17

### Fixed
- preserve native Pi chat context (db91b09)

### Docs
- hand off Pi native conversation context (45719b6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.589 - 2026-10-17

### Fixed
- batch agent terminal log persistence (ba6253a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.588 - 2026-10-17

### Added
- connect MCP lifecycle and time schedules (1340224)

### Docs
- enforce bounded database capacity lifecycle (5ef802c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.587 - 2026-10-17

### Added
- add scoped database compaction operation (9916911)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.586 - 2026-10-17

### Fixed
- index growth item parent deletion (761f523)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.585 - 2026-10-17

### Fixed
- index historical growth snapshot semantics (e879d96)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.584 - 2026-10-17

### Changed
- SoloMap pre-session auto-backup [2026-10-16T22:57:27.171Z] (8bf0ecf)

### Fixed
- bound growth cleanup preview memory (d327c6b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.583 - 2026-10-16

### Added
- add governed growth snapshot cleanup (3b80e29)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.582 - 2026-10-16

### Fixed
- fence growth capture on data root (46cd409)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.581 - 2026-10-16

### Fixed
- restore reliable sidebar roadmap state (e96690c)
- stop retry-amplified growth snapshots (a1a3d62)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.580 - 2026-10-16

### Added
- promote memory and experience to MCP tools (4692e54)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.579 - 2026-10-16

### Fixed
- unify retired global data migration (7a4b34e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.578 - 2026-10-16

### Changed
- Migrate retired learning evidence safely (724f506)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.577 - 2026-10-16

### Changed
- SoloMap pre-session auto-backup [2026-10-16T04:28:38.549Z] (707e824)

### Fixed
- isolate concurrent roadmap revision launches (3933714)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.576 - 2026-10-16

### Fixed
- unblock conversation startup after webview disposal (03b4230)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.575 - 2026-10-16

### Fixed
- archive remaining legacy run evidence (8d2aba8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.574 - 2026-10-16

### Fixed
- retire remaining project-local runtime state (af1d313)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.573 - 2026-10-15

### Fixed
- stabilize terminal desktop session handoff (89d5ede)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.572 - 2026-10-15

### Fixed
- preserve roadmap files during recycling (743b765)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.571 - 2026-10-15

### Fixed
- harden runtime handover and cleanup safety (41f353d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.570 - 2026-10-15

### Changed
- Keep runtime startup responsive (3e7093e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.569 - 2026-10-15

### Changed
- Stabilize runtime migration and recycling (6fb9faa)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.568 - 2026-10-15

### Fixed
- keep Runtime-backed MCP sessions available (430d67c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.567 - 2026-10-15

### Changed
- remove redundant preview path traversal (14b445e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.566 - 2026-10-15

### Changed
- batch recycling candidate metadata (80c64fe)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.565 - 2026-10-15

### Fixed
- bound global recycling preview work (45f2250)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.564 - 2026-10-15

### Changed
- record SoloMap task provenance (537d9b1)

### Fixed
- bound migration recycling preview (1105a55)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.563 - 2026-10-15

### Fixed
- bound runtime startup and session recovery (c3c3bd4)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.562 - 2026-10-15

### Fixed
- isolate SoloMap startup work (30fc8b0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.561 - 2026-10-15

### Fixed
- keep adopted history stable across projections (403bfbf)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.560 - 2026-10-15

### Fixed
- finish stale migration recovery (9611845)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.559 - 2026-10-15

### Fixed
- replay legacy conflicts after upgrade (93f5d84)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.558 - 2026-10-15

### Fixed
- close legacy migration conflict recovery (2f2d540)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.557 - 2026-10-15

### Fixed
- reap finished legacy run processes (5eb7437)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.556 - 2026-10-15

### Fixed
- keep Today suggestions active while paused (43eb311)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.555 - 2026-10-15

### Fixed
- keep SoloMap startup responsive (bc335f5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.554 - 2026-10-15

### Fixed
- rebase verified retired run paths (8938aa5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.553 - 2026-10-15

### Fixed
- stream recycling candidate validation (8c023e2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.552 - 2026-10-15

### Fixed
- bound paged run log reads (86aab52)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.551 - 2026-10-15

### Fixed
- page large run artifacts (f8eea93)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.550 - 2026-10-15

### Fixed
- reconcile finalized historical run evidence (0978326)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.549 - 2026-10-15

### Fixed
- adopt appended historical outputs (ea10fd3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.548 - 2026-10-14

### Fixed
- preserve approved recycling dependencies (2d42fd5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.547 - 2026-10-14

### Changed
- avoid recycling table rescans (2c172ef)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.546 - 2026-10-14

### Fixed
- batch verified migration recycling (352cd55)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.545 - 2026-10-14

### Fixed
- relocate retired historical workspaces (bac97a6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.544 - 2026-10-14

### Fixed
- recover verified historical workspaces (492287a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.543 - 2026-10-14

### Fixed
- adopt incomplete historical runs (2588646)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.542 - 2026-10-14

### Fixed
- reclaim drained runtime ownership (b296fa3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.541 - 2026-10-14

### Fixed
- migrate legacy growth projections safely (d3b6646)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.540 - 2026-10-14

### Fixed
- close migration cleanup gaps (6d7ed45)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.539 - 2026-10-14

### Fixed
- accept bound project name for context (e0e436a)

### Docs
- celebrate 100k Open VSX downloads (466724a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.538 - 2026-10-14

### Fixed
- preserve terminal delivery across runner ownership handoff (30cdc8a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.537 - 2026-10-14

### Fixed
- retain migration lease through startup (beb1751)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.536 - 2026-10-14

### Fixed
- bound large artifact repair memory (73135f0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.535 - 2026-10-14

### Fixed
- order historical reconciliation (886e747)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.534 - 2026-10-14

### Fixed
- reconcile reordered run evidence (7be9612)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.533 - 2026-10-14

### Fixed
- reconcile retained journal gaps (3f81ea9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.532 - 2026-10-14

### Fixed
- keep project refreshes connected (9be745a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.531 - 2026-10-14

### Fixed
- isolate invalid project roadmaps (f5b20cd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.530 - 2026-10-14

### Fixed
- publish Today before history scanning (832bc3d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.529 - 2026-10-14

### Fixed
- keep Today ahead of legacy migration (c908263)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.528 - 2026-10-13

### Fixed
- preserve live intelligence sessions (f796f8e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.527 - 2026-10-13

### Fixed
- complete upgrades while storage work drains (8ee4075)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.526 - 2026-10-13

### Fixed
- preserve accepted database work during health probes (32cee50)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.525 - 2026-10-13

### Changed
- Reserve WAL space before database compaction (b7f1b99)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.524 - 2026-10-13

### Changed
- Index content references for bounded cleanup (307c956)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.523 - 2026-10-13

### Changed
- Retire stale SoloMap test registrations safely (22ef011)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.522 - 2026-10-13

### Changed
- Optimize database storage and exclude run byproducts (0db7fb9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.521 - 2026-10-13

### Fixed
- restore database context for smart decisions (614745e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.520 - 2026-10-13

### Fixed
- restore smart kernel after cold start (07a04dc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.519 - 2026-10-13

### Fixed
- keep project migrations recoverable (b97c00d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.518 - 2026-10-13

### Fixed
- streamline agent startup and settlement polling (5f74531)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.517 - 2026-10-13

### Fixed
- retry agent claim after terminal state writes (e646991)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.516 - 2026-10-13

### Fixed
- recover conversations after storage interruption (aedff11)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.515 - 2026-10-13

### Added
- scope data migration to current project (53bf785)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.514 - 2026-10-13

### Fixed
- keep migration actions responsive (3bdaef8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.513 - 2026-10-13

### Fixed
- restore local-first cold startup (137e0c6)

### Docs
- hand off project-wide data migration (85dc4b1)
- record unified database production release (2626c35)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.512 - 2026-10-13

### Added
- complete unified local database migration (ee376e2)

### Changed
- SoloMap pre-session auto-backup [2026-10-12T18:06:15.304Z] (ca71c6b)
- SoloMap pre-session auto-backup [2026-10-11T05:04:11.838Z] (6399bee)
- SoloMap pre-session auto-backup [2026-10-11T05:02:45.862Z] (5e4e21f)
- SoloMap pre-session auto-backup [2026-10-11T04:45:17.592Z] (a2edff3)

### Fixed
- reduce migration status overhead and preserve project ownership (69f1aea)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.511 - 2026-10-08

### Changed
- SoloMap pre-session auto-backup [2026-10-08T18:03:42.827Z] (4430c61)

### Fixed
- unblock conversation startup during legacy migration (3f342eb)
- patch website image dependency (57b740f)

### Docs
- hand off unified database closeout (4698a51)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.510 - 2026-10-08

### Added
- delegate legacy data migration to agents (b392523)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.509 - 2026-10-06

### Fixed
- make data cleanup card user-facing (9382523)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.508 - 2026-10-06

### Added
- add Agent CLI migration maintenance (29f5c13)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.507 - 2026-10-06

### Fixed
- keep data migration responsive and resumable (1916282)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.506 - 2026-10-06

### Fixed
- recover task launches from stalled runtime (1854c74)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.505 - 2026-10-06

### Added
- migrate project runtime data to global database (6a39a0d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.504 - 2026-10-06

### Added
- move project growth data to global database (de67d59)
- migrate chat history and add recoverable file recycling (08bd172)
- add shared database operations and MCP bridge (0edb902)

### Fixed
- stop legacy global files and clear release audit (aaa3ab8)
- prepare database before task launch and reconnect runtime (c8c7761)

### Docs
- define unified local database and MCP blueprint (b0c1364)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.503 - 2026-10-05

### Fixed
- read Agent quotas progressively from account services (4007ca2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.502 - 2026-10-05

### Added
- show Agent account plans and usage (9e0a9ce)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.501 - 2026-10-04

### Fixed
- keep Telegram messaging in the background runtime (d6ee893)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.500 - 2026-10-04

### Fixed
- preserve Claude prompts after add-dir audit (3c1156a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.499 - 2026-10-04

### Fixed
- restore Antigravity interactive launches (4dec20f)

### Docs
- require causal evidence before latency fixes (7118729)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.498 - 2026-09-30

### Changed
- record transport phase on request stalls (c9bce24)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.497 - 2026-09-30

### Fixed
- bound polling stalls and startup probe (3027455)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.496 - 2026-09-30

### Fixed
- unify health checks and safe handoff (a4f3700)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.495 - 2026-09-30

### Changed
- Recognize paused runtime as healthy (558fecf)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.494 - 2026-09-30

### Changed
- Add correlated diagnostics for kernel chat and runtime (7c27233)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.493 - 2026-09-30

### Fixed
- isolate project card refreshes and show Telegram reply status (76657bb)
- restore Telegram Pi chat and remove stale project context (6dc17d8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.492 - 2026-09-30

### Added
- connect Telegram chat to embedded Pi intelligence (a55b362)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.491 - 2026-09-30

### Changed
- Route intelligence chat through Pi Agent (f11a1d9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.490 - 2026-09-29

### Added
- route intelligence tools through MCP (3b5a657)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.489 - 2026-09-29

### Added
- add read-only tools to intelligence chat (94a6e4e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.488 - 2026-09-29

### Fixed
- keep smart kernel chat responsive at startup (1293329)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.487 - 2026-09-29

### Added
- add smart kernel chat to sidebar (02cf765)

### Changed
- explore intelligence conversation sidebar (9e8423b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.486 - 2026-09-29

### Changed
- SoloMap pre-session auto-backup [2026-09-29T01:15:42.726Z] (4bbbf7d)

### Fixed
- keep sidebar startup ahead of runtime service checks (f35e66d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.485 - 2026-09-26

### Fixed
- recover Codex sessions from daemon startup failures (253eb11)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.484 - 2026-09-26

### Added
- expose governed blog content to search agents (921f717)

### Fixed
- publish separated marketplace descriptions (16bcf07)

### Docs
- split bilingual GitHub README (93e0aee)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.483 - 2026-09-26

### Added
- let the intelligent kernel judge strategy (ba68dc5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.482 - 2026-09-24

### Added
- run Pi agent delivery through the selected CLI (58de389)

### Docs
- establish main-path-first delivery principle (ba2567c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.481 - 2026-09-24

### Added
- allow execution packages to require offline mode (ea343a7)

### Docs
- define local delivery orchestration boundary (dbedb97)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.480 - 2026-09-24

### Added
- embed Pi agent runtime (16a3154)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.479 - 2026-09-23

### Tests
- refresh time and CLI identity fixtures (58735ff)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.478 - 2026-09-23

### Fixed
- keep account state aligned with verified grants (552218c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.477 - 2026-09-23

### Fixed
- align Pro structured data with digital service (c837342)

### Tests
- align Pro regression with digital schema (6a74b78)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.476 - 2026-09-22

### Added
- add project tool network policy (0d0e0c5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.475 - 2026-09-22

### Added
- add durable sandboxed autonomous execution (b807588)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.474 - 2026-09-22

### Added
- bound today suggestions and add headless execution foundation (42c756b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.473 - 2026-09-22

### Added
- connect headless agent cli intelligence engine (4b66b88)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.472 - 2026-09-22

### Added
- pilot autonomous Today planning runtime (48ef881)

### Docs
- define autonomous runtime and RSI blueprint (9385cf6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.471 - 2026-09-21

### Fixed
- keep continuations under their root conversation (1f98a92)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.470 - 2026-09-19

### Fixed
- include shared agent rules in reviews (74f79cd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.469 - 2026-09-18

### Fixed
- restore complete experience review loop (4332c12)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.468 - 2026-09-18

### Fixed
- restore agent-owned experience reviews (7481511)

### Docs
- correct experience review execution boundary (1a39a1d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.467 - 2026-09-15

### Fixed
- prevent diagnostic actions squeezing copy (09a1f5f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.466 - 2026-09-14

### Fixed
- restart the previous agent session when continuing (81244e7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.465 - 2026-09-11

### Fixed
- update vulnerable transitive dependencies (843653c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.464 - 2026-09-10

### Fixed
- keep experience review in one agent session (d78fc2a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.463 - 2026-09-08

### Fixed
- preserve local drafts across background data refreshes (174dffd)

### Docs
- save website and workbench design mockups (d58fb79)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.462 - 2026-09-08

### Fixed
- refine growth reports and global review (3fe6c28)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.461 - 2026-09-08

### Added
- connect task reports, evidence, and original-session actions (0f1dda0)

### Docs
- define work reports and evidence review boundaries (1904e24)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.460 - 2026-09-08

### Added
- connect manual experience reviews to task and GitHub evidence (9471200)

### Fixed
- hard-cut to incremental SQLite projection (568a2f6)

### Docs
- define task reports and manual experience review (89bf6db)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.459 - 2026-09-05

### Fixed
- remove roadmap step picker heading (1babb35)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.458 - 2026-09-05

### Added
- choose roadmap step in progress composer (5d5ff51)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.457 - 2026-09-05

### Fixed
- reset collaboration lobby every six hours (caeeddc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.456 - 2026-09-04

### Changed
- Fix Agent cleanup before conversation resume (5b42cc7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.455 - 2026-09-02

### Fixed
- resume continuation from confirmed root session (c2643ed)

### Docs
- preserve durable identity across tool upgrades (9d5fbe8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.454 - 2026-09-02

### Fixed
- preserve native sessions across cli upgrades (63d93e1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.453 - 2026-09-02

### Fixed
- repair install and permission setup (d0dce14)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.452 - 2026-09-02

### Changed
- SoloMap pre-session auto-backup [2026-09-02T03:53:55.159Z] (e9ebcb3)

### Fixed
- reopen stopped interactive conversations (aabee18)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.451 - 2026-09-02

### Fixed
- settle native Codex interactive turns (e6b8467)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.450 - 2026-09-02

### Fixed
- bind interactive agent sessions deterministically (5bc607f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.449 - 2026-09-01

### Tests
- simulate exact Codex session binding (cd626ac)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.448 - 2026-09-01

### Changed
- Improve website search metadata and official links (509cdfd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.447 - 2026-09-01

### Fixed
- align sidebar project actions (e3fd7c8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.446 - 2026-09-01

### Added
- add roadmap adjustment to project action cards (90386a2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.445 - 2026-08-31

### Fixed
- restore interactive conversation continuity (70fafc2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.444 - 2026-08-30

### Added
- support Grok CLI (208e3cc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.443 - 2026-08-30

### Fixed
- settle sidebar task status atomically (12151c9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.442 - 2026-08-30

### Fixed
- restore device-code account login (9ccd391)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.441 - 2026-08-30

### Fixed
- bind roadmap continuation to selected conversation (53ea9ce)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.440 - 2026-08-30

### Fixed
- keep account access and lobby state in sync (d07e3e4)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.439 - 2026-08-30

### Fixed
- preserve newly started conversation records (4c92740)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.438 - 2026-08-30

### Fixed
- guarantee interactive conversation ledger entries (3ecb07f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.437 - 2026-08-30

### Fixed
- unify account login in settings (0ff18eb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.436 - 2026-08-30

### Added
- unify interactive agent task checkpoints (3031722)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.435 - 2026-08-29

### Added
- retain project output logs for seven active days (b6abf28)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.434 - 2026-08-27

### Added
- launch SEO comparison corridor (80cf99b)

### Changed
- Add working agreement milestones to homepage (6f1db34)
- Redesign homepage around human-Agent working agreements (fdd220d)

### Fixed
- keep frozen filter when selecting project cards (45fdb88)
- avoid caching retired routes (9d542f1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.433 - 2026-08-27

### Changed
- fix OpenCode provider options loading (d7e7667)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.432 - 2026-08-26

- Maintenance release.

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.431 - 2026-08-26

### Changed
- fix sidebar frozen project refresh (b7a978a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.430 - 2026-08-26

### Added
- configure OpenCode providers securely (22bd113)
- add governed OPC blog and analytics (3316e7c)

### Fixed
- strip article metadata from retired URLs (f2b2c01)
- emit only valid blog alternates (c19ff3f)

### Docs
- design deep OpenCode adapter (b58bbd6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.429 - 2026-08-10

### Fixed
- align prompt review maintenance runs (e595e95)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.428 - 2026-08-10

### Added
- add global prompt experience review (f174eb6)

### Fixed
- install website test dependencies (9e9fbe6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.427 - 2026-08-10

### Fixed
- keep SoloMap plan recovery on product UI (32c59d5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.426 - 2026-08-10

### Fixed
- centralize SoloMap plan entitlements (0cd1ab8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.425 - 2026-08-09

### Fixed
- install website auth dependency (25721d6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.424 - 2026-08-09

### Fixed
- verify and bind Passport identities before access (046214e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.423 - 2026-08-08

### Added
- enforce Passport truth for SoloMap Pro (d5a71e1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.422 - 2026-08-06

### Changed
- update audited transitive dependencies (88fc6cf)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.421 - 2026-08-06

### Fixed
- refresh global tools on activation (72b7c5e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.420 - 2026-08-06

### Added
- read optional governed JSON entries (b0e83b1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.419 - 2026-08-05

### Added
- add Google account login (241f45b)

### Fixed
- keep continue action after manual terminal stop (03d497b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.418 - 2026-08-03

### Changed
- fix conversation card lifecycle races (d255fc5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.417 - 2026-08-03

### Changed
- fix sidebar pasted attachment rendering (df4cb5e)

### Docs
- enforce async state consistency (c41a1fe)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.416 - 2026-08-03

### Fixed
- rebuild sidebar snapshot after roadmap initialization (21f2f4f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.415 - 2026-08-03

### Changed
- SoloMap pre-session auto-backup [2026-08-03T08:13:16.966Z] (1e6784e)

### Fixed
- restore initial roadmap next action (e004c85)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.414 - 2026-08-03

### Changed
- fix sidebar conversation terminal status refresh (0bf5b4c)

### Docs
- lock terminal readiness regression constraints (2e40df8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.413 - 2026-08-03

### Fixed
- wait for terminal readiness before commands (bb38386)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.412 - 2026-08-02

### Fixed
- render large view and terminal icons (7e0cd31)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.411 - 2026-08-02

### Fixed
- restore runtime icons in extension package (501bff2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.410 - 2026-08-02

### Added
- close SEO audit and expand docs (88c79ab)

### Fixed
- shrink and audit extension package (fa5ee3e)
- align docs with site shell (29bfa84)

### Tests
- update sitemap freshness expectation (b312580)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.409 - 2026-08-01

### Added
- add frozen project priority filter (992241c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.408 - 2026-08-01

### Changed
- fix independent sidebar conversation state (2dc4a0b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.407 - 2026-07-31

### Changed
- fix sidebar quick continue agent selection (b367588)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.406 - 2026-07-31

### Tests
- cover non-git artifact filtering (10de43b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.405 - 2026-07-31

### Changed
- fix website nav button spacing (30135f7)

### Fixed
- scope conversation file changes to current run (615de4d)
- restore room access in co-create workbench (54c1f64)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.404 - 2026-07-30

### Fixed
- continue resumable failed conversations (683bbff)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.403 - 2026-07-30

### Fixed
- avoid duplicate journal loads on project switch (36a79b9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.402 - 2026-07-30

### Fixed
- keep core plugin interactions responsive (27ba233)
- separate workbench lobby from private rooms (efe57e2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.401 - 2026-07-29

### Changed
- Revert "feat: add opt-in Codex conversation view" (c5dec31)

### Fixed
- keep terminal output out of agent conclusions (c272320)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.400 - 2026-07-29

### Added
- add opt-in Codex conversation view (9f2151c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.399 - 2026-07-29

### Fixed
- organize global conversation snapshots (6c0f16d)
- simplify collaboration workspace layout (cc44732)
- keep collaboration inside existing workbench (76e4639)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.398 - 2026-07-29

### Added
- connect collaboration notes and web workbench (6cf0ec8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.397 - 2026-07-29

### Fixed
- prevent expired collaboration auth from stalling room creation (6956643)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.396 - 2026-07-29

### Added
- add hourly signed-in co-create lobby (e7aeb3e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.395 - 2026-07-29

### Added
- harden co-create rooms and add invite codes (4c8a74b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.394 - 2026-07-29

### Added
- add ephemeral co-creation rooms (8e824b1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.393 - 2026-07-29

### Docs
- validate ACP interactive terminal design (a108a35)
- define SoloMap collaboration ecosystem strategy (8544c43)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.392 - 2026-07-29

### Docs
- validate interactive sentinel lifecycle alternatives (655d267)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.391 - 2026-07-29

### Fixed
- isolate plugin maintenance agent tasks (6b8e45e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.390 - 2026-07-29

### Docs
- design interactive terminal sentinel lifecycle (2567de2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.389 - 2026-07-29

### Added
- make agent reviews evidence-driven (7712dfc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.388 - 2026-07-28

### Added
- add runtime coverage to project growth (f676228)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.387 - 2026-07-28

### Fixed
- ground project growth coverage in source evidence (e65f70c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.386 - 2026-07-28

### Added
- deepen project growth insights (8b030b5)

### Docs
- audit project growth graph experience (9bff0cb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.385 - 2026-07-28

### Changed
- use local calendar for work habits (515c738)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.384 - 2026-07-28

### Changed
- fix work duration tracking and add habit analytics (71379e5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.383 - 2026-07-27

### Changed
- fix sidebar loading coordination (10e33b8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.382 - 2026-07-27

### Fixed
- unify agent model discovery (bdf26cd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.381 - 2026-07-27

### Added
- track agent token usage in project stats (a2700c1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.380 - 2026-07-25

### Changed
- Paginate Solo history and preserve active input (5e32ea8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.379 - 2026-07-23

### Changed
- Optimize roadmap tab switching (661b388)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.378 - 2026-07-23

### Changed
- Reduce recent conversation and roadmap startup work (032d4e0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.377 - 2026-07-23

### Changed
- Cache recent solo step and flow conversations (c0a7dbf)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.376 - 2026-07-23

### Changed
- Add cached progressive interaction loading (1e21579)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.375 - 2026-07-23

### Changed
- Use final labels for startup terminals (58cbc04)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.374 - 2026-07-23

### Changed
- Optimize local-first interaction loading paths (ba6580a)

### Docs
- define local-first loading experience baseline (a67d0ee)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.373 - 2026-07-23

### Fixed
- restore local-first loading paths (63a546c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.372 - 2026-07-23

### Fixed
- recover scheduled tasks across restarts (1e912f4)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.371 - 2026-07-23

### Added
- make scheduled tasks ledger-driven (af5c7b6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.370 - 2026-07-22

### Changed
- organize time management UI (cc0e277)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.369 - 2026-07-22

### Fixed
- activate confirmed time plans (fbcd6ce)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.368 - 2026-07-22

### Fixed
- complete time plan confirmation UI (7f4895e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.367 - 2026-07-22

### Added
- add agent-generated time plans (9d545eb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.366 - 2026-07-22

### Fixed
- replace project status scan with active ledger (969060d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.365 - 2026-07-22

### Fixed
- reduce sentinel fallback polling (558e58c)
- bound sentinel polling resources (8140e6e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.364 - 2026-07-22

### Changed
- fix sentinel background continuation recording (3350281)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.363 - 2026-07-22

### Fixed
- resolve high-risk dependency vulnerabilities (0bac877)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.362 - 2026-07-22

### Fixed
- harden global tool paths across platforms (c03ac5f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.361 - 2026-07-22

### Fixed
- install index tools in global store (13dc920)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.360 - 2026-07-22

### Added
- add Agent CLI upgrade action (f1e8e17)

### Docs
- define local-first web workbench (cfc2de6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.359 - 2026-07-21

### Added
- close the memory write routing loop (fe10fe2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.358 - 2026-07-21

### Added
- route Solo memory through focused retrieval (4267f0a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.357 - 2026-07-21

### Added
- add focused memory retrieval tool (e2b6c94)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.356 - 2026-07-21

### Fixed
- unify Solo conversation entry paths (65666c7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.355 - 2026-07-21

### Fixed
- show Solo terminal before session backup (b8f16c0)

### Docs
- define on-demand context methodology (9711ca5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.354 - 2026-07-21

### Fixed
- classify Solo memory before writing (ea6b4c2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.353 - 2026-07-21

### Added
- add task-focused experience retrieval (61b4d80)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.352 - 2026-07-21

### Changed
- remove temporary SoloSync publisher bridge (f6be974)
- seed SoloSync marketplace secrets (74b149e)
- publish SoloSync with existing marketplace credentials (8e4149b)

### Fixed
- index Solo prompt context on demand (8c6d468)

### Docs
- add Codex Security application response (d5d8f3a)
- add Codex for OSS application draft (909b9bd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.351 - 2026-07-20

### Fixed
- align legal page regression checks (e667599)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.350 - 2026-07-19

### Fixed
- contain sidebar agent conclusions (f538519)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.349 - 2026-07-19

### Fixed
- keep conversation actions responsive (61d0cec)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## Unreleased

### Fixed
- keep SoloMap responsive while pre-session Git backups run in slow containers
- remove optional live GitHub enrichment from the foreground conversation send path
- keep first Solo prompts focused with on-demand context indexes instead of injected ledger history
- add task-focused experience retrieval with relevance and quality filtering
- route new Solo knowledge through explicit memory classification indexes
- document the on-demand context architecture and memory classification methodology

## 0.0.348 - 2026-07-18

### Fixed
- extract complete agent conclusions (32b1cb0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.347 - 2026-07-18

### Added
- add searchable sidebar project switcher (4ba0baa)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.346 - 2026-07-16

### Changed
- fix sidebar conversation sentinel refresh (736d7dc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.345 - 2026-07-16

### Added
- serve governed SoloMap legal documents (7e5386a)

### Fixed
- make sidebar project switching immediate (220c96a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.344 - 2026-07-15

### Fixed
- restore workbench footer (25f13f8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.343 - 2026-07-15

### Fixed
- improve responsive layouts (0b6bb8e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.342 - 2026-07-15

### Added
- add headless auth workbench (26bfee4)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.341 - 2026-07-15

### Fixed
- collapse agent diagnostics in settings (f139ca1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.340 - 2026-07-12

### Fixed
- show and repair all high-risk alerts (919bb74)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.339 - 2026-07-12

### Fixed
- keep workbench voting focused on features (1ec3991)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.338 - 2026-07-12

### Fixed
- show today plan onboarding state (e6e61e8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.337 - 2026-07-12

### Fixed
- render today plan cold start copy (f9a54e9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.336 - 2026-07-11

### Added
- include sanitized diagnostics in feedback (9a45a4d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.335 - 2026-07-11

### Fixed
- restore bundled webview icons (21cdad0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.334 - 2026-07-10

### Changed
- rebuild project growth module graph (f8179e9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.333 - 2026-07-10

### Fixed
- show real growth module names (b7ba2d1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.332 - 2026-07-10

### Added
- reduce growth graph UI black box (72b3c48)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.331 - 2026-07-10

### Added
- derive growth modules from real dependency scan (740eefc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.330 - 2026-07-10

### Fixed
- match roadmap viewport canvas layout (ef5b3b1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.329 - 2026-07-10

### Added
- derive growth risks from dependency graph (744f182)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.328 - 2026-07-10

### Added
- analyze growth dependencies with dependency cruiser (072cda0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.327 - 2026-07-10

### Fixed
- make growth canvas own the viewport scroll (b799a3e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.326 - 2026-07-10

### Fixed
- unify growth navigation and startup responsiveness (4cdd92f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.325 - 2026-07-10

### Added
- visualize project growth architecture as graph (bbf33a1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.324 - 2026-07-10

### Changed
- SoloMap pre-session auto-backup [2026-07-10T09:04:53.736Z] (0a59ec5)
- SoloMap pre-session auto-backup [2026-07-10T08:58:56.121Z] (e8676f7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.323 - 2026-07-10

### Fixed
- align growth graph visuals and pyramid title (49966c8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.322 - 2026-07-10

### Fixed
- localize roadmap panel title (fa2c91a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.321 - 2026-07-10

### Fixed
- align roadmap and growth graph UI (eee8240)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.320 - 2026-07-10

### Fixed
- make project views respond immediately (395ffcd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.319 - 2026-07-10

### Fixed
- make project views local-first (62d2fe3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.318 - 2026-07-10

### Changed
- improve project growth overview for newcomers (0c16915)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.317 - 2026-07-10

### Changed
- improve project growth graph v2 (dc6c1b6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.316 - 2026-07-10

### Fixed
- localize project growth graph copy (c5fdb88)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.315 - 2026-07-10

### Fixed
- align roadmap translations and growth graph labels (0b8c1e8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.314 - 2026-07-10

### Fixed
- translate project growth webview and align header topbar with other views (92ad85b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.313 - 2026-07-10

### Added
- design and implement workbench and project growth view with early access onboarding (c02eac0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.312 - 2026-07-09

### Changed
- fix sidebar failed check action label (0df2259)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.311 - 2026-07-09

### Added
- complete project growth data loop (dc0ec60)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.310 - 2026-07-09

### Added
- add project growth data snapshots (4a2b02a)

### Docs
- define project growth data layer (d0d453c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.309 - 2026-07-09

### Fixed
- scope sidebar conversation expand handlers (a63f21d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.308 - 2026-07-09

### Fixed
- make sidebar conversation expand explicit (fc0377c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.307 - 2026-07-09

### Fixed
- restore sidebar conversation expand toggles (3beca4c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.306 - 2026-07-09

### Added
- add first-run agent readiness guide (aaf948b)

### Fixed
- scope run index backfill to project actions (c1d73b0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.305 - 2026-07-09

### Fixed
- preserve sidebar conversation details during refresh (1662148)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.304 - 2026-07-09

### Added
- use run index for portfolio investment stats (927e309)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.303 - 2026-07-09

### Added
- index agent runs in sqlite (4ca6461)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.302 - 2026-07-09

### Changed
- add minimal project foundation (9f3174f)

### Fixed
- label GitHub issue and PR links (d5274d7)
- keep foundation ci stable (08a2fe4)
- update website security dependencies (cdbb3db)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.301 - 2026-07-09

### Fixed
- avoid root solomap global fallback (ce89260)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.300 - 2026-07-09

### Added
- add pull request action handling (6bd7544)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.299 - 2026-07-09

### Fixed
- let agents resolve project issues (0117c7d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.298 - 2026-07-09

### Fixed
- prefer digests for agent impact stats (e3a914c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.297 - 2026-07-03

### Fixed
- settle conversations from final status files (a41515a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.296 - 2026-07-01

### Fixed
- keep agent status reconciliation project-scoped (1f26461)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.295 - 2026-07-01

### Fixed
- keep sidebar latest conversation rooted (f21d774)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.294 - 2026-07-01

### Fixed
- make conversation startup terminal-first (b4c56bc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.293 - 2026-07-01

### Fixed
- reconcile stale continuation conversations (c962d26)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.292 - 2026-07-01

### Fixed
- unify agent conversation lifecycle state (3126b9c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.291 - 2026-07-01

### Added
- add project investment analytics (8cdd128)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.290 - 2026-06-30

### Fixed
- run scheduled tasks in bound project (39502bb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.289 - 2026-06-30

### Fixed
- unify scheduled automation settings entry (5976ffa)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.288 - 2026-06-30

### Added
- support multiple scheduled automation tasks (fe884aa)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.287 - 2026-06-30

### Added
- add scheduled automation tasks (4e4b653)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.286 - 2026-06-28

### Fixed
- stabilize today plan refresh logic (9f65f9a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.285 - 2026-06-28

### Fixed
- filter low value learning prompt signals (875e92a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.284 - 2026-06-28

### Fixed
- correct innerHTML escape tags to restore runtime rendering (bdbf8e2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.283 - 2026-06-28

### Added
- optimize global focus panel with action buttons, nested todos and select bias (8e48cf6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.282 - 2026-06-28

### Fixed
- implement path sanitization and shift-left junk filtering in learning ledger and run digest (a4d2cb7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.281 - 2026-06-28

### Fixed
- filter junk and local private data in learning ledger and run digest (e558154)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.280 - 2026-06-28

### Changed
- Use execution graph experience hints in prompts (cb73b3a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.279 - 2026-06-28

### Changed
- Enhance execution graph and learning candidate tracking (dc79ca7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.278 - 2026-06-28

### Fixed
- preserve disabled review mode (2268515)

### Docs
- require generated script and idempotency checks (376a2f7)
- protect persisted user settings (bdcadd3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.277 - 2026-06-28

### Changed
- Tighten agent decision boundaries (5b85621)

### Fixed
- prevent duplicate reviews and preserve settings (d58ffec)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.276 - 2026-06-27

### Changed
- Pin marketplace display name (7792829)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.275 - 2026-06-27

### Changed
- Add sidebar focus timer control (d7ba0b1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.274 - 2026-06-27

### Changed
- Add automatic learning promotion suggestions (0637128)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.273 - 2026-06-27

### Changed
- Add SoloMap startup pack memory gate (0c40021)

### Docs
- update brand name '独道' on pro subscription, terms of service and privacy policy pages (73ce694)
- conditionally display '独道 SoloMap' in footer for Chinese locale (91027ee)
- conditionally display '独道 SoloMap' in top header for Chinese locale (9e6f979)
- use brand name '独道' for Chinese website title and localization (5a9c0bc)
- add chinese naming analysis report and index (5e523af)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.272 - 2026-06-26

### Changed
- Refine automation task settings UI (d90bc13)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.271 - 2026-06-26

### Changed
- Add automation tasks for agent runs (4fc1331)

### Docs
- Update milestone poster with methodology loop and pain point hook (ce0a573)
- Update milestone poster to reflect VS Code and visual agent features (5beeb39)
- Append output folder constraint to agent.md (67eb9be)
- Move milestone poster to project directory and update reference (022b6b7)
- Scale review and milestone celebration (f72ed1e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.270 - 2026-06-25

### Changed
- Fix Passport account link (847766e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.269 - 2026-06-25

### Changed
- Complete Pro activation recovery flow (8b48dea)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.268 - 2026-06-25

### Added
- extend native continuation across agent CLIs (17cfe20)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.267 - 2026-06-24

### Changed
- SoloMap pre-session auto-backup [2026-06-24T03:17:25.477Z] (309f13f)

### Fixed
- scope sidebar continuation actions (95c1ef3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.266 - 2026-06-23

### Fixed
- bind sidebar step continuation actions (acd5a8a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.265 - 2026-06-23

### Changed
- add marketplace keyword opportunity research (87501f8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.264 - 2026-06-23

### Docs
- record Open VSX ranking analysis (ea92caa)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.263 - 2026-06-22

### Changed
- add Open VSX ranking script (daaea2e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.262 - 2026-06-22

### Changed
- add Chinese Open VSX description (dfced75)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.261 - 2026-06-22

### Changed
- optimize Open VSX search metadata (de723b2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.260 - 2026-06-22

### Fixed
- stabilize roadmap and sidebar conversations (0e6319b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.259 - 2026-06-22

### Added
- add loop focus panel and stabilize sidebar refresh (ec992d2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.258 - 2026-06-22

### Fixed
- stabilize project card and roadmap revision inputs (560228e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.257 - 2026-06-22

### Fixed
- stabilize local-first project interactions (d5a54e0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.256 - 2026-06-22

### Fixed
- preserve sidebar conversation mode switches (a4899e2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.255 - 2026-06-22

### Fixed
- simplify sidebar security audit actions (31ad43d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.254 - 2026-06-21

### Changed
- split sidebar view and services (0be3ebc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.253 - 2026-06-21

### Changed
- unify webview client runtime (f9a25e2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.252 - 2026-06-21

### Changed
- unify roadmap and sidebar actions (d1c4823)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.251 - 2026-06-21

### Changed
- clear sidebar module tails (d223206)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.250 - 2026-06-21

### Changed
- consolidate extension data boundaries (39b45cb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.249 - 2026-06-21

### Changed
- split low-risk extension modules (95b43f7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.248 - 2026-06-21

### Fixed
- dedupe external data refreshes (44c124d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.247 - 2026-06-21

### Fixed
- prioritize local data loading (ecc44c5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.246 - 2026-06-20

### Fixed
- restore sidebar actions and pro refresh (043b757)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.245 - 2026-06-20

### Fixed
- stabilize agent model discovery (89158d2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.244 - 2026-06-20

### Fixed
- fold review conversations under parent (bec126d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.243 - 2026-06-20

### Fixed
- run review agent for solo tasks (7b035ea)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.242 - 2026-06-20

### Added
- add project foundation and security action signals (1fa6832)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.241 - 2026-06-19

### Changed
- split extension modules (6e1274a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.240 - 2026-06-19

### Fixed
- quiet tsconfig diagnostics (e243ff4)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.239 - 2026-06-19

### Changed
- split helpers from extension (4ba6873)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.238 - 2026-06-19

### Fixed
- unify codex continuation across entries (17984cf)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.237 - 2026-06-17

### Fixed
- resolve codex continuations by exact run session (6b23c3d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.236 - 2026-06-17

### Fixed
- recover codex sessions from run output (4d035cb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.235 - 2026-06-17

### Fixed
- capture codex continuation sessions strictly (897c6ca)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.234 - 2026-06-17

### Fixed
- include codex exec sessions when resuming (7e4489a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.233 - 2026-06-15

### Fixed
- keep continuation cards resumable (5fae76e)

### Docs
- document learning pipeline methodology (5063986)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.232 - 2026-06-15

### Fixed
- record continuations without task status judgment (82434e6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.231 - 2026-06-15

### Fixed
- preserve native session for continuation cards (9f9f7fb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.230 - 2026-06-15

### Fixed
- infer portfolio priorities by active state (8550675)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.229 - 2026-06-15

### Added
- add unified learning ledger pipeline (9e055fd)

### Docs
- add video comment templates for marketing (473b17f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.228 - 2026-06-15

### Fixed
- preserve solo mode while project nodes load (0d899a8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.227 - 2026-06-15

### Fixed
- keep sidebar project refresh local first (84ee9f5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.226 - 2026-06-14

### Changed
- Fix mobile hero preview width (dccb46f)

### Fixed
- localize ability settings and guard extension publish (8a720de)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.225 - 2026-06-14

### Fixed
- preserve step conversations when linking solo (b5d76e9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.224 - 2026-06-14

### Fixed
- translate linked sidebar conversation status (ad7df4a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.223 - 2026-06-14

### Fixed
- move roadmap settings to project profile (e9ce625)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.222 - 2026-06-14

### Fixed
- flatten continuations and cache sidebar refreshes (f2a8989)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.221 - 2026-06-14

### Fixed
- close sidebar and continuation card regressions (1517e05)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.220 - 2026-06-14

### Fixed
- restore sidebar latest run and conversation scrolling (352eb89)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.219 - 2026-06-13

### Fixed
- stabilize sidebar latest conversation card (b25154f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.218 - 2026-06-13

### Added
- upgrade conversation continuation tree UI and interactive folding in sidebar (13fa215)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.217 - 2026-06-13

### Fixed
- use codex transcripts for continuation cards (d47ce2d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.216 - 2026-06-13

### Fixed
- restore native tty continuation flow (dbbaf9b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.215 - 2026-06-13

### Fixed
- track codex continuation terminals (588a1fb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.214 - 2026-06-13

### Fixed
- keep continuation UI as folded history only (79edd96)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.213 - 2026-06-13

### Fixed
- restore sidebar continuation terminal flow (8b3ac89)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.212 - 2026-06-13

### Fixed
- route sidebar continuation into tracked composer (eab13d1)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.211 - 2026-06-13

### Added
- record codex continuation runs via app server (b4a6273)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.210 - 2026-06-12

### Fixed
- move rollback action to conversation header (42e7fac)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.209 - 2026-06-12

### Added
- open conversation changed files in baseline diff (a4a56e3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.208 - 2026-06-12

### Fixed
- surface rollback action in roadmap result cards (315c662)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.207 - 2026-06-12

### Fixed
- show sidebar rollback actions for conversations (46f111b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.206 - 2026-06-12

### Changed
- SoloMap pre-session auto-backup [2026-06-12T12:43:32.654Z] (70ac8a0)

### Fixed
- preserve sidebar project selection during refresh (0f1bf31)

### Docs
- add Bilibili video cover design plan and futuristic cockpit background image (bae19a5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.205 - 2026-06-12

### Added
- remove SoloMap prefix from terminal titles and configure brand SVG logo icon (89c8821)

### Changed
- Update terminal session title to use project-first name formatting, and change terminal icon to S-like ThemeIcon('symbol-string') (d6cc48e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.204 - 2026-06-12

### Changed
- Fix rating card interpolation bug by binding values client-side in applyLanguage (292979a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.203 - 2026-06-12

### Changed
- Refactor terminal naming to use solomap + projectName pattern, change terminal icon to rocket ThemeIcon, shrink project-synced-tag styling weight, and add rating card component inside feedback overlay (a9b4d9f)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.202 - 2026-06-12

### Changed
- Clean up project card layout by removing always-visible issues stats line, show lightweight synced tag next to project name, only show New Issue button in expanded state, and align quick note input with toggle button (0f5386f)
- fix website deploy workflow node runtime (70ba561)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.201 - 2026-06-12

### Changed
- Update workflow check logic to evaluate latest run of all workflows, fix release check URL error, align Action title, align normal check badges to right, and update issue collapse button style (ff0d3b2)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.200 - 2026-06-12

### Changed
- Redesign sidebar delivery action panel for premium UX and better layout (b97d432)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.199 - 2026-06-12

### Changed
- refine sidebar action summary (b341077)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.198 - 2026-06-12

### Changed
- keep sidebar delivery panel persistent (6b43fc0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.197 - 2026-06-12

### Changed
- improve sidebar delivery action panel (ce8391c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.196 - 2026-06-12

### Added
- complete Flow execution trace, micro-loop corrections, and attribution logic (ab79fa7)

### Changed
- fix sidebar delivery health signal (1979124)

### Docs
- add 10k openvsx downloads celebration poster (de7aedc)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.195 - 2026-06-10

### Fixed
- gate flow tab for pro users (0fcc099)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.194 - 2026-06-10

### Added
- rename execution modes and highlight flow (89d48a3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.193 - 2026-06-10

### Added
- refine flow composer and trace handling (a961aa6)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.192 - 2026-06-10

### Added
- add flow mode v1 orchestration (7c40dee)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.191 - 2026-06-10

### Changed
- fix agent cli model refresh after cli switch (33b2d36)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.190 - 2026-06-10

### Fixed
- stabilize model selector refresh (68a5bae)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.189 - 2026-06-10

### Added
- add agent model selectors (19f75a7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.188 - 2026-06-10

### Fixed
- refresh website marketplace download stats (5241b3e)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.187 - 2026-06-09

### Changed
- Unify settings ability management (b32ada3)
- SoloMap pre-session auto-backup [2026-06-09T23:37:54.913Z] (1e8ea50)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.186 - 2026-06-09

### Added
- adjust quick-note input position, fix issue category classification, and implement category-specific roadmap templates (16b14de)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.185 - 2026-06-09

### Added
- add quick note issue input and session git pre-backup and rollback support (4f42c0a)
- display live plugin downloads/installs on marketplace buttons in landing page footer (af57e92)

### Changed
- add github actions workflow to auto deploy website on website changes (0aea4f5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.184 - 2026-06-07

### Changed
- docs, ui & tests: add issue contributor incentive to readme, custom scrollbar for strategy pyramid, helper explanation for pro expiration, and actual project minutes logic for time load assessment (11d45dd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.183 - 2026-06-07

### Changed
- Unify harness enhancement install controls (e1dcfb4)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.182 - 2026-06-06

### Changed
- docs & ui: fix brand translation, adjust delivery boundary link, unify roadmap webview title, and add logo to strategy pyramid header (0de71c0)
- Remove project-scoped agent doctrine (5767fa2)
- Add project agent action doctrine (ac319a3)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.181 - 2026-06-06

### Changed
- Add cross-agent handoff experience layer (5668484)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.180 - 2026-06-06

### Changed
- Allow parallel agent conversations (1781a62)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.179 - 2026-06-06

### Changed
- Optimize VS Code Marketplace SEO and marketing copy (88cc257)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.178 - 2026-06-06

### Changed
- Complete strategy pyramid cockpit (200f5ec)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.177 - 2026-06-06

### Changed
- Fix conversation status and strategy pyramid UI (931d531)
- Refine Chinese hero slogan copy (replace hacker with entrepreneur) (f405c19)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.176 - 2026-06-06

### Changed
- Optimize website footer, navigation responsive layout, professional privacy policy, slogans, and multi-language routing (ca8f634)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.175 - 2026-06-06

### Changed
- Optimize website landing styles, replace cheap emojis with glassmorphic design system, upgrade multiline structured footer, rewrite sequential pure-CSS agent timeline preview animation, and add complete Privacy Policy and Terms of Service endpoints (75fe7d7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.174 - 2026-06-06

### Changed
- Build paid strategy pyramid cockpit (75824f5)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.173 - 2026-06-06

### Changed
- Associate XSL stylesheet to sitemap.xml to render structured tables in browsers (d14b9cb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.172 - 2026-06-06

### Changed
- Fix TS2345 type error, exclude search crawlers from GEO redirection, and implement HTML structured sitemap for Googlebot indexing (225a10c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.171 - 2026-06-06

### Changed
- Optimize website SEO, GEO language redirection, sitemap regional links, interactive FAQ design, and Pro page marketing flow (c1a3728)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.170 - 2026-06-06

### Changed
- Improve Pro page SEO and marketing copy (006d780)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.169 - 2026-06-06

### Changed
- Redesign SoloMap Pro subscription page (bf5d35d)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.168 - 2026-06-06

### Changed
- Add nonce-bound Pro subscription flow (ac54e82)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.167 - 2026-06-06

### Changed
- Fix Pro auth recovery and settings entry (365a4b9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.166 - 2026-06-06

### Changed
- Connect SoloMap Pro checkout flow (2d35ca7)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.165 - 2026-06-06

### Changed
- Add Passport device authorization flow (5c8f06c)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.164 - 2026-06-06

### Changed
- Wire Passport OIDC access check (3fe6156)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.163 - 2026-06-06

### Changed
- Add Passport grant flow for Pro strategy pyramid (8879ff0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.162 - 2026-06-06

### Changed
- Gate strategy pyramid entry for Pro users (d40225a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.161 - 2026-06-05

### Changed
- Add strategy pyramid view entry (91abd0a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.160 - 2026-06-05

### Changed
- Gate strategy pyramid behind Pro access (4a11884)
- Document Flow mode execution decisions (8bfb45c)
- Document trace indexing and visibility boundaries (9122a0e)
- Document objective planning and evaluation gates (5321e4a)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.159 - 2026-06-05

### Changed
- Fix wordmark PNG transparency (5cf6c40)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.158 - 2026-06-05

### Changed
- Redesign SoloMap wordmark asset (15893ad)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.157 - 2026-06-05

### Changed
- Polish brand marks and scrollbars (a861d34)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.156 - 2026-06-05

### Changed
- Fix marketplace logo reference for packaging (ae0f64b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.155 - 2026-06-05

### Changed
- Adopt redesigned logo and upcoming platform CTAs (82ac59b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.154 - 2026-06-05

### Changed
- Align sidebar icon with VS Code activity bar (fc2852e)
- Add redesigned SoloMap logo SVGs (4881011)
- Expand website docs and native hero (5b3b64d)
- Load Cloudflare env for website deploy (b1c42a6)
- Improve website GEO content (a26e16e)
- Document execution trace pricing boundary (9570c1f)
- Refine execution trace panel as control surface (abed1f8)
- Document micro loop scoring gates (5dba9a7)
- Document execution trace storage and panel form (1c1a63c)
- Clarify micro loop session strategy (cf0b400)
- Document micro execution trace methodology (bf2caa1)

### Docs
- improve SVG logo to match PNG styling (2d6bb5d)
- add new minimalist SVG logo (7727fbe)
- add new logo lockup with text option (52afae5)
- add new simplified logo proposal (679edbd)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.153 - 2026-06-04

### Changed
- Keep uninstalled enhancements uninstalled on recheck (3996b4b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.152 - 2026-06-04

### Changed
- Improve conversation resume and enhancement risk copy (1816696)
- 建立反馈记录与支持循环 + 微观执行可见性框架 (5c96241)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.151 - 2026-06-04

### Changed
- Add enhancement safety controls (a39170b)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.150 - 2026-06-04

### Changed
- Preserve enhancement install version evidence (1ebdfb8)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.149 - 2026-06-04

### Changed
- Refactor enhancement installation flow (4f3ab86)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.148 - 2026-06-04

### Added
- add Chinese website localization (f69383c)
- add Cloudflare Worker website (c84caeb)

### Changed
- Fix sidebar run status and attachment picker (4152f70)
- bind website worker domains (7adc24c)
- Add SoloMap website design baseline (3d6f062)
- Document Pro early access launch timing (77b14e4)
- Add ROI pricing guidance report (9e8c496)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.147 - 2026-06-03

### Changed
- Prefill feedback issue form fields (c669ba9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.146 - 2026-06-03

### Changed
- Add local usage stats to feedback issues (1834636)
- Document strategy data storage and open core options (8438f33)
- Document strategy view data and licensing boundaries (12123d1)
- Refine portfolio pyramid strategy view (86e69b9)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.145 - 2026-06-03

### Added
- generate release notes automatically (fc77ba0)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.

## 0.0.144 - 2026-06-03

### Added
- consume harness enhancement context (1b8c4cb)

### Release Checks
- Built from repository commits and packaged by the release workflow.
- Marketplace and Open VSX publishing are handled by CI; Open VSX visibility may lag after publish succeeds.
