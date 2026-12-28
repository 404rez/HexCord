# HexCord 1.6 streaming and audio

All three additions start disabled. The [review log](../../catalog/safe16.review.json) records six related exclusions.

- **EquibopStreamFixes** uses the current Go Live encoder dimensions, frame rate and bitrate range. Set the bits-per-pixel percentage, desktop keyframe interval and optional suppression of idle frame reduction. Higher targets may consume more bandwidth. The adapter preserves Discord's selected resolution, frame rate, entitlements and bitrate ceilings. If the host supplies no bitrate ceiling, it leaves the target alone. Restart after enabling or disabling patches. Discord updates can change these patch points.
- **SoundCordPlayer** opens from plugin settings, the toolbox or a message containing a public SoundCloud track or set link. Queue up to 50 links and open each manually. Press Play inside the [official SoundCloud widget](https://developers.soundcloud.com/docs/api/html5-widget). SoundCloud receives the public link and normal connection metadata. The desktop player uses a temporary session with downloads, popups and permission requests disabled. Closing the queue leaves the player running. Use Close player to stop playback. Logout or disabling clears the queue and closes the player. Up to 100 favorites persist in HexCord settings, shared by local accounts. The port omits account sync, private tracks, extracted client IDs and media downloads.

Offline tests use synthetic encoder fixtures and simulated Electron windows. Live patch matching, widget availability and playback require desktop verification.

### SoundcloudRichPresence

Enable SoundCordPlayer and SoundcloudRichPresence on desktop. Disable SoundcloudRPC, which takes precedence for Windows app sessions. Choose **Start public sharing** in the plugin settings and confirm before anything is published. The activity uses the public link's artist and track or playlist names while the player is audible. A playlist shows the set rather than individual tracks. Ads and gaps can affect the audible state. The public link button is optional. No SoundCloud login, browser secret or account history is used. Closing or pausing clears the display on the next check. Sharing resumes for the next audible item until stopped, disabled, superseded or signed out.
