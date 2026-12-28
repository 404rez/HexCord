# Local favorites and personal artwork in HexCord 1.6

The [three optional additions](media16.json) use local, per-account storage. They do not alter Discord limits, membership, identification or official badges. Disabling a plugin keeps your saved data.

- **FreeFav** adapts TestCord's per-account channel favorites, folder names, nicknames and ordering. Right-click a channel, thread or existing DM, choose Local channel favorites and save. Search by folder, nickname or server in settings or the toolbox. Up and Down move items in the full list. The independent collection holds up to 500 shortcuts. Discord's native favorites and remote sync stay separate.
- **GifTransfer** adapts the TestCord backup and verification tools and accepts the OpenCord JSON layout. Enable HeartGifs as its dependency. In plugin settings, select a GifTransfer JSON backup, a SaveFavoriteGIFs JSON array, or your cached favorites. Review the proposed public Tenor, Giphy and Klipy links before importing. The destination is the local HeartGifs library, which holds up to 1,000 links. Existing links keep their folders. Query strings and fragments are discarded. Export saves a local JSON file containing the URLs and folders. Treat it as private. Files must be at most 2 MiB with up to 10,000 entries. No remote GIFs are fetched during review.
- **MyBadges** adapts Esharq's local image manager. In settings, select up to eight personal PNG, JPEG or WebP images of up to 2 MiB each, name them and choose their display size and placement. Each thumbnail is re-encoded locally as a 64-pixel PNG. Reopen your own profile to refresh. Tooltips identify personal artwork. CustomBadges remains the separate emoji and text option.

See [the other seven decisions](media16.review.json) for overlap and exclusion details.
