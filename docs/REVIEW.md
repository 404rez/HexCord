# Source review

Preliminary static screening of pinned archives. No upstream installers or plugin JavaScript ran. No snapshot has been certified safe.

Entries are plugin declarations in common source locations. Internal folders starting with an underscore are excluded. The scan omits large source files over 3 MB, nested and unconventional entry points, generated plugins and transitive dependencies. See inventory.json for skipped candidates and raw source paths.

6,180 entries grouped into 1,167 catalog rows by normalized declared name, identical source or explicit alias. These rows are comparison groups, not a count of working or safe plugins. Common names can hide different implementations. Similar features with different names may remain. No discovered code is enabled by the catalog.

## Review signals by repository

Each column counts entries with a matching text pattern, including matches in comments. Native includes process APIs and bridges. Sensitive includes clipboard and credential terms. Neither a hit nor a lack of hits proves safety.

| Snapshot | Entries | Network | Native | Dynamic | Sensitive | Storage |
|---|---:|---:|---:|---:|---:|---:|
| [Vendicated/Vencord](https://github.com/Vendicated/Vencord/tree/39263b01c71bc93d0c31dab5df4d28dfc99f29aa) | 168 | 27 | 11 | 0 | 10 | 10 |
| [Equicord/Equicord](https://github.com/Equicord/Equicord/tree/3da8577e4f10acaf1a170c0e4b2bcac9771b7f47) | 374 | 70 | 36 | 0 | 38 | 50 |
| [VitalArgon/Argon](https://github.com/VitalArgon/Argon/tree/3ae3622ac10d8fb9cf251e1289691c4aa0b0ae98) | 390 | 76 | 38 | 0 | 40 | 50 |
| [KittyCord-Production/Kittycord](https://github.com/KittyCord-Production/Kittycord/tree/348ae0245b25605dae4f9f0faf695a91ee24539e) | 440 | 87 | 60 | 0 | 46 | 69 |
| [EVCORD/evencord](https://github.com/EVCORD/evencord/tree/9b8ec60f6a47f34bd9e86c4d5b38f5b171500a54) | 423 | 78 | 41 | 0 | 42 | 57 |
| [ImHisako/Illegalcord](https://github.com/ImHisako/Illegalcord/tree/b82821f54199d490a1bf5b53d613723dd1bb9d73) | 457 | 92 | 65 | 0 | 61 | 71 |
| [kanvekin/Kernixcord](https://github.com/kanvekin/Kernixcord/tree/ea050618a453b23fbed23aacc2f24125647e2649) | 452 | 90 | 46 | 1 | 51 | 67 |
| [Endcord/Endcord](https://github.com/Endcord/Endcord/tree/f25428eed516d004cef451bc67fecab687289381) | 467 | 79 | 4 | 0 | 43 | 65 |
| [LOSTSTR/Esharq](https://github.com/LOSTSTR/Esharq/tree/d75b93a68fb8cf88bd636b2438ca8d7d6b21bfb6) | 478 | 92 | 45 | 0 | 53 | 80 |
| [TestcordDev/TestCord](https://github.com/TestcordDev/TestCord/tree/1504442e9b7a09dcc27bdf8aaea6883d0934e4b5) | 883 | 183 | 126 | 6 | 135 | 169 |
| [MasuRii/OpenCord](https://github.com/MasuRii/OpenCord/tree/05169dfdb224ba878099cc8e6754df21bf174655) | 1132 | 224 | 127 | 3 | 147 | 186 |
| [nightcord/nightcord](https://source.nightcord.st/nightcord/nightcord/src/commit/a1e62580a6ea99890ae7ed9ea0cad18d18ca1a86) | 516 | 122 | 67 | 0 | 69 | 100 |

## Exclusions

Kernixcord, OpenCord and Nightcord contain 1, 3 and 3 compiled discord_voice.node files respectively under stereoInstaller.desktop. Excluded along with every upstream executable, account integration, plugin loader and update mechanism. The root package.json files had no preinstall, install, postinstall or prepare scripts. This does not cover dependencies or custom scripts.

All twelve snapshots carried GPL version 3 license text at the root. Per-file provenance still needs review before porting code. Pins identify the upstream revisions requested. Archive digests in inventory.json identify the bytes inspected locally, not publisher signatures.

## Reproduce

Use Python 3.11+ with the ZIP files listed in pins.json named after each repository, e.g. Vencord.zip. Run `python scripts/scan.py PATH_TO_ZIPS` then `python scripts/build.py` and `python scripts/coverage_report.py`. The app also works directly from the checked-in catalog without downloading anything.

## 0.8 review

The 0.7 baseline contained 168 upstream groups and 140 additions. Of 859 catalog-only groups, 31 now have implementations. [Backlog](../catalog/backlog.csv) lists the other 828. Run `python scripts/backlog.py PATH_TO_ZIPS` after regenerating coverage. This verifies all 12 archive hashes, scans entry points for integration features and merges the earlier inventory signals across forks. Only reviewed selections are included in staging. Static signals cannot establish compatibility.

| Review status | Groups | Decision |
| --- | ---: | --- |
| Credentials, bulk automation, access or entitlement, code loading | 35 | Exclude account secrets, unsolicited messaging, bypasses and arbitrary code loaders. |
| Overlap | 9 | Existing actions or features cover the use case. |
| Deferred host integration | 7 | Requires new APIs, store handling or conflict checks. |
| Unassessed | 777 | Individual compatibility and security decisions pending. This includes other potentially unsuitable groups. |

Source notes for the 23 family additions are in [appearance](ports/appearance.md), [navigation](ports/nav.md), [messaging](ports/messaging.md), [media](ports/media.md) and [productivity](ports/productivity.md).

AutoJumpToMessage follows Equicord's k304 implementation. Matching forks share the notification event. The adaptation also ignores unknown channels. The host manages the Flux subscription. EsharqDiagnostics adapts LOSTSTR's OpenCord entry under src/esharqplugins. The settings and toolbox actions replace HeaderBarAPI. The report counts declarations and samples renderer heap if exposed. It avoids native process access, profiler hooks and speculative per-plugin cost scores. Timed scans run only in the open report.

[Patch provenance](../overlay/ports.json) records the six additional GPL ports. Endcord's NoDraftLengthLimit handles both constant and inline truncation forms. TestCord's DisableCompression retains the original method signature, NewlinesInCommands uses the command editor and NoStreamPopout retains both settings. Equicord's BetterPollDetails is grouped so both replacements must match. It only displays data already present. HomeTyping uses the narrower Home icon target, with a local text indicator and the host's private channel store. BetterFolders and ServerListAPI patch separate expressions in the same module. Validate their combination in Canary.

All tests use offline samples, temporary installer fixtures or mocked host APIs. Canary still needs verification of actual module matches, menus, notifications, voice APIs, composer ordering with other plugins and the widened layout at different zoom levels. No live client was installed or repaired during 0.8 preparation.

## 0.9 review

The 339 groups in 0.8 grew to 428 with 89 additions. The [backlog](../catalog/backlog.csv) tracks 739 other groups. Of these, 685 await compatibility assessment, 14 overlap existing behavior and five need additional host integration. We excluded 35 candidates involving credentials, bulk automation, access restrictions or code loading. A wider search for declarations outside the inventory found framework code, examples and nested variants. The archives do not establish 2,000 distinct usable plugins.

The nine 0.9 family guides are [chat](ports/chat09.md), [text](ports/text09.md), [messages](ports/messages09.md), [visuals](ports/visuals09.md), [audio](ports/audio09.md), [extras](ports/extras09.md), [navigation](ports/paths09.md), [productivity](ports/work09.md) and [tools](ports/tools09.md). The following entries cover the other 23 ports. Each manifest identifies the selected project. The implementation files retain attribution.

- [Notifications](../catalog/alerts09.json) use Equicord's message, ping and keyword concepts, OpenCord's friend status events and TestCord's deleted mention detection. KeywordNotify matches up to 50 literal phrases with session history. It avoids regular expressions and patching the inbox. Notification previews can expose text on screen.
- [Contacts and servers](../catalog/people09.json) include TestCord's UserNotes, UserFlags, BetterFriendList and RelationshipIndicators. Notes are local plaintext by account. The friend directory is separate from the native page. Equicord's FriendshipRanks and MoreUserTags use cached data. Kittycord's ProfileMedia limits downloads to explicit actions on supported CDN URLs. ServerDiff compares manual local snapshots without rolling changes back. Kernixcord's ServerPinner uses a context menu.
- [Local controls](../catalog/local09.json) include FriendTags with &tag search, BetterBlockedUsers with separate blocked and ignored results, and BetterCommands with /refreshcommands. GatewayLogger reports aggregate event counts without payloads. IgnoreCalls filters local ringing and SilenceUsers filters incoming server mention metadata. Both require removable dispatcher interceptors and cannot suppress notifications sent independently to other devices.
- [Patch sources](../overlay/ports.json) include InviteDefaults, CustomStatusTimeouts and NotificationTitle from Equicord. The adaptations default to seven-day invites, deduplicate timeout choices and respect notification redaction.

The registration test checks the generated plugin imports, registry bindings and source maps across three renderers. Tests use synthetic patch inputs, mock stores and disposable browser profiles. Actual Discord module matches, voice controls and interaction between enabled plugins still require Canary testing.

## 1.0 review

Version 1.0 adds 80 optional plugins to the previous 428 groups. The [1.0 release guide](https://github.com/404rez/HexCord/blob/e1ae121/README.md#whats-in-10) links implementation notes for each family. Pinned upstream remains unchanged. The gear entry uses the HexCord name and keeps the existing settings route.

Of the 659 candidates remaining at 1.0, 602 await compatibility assessment, 18 overlap existing implementations and four need further host integration. The 35 exclusions for credentials, bulk automation, access restrictions and code loading remain. HideMutedCategories is now integrated. WebcamStartNotifier overlaps VideoStartNotifier, ReactionLogger overlaps ReactionTracker, IdlePage overlaps PrivacyCurtain and TimelessClips targets the same length choices as ClipsEnhancements.

The batch checks compare all 80 new entry points to staging, check declarations and dependency names, check the plugin registry in three bundles and exercise selected behaviors in mock stores and offline Chromium. A source declaration does not prove that the patch still matches Discord or that a third-party endpoint is available. Canary validation is pending.

## 1.1 review

The [four guides](https://github.com/404rez/HexCord/blob/093dfdc/README.md#whats-in-11) describe 115 additions to the previous 508 groups. BetterBackreading and CtrlEnterSave now have implementations. RecentDMSwitcher offers directional navigation. SavedMessages uses a self chat, distinct from local bookmarks.

The 544 remaining groups at 1.1 include 478 awaiting assessment, 24 overlaps, and two pending host integration (VoiceMessagesInBackground and SettingsShortcuts). The other 40 were excluded for credential handling (10), bulk automation (12), access or entitlement bypass (10) and code loading (8). Each row links a decision to an archive path. Unassessed entries carry no compatibility guarantee.

Checks cover the entry points, default state and dependencies of the 1.0 and 1.1 batches, registration in three bundles and selected behaviors with offline fixtures. Discord selectors, patches, permissions, live voice, external endpoints and account changes still require Canary testing.

## 1.2 review

The 130 optional additions bring the source count to 753. Each of the [four guides](https://github.com/404rez/HexCord/blob/21445a175cbb6cbe4797af02f01f1f8901fea9d1/README.md#whats-in-12) covers a separate manifest. Upstream remains pinned. Source choices include direct ports such as TestCord's FastRender and independent implementations using supported host APIs. The earlier deferred voice player and settings shortcuts now use a message menu and the plugin library respectively.

The [414 remaining groups](https://github.com/404rez/HexCord/blob/21445a175cbb6cbe4797af02f01f1f8901fea9d1/backlog.csv) include 295 awaiting further assessment, 45 overlaps, 15 unsupported host or service dependencies, one empty scaffold and 58 exclusions. The latter include credential handling (10), bulk automation (19), access or entitlement bypasses (21) and code loading (8). Each decision is tracked in backlog.py. An unassessed group has no presumption of compatibility.

Examples of overlap include ChromeTabs with ChannelTabs, ExpressionCloner with ExpressionManager, FavouriteAnything with FavoriteAnything and StatusWatch with NotifyUserChanges. The separate GifCaptioner entry overlaps GifMaker. FakeIndicators has no implementation. Browser-only device and capture controls cannot guarantee equivalent behavior on the native Discord audio engine. The reviewed metadata and the installer are independent of Discord account data.

The automated tests use offline Chromium, local loopback services and synthetic stores. They exercise selected operations and lifecycle behavior and check all 585 additions in three bundles. Discord patch matching, live permission handling, remote service responses, local AI model output and device behavior still need Canary verification.

## 1.3 review

We compared the 295 previously unassessed keys against the four new manifests and their matching review files. The sets match exactly. Of these, 45 have optional implementations, 46 duplicate functionality, 32 lack compatible host or service support, 25 need more work and 147 were excluded. The [four guides](https://github.com/404rez/HexCord/blob/1de9b8c362c90b3c8e93c71528c43f1ef019d03c/README.md#whats-in-13) explain implementation limits. For example, Questify filters promotions only and FileUpload supports WebDAV only.

The [369 remaining groups](https://github.com/404rez/HexCord/blob/1de9b8c362c90b3c8e93c71528c43f1ef019d03c/backlog.csv) include the 119 decisions from 1.2. In total there are 91 overlaps, 47 unsupported groups, 25 deferred ports, one empty scaffold and 205 exclusions. These are source assessments. A deferred group may still prove incompatible. Run `python scripts/coverage_report.py` then `python scripts/backlog.py ../cord-review` to reproduce coverage and check all 12 archive hashes. Stale or conflicting decisions fail generation.

The combined build has 168 upstream groups and 630 HexCord additions. Registration and default-state checks are separate from behavior fixtures. Live Canary patch matching, account changes, service connectivity, device permissions and capture remain unverified.

## 1.4 compatibility review

We revisited all 25 deferred and 47 unsupported groups. The archived source folder hashes matched the inventory for all 225 declarations in these groups. Fifteen deferred and 27 unsupported groups now have optional ports. The [four guides](../README.md#whats-in-14) distinguish the supported controls from omitted features. A port can require an installed desktop client, an API key, a user-approved domain or a separate player. Source coverage counts implementations. It does not certify external services, devices or live Discord behavior.

The [327 remaining groups](https://github.com/404rez/HexCord/blob/a892e82aad519f4af3e4e2bcd65a7ce5cb168262/backlog.csv) include 10 deferred, 20 unsupported, 91 overlapping, 205 excluded and one empty entry. Three deferred DNS variants share functionality with CustomDNS and remain uncounted. No group moved from an exclusion into the build. The new manifests and matching review files must partition the previous unresolved set exactly. The generator verifies each archive SHA-256 before reading remaining declarations.

Automated coverage includes staged defaults, dependencies, synthetic IPC and session isolation, host event fixtures, offline Web Crypto interoperability, desktop restoration and UI checks. We did not install clients, change actual power plans or DNS, send messages, call external services from plugins or exercise live account settings.

## 1.5 compatibility and overlap review

The four 1.5 manifests and their matching review files partition all 121 targets from 1.4. Five deferred and thirteen unsupported groups now have source implementations, including two shared APIs. This brings coverage to 858 groups, including 168 upstream groups. The [92 search links](../catalog/combined15.json) cover 89 overlaps and three DNS variants. Links include existing alternatives and partial matches. They never increase coverage. HypeSquadChanger lacks a supported membership operation and BetterUserTools spans multiple independent controls.

The [309 outstanding groups](https://github.com/404rez/HexCord/blob/5056625d0dcb6891d99e8a2336cc16182edf1c11/backlog.csv) include 91 overlaps, 205 exclusions and one empty entry. Five remain deferred, including three DNS variants consolidated under CustomDNS, E2EEPrivateChat and HypeSquadSwitcher. Seven remain unsupported. DoubleCall needs a second voice session. PhilsPluginLibrary lacks an independent consumer. SoundcloudRichPresence, SpicetifyJam, TestCordWatch and TenorGifSearch require unavailable services, extensions or credentials. SecureCordOpossum requires an incompatible message format.

The guides describe narrower adaptations and local dependencies. Registration, host fixtures, isolated application tests and browser previews do not establish live Canary compatibility or remote service availability.

## 1.6 compatibility review

The [streaming](ports/safe16.md) and [organization](ports/media16.md) families revisit 19 entries. Five previously excluded implementations now have bounded alternatives. These use local storage, per-action consent, a sandboxed official player and capture settings within existing limits. SoundcloudRichPresence now reads the public URL of the audible SoundCord widget with session consent. Remote browser session access remains excluded. The remaining thirteen decisions are recorded in [media review](../catalog/media16.review.json) and [streaming review](../catalog/safe16.review.json).

Of the [303 outstanding groups](https://github.com/404rez/HexCord/blob/a4bb7e3ba8bcd76f62784d75ef9593bc46e4d3f0/backlog.csv), 200 remain excluded, 91 overlap, five remain deferred, six require unsupported services or features and one has no implementation. Three of the five deferred DNS variants share CustomDNS. Community downloads and repository references are tracked separately. They do not change the count of 864 groups in the build.

## 1.7 compatibility review

FileSplitter and ProfileKeeper implement local file operations and visual profile snapshots without modifying account entitlements. [Review notes](ports/catalog17.md) describe the narrower behavior, UserPFP overlap and the unresolved Tenor dependency.

The [301 outstanding groups](https://github.com/404rez/HexCord/blob/5883004/backlog.csv) include 198 exclusions, 91 overlapping entries, five deferred, six unsupported and one empty entry. Three of the five deferred entries have a shared resolver in CustomDNS. These counts exclude downloaded community packages.

Of the previous 2,898 source repositories, 34 now supply 48 additional installable downloads including palettes. The separate directory gained 287 repository paths after deduplication, filtering and moving package sources into Browse. Directory results remain unverified leads. The [community guide](COMMUNITY.md) explains coverage and installation.

## 1.8 compatibility review

Three [local adaptations](ports/backlog18.md) bring coverage to 869 groups. Of the [298 remaining groups](https://github.com/404rez/HexCord/blob/d259ed8/backlog.csv), 195 are excluded, 91 overlap, five are deferred, six are unsupported and one lacks an implementation. The [reassessment](../catalog/backlog18.review.json) documents four exclusions.

Fifteen repositories from the previous directory now supply 22 optional downloads with pinned revisions. The 3,136 remaining repositories are search leads. A repository can contain multiple plugins. Community downloads do not count towards built-in coverage.

## 1.9 compatibility review

[Three ports](ports/backlog19.md) add separate controls missing from overlapping implementations. [Three further reviews](../catalog/backlog19.review.json) confirm existing functionality. Of [295 remaining groups](../catalog/backlog.csv), 195 are excluded, 88 overlap, five are deferred, six are unsupported and one lacks an implementation. The 872 groups in source include 168 upstream and 704 HexCord additions.

31 repositories moved from Directory into Browse as optional community packages. Of the 3,105 remaining repository leads, 294 also have searchable member names. They cannot be assumed compatible. HideVoiceVibes depends on an experimental hangout module with no verified match in the pinned host. UnmirrorSelfVideo and WordCount duplicate functionality already in EquiTweaks and WordCount.

## 2.0 compatibility review

Six of the 295 prior catalog groups now have [separate local implementations](../catalog/backlog20.json). The remaining [289 decisions](../catalog/backlog20.review.json) appear on the source catalog cards. They include 82 overlapping groups, 195 exclusions across five categories, five deferred groups, six unsupported groups and one missing implementation. The build checks every review against the source inventory. Existing related-plugin links remain available for the unported entries.

The [community batch](ports/community20.md) moves 106 distinct repository leads from Directory to Browse. The 2,999 remaining links include collections and projects whose compatibility has not been established. The HideVoiceVibes adaptation uses local style selectors and does not patch the experimental module described above. Its live selector match is unverified.

## 2.1 compatibility review

The inventory checks revisited 289 groups against pinned source archives. [13 gained local implementations](../catalog/backlog21.json). The [remaining 276](../catalog/backlog21.review.json) carry forward 69 overlaps, 195 exclusions across five categories, six unsupported groups, five deferred groups and one missing implementation. The automated pass checked coverage, provenance and static signals. It did not perform new manual code reviews for all 276.

[Repository scanning](AUTOMATION21.md) led to 463 local adaptations across 279 projects. The 120 interface packages use local CSS. Downloaded third-party scripts remain inert.

## 2.2 review

The [new mappings](../catalog/mapping22.csv) record feature evidence and selected capabilities. [Ten catalog groups](../catalog/backlog22.json) received limited built-in implementations. The [remaining decisions](../catalog/backlog.csv) cover all 266 outstanding groups including 59 overlaps. [Repository results](../catalog/repositories22.csv) distinguish unavailable archives from projects without adapters.
