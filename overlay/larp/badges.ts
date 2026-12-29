/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Discord's own badge images, listed by https://github.com/Riyoway/discord-badges-assets (MIT).
// The staff and moderator badges are left out on purpose: scammers use fake ones to trick people.

/** Discord only allows pictures from its own address, and Canary and PTB have a different one */
const ASSETS = `${/^(canary|ptb)\.discord\.com$/.test(location.host) ? location.origin : "https://discord.com"}/assets`;

/** `real` matches Discord's own ids for the same kind of badge, so your real one makes way for the one you picked. */
export interface LarpBadge { id: string; name: string; icon: string; largeIcon?: string; real?: RegExp; }
export interface LarpBadgeGroup { title: string; pickOne?: boolean; real?: RegExp; badges: LarpBadge[]; }

export const BADGE_GROUPS: LarpBadgeGroup[] = [
    {
        title: "Nitro",
        pickOne: true,
        real: /^premium/,
        badges: [
            { id: "discord-nitro", name: "Discord Nitro", icon: "https://cdn.discordapp.com/badge-icons/2ba85e8026a8614b640c2837bcdfe21b.png" },
            { id: "nitro-bronze", name: "Bronze Nitro (1 month)", icon: "https://cdn.discordapp.com/badge-icons/4f33c4a9c64ce221936bd256c356f91f.png", largeIcon: `${ASSETS}/0386191373eb17c272df.svg` },
            { id: "nitro-silver", name: "Silver Nitro (3 months)", icon: "https://cdn.discordapp.com/badge-icons/4514fab914bdbfb4ad2fa23df76121a6.png", largeIcon: `${ASSETS}/9d4d362c62da3c985845.svg` },
            { id: "nitro-gold", name: "Gold Nitro (6 months)", icon: "https://cdn.discordapp.com/badge-icons/2895086c18d5531d499862e41d1155a6.png", largeIcon: `${ASSETS}/8725fe12ada9afa51c1a.svg` },
            { id: "nitro-platinum", name: "Platinum Nitro (12 months)", icon: "https://cdn.discordapp.com/badge-icons/0334688279c8359120922938dcb1d6f8.png", largeIcon: `${ASSETS}/746689c803e06be87705.svg` },
            { id: "nitro-diamond", name: "Diamond Nitro (24 months)", icon: "https://cdn.discordapp.com/badge-icons/0d61871f72bb9a33a7ae568c1fb4f20a.png", largeIcon: `${ASSETS}/f3521e2861ff44a0384d.svg` },
            { id: "nitro-emerald", name: "Emerald Nitro (36 months)", icon: "https://cdn.discordapp.com/badge-icons/11e2d339068b55d3a506cff34d3780f3.png", largeIcon: `${ASSETS}/f2b9b02fb22cc6459922.svg` },
            { id: "nitro-ruby", name: "Ruby Nitro (60 months)", icon: "https://cdn.discordapp.com/badge-icons/cd5e2cfd9d7f27a8cdcd3e8a8d5dc9f4.png", largeIcon: `${ASSETS}/ecf86e18838013c9d95a.svg` },
            { id: "nitro-opal", name: "Opal Nitro (72+ months)", icon: "https://cdn.discordapp.com/badge-icons/5b154df19c53dce2af92c9b61e6be5e2.png", largeIcon: `${ASSETS}/b4fc7a9c37ec2fae36e3.svg` },
        ]
    },
    {
        title: "Server boosting",
        pickOne: true,
        real: /^guild_booster/,
        badges: [
            { id: "server-boost-server-boost-1", name: "Server boosting for 1 month", icon: "https://cdn.discordapp.com/badge-icons/51040c70d4f20a921ad6674ff86fc95c.png", largeIcon: `${ASSETS}/ca18353be0e57a2b3b3132fa1c08d6b4.svg` },
            { id: "server-boost-server-boost-2", name: "Server boosting for 2 months", icon: "https://cdn.discordapp.com/badge-icons/0e4080d1d333bc7ad29ef6528b6f2fb7.png", largeIcon: `${ASSETS}/22f99ed6e34eaca48950254c70f8fe8d.svg` },
            { id: "server-boost-server-boost-3", name: "Server boosting for 3 months", icon: "https://cdn.discordapp.com/badge-icons/72bed924410c304dbe3d00a6e593ff59.png", largeIcon: `${ASSETS}/4a2618502278029ce88adeea179ed435.svg` },
            { id: "server-boost-server-boost-4", name: "Server boosting for 6 months", icon: "https://cdn.discordapp.com/badge-icons/df199d2050d3ed4ebf84d64ae83989f8.png", largeIcon: `${ASSETS}/fbafa6adb7c49a6a2c3822521ff2af2f.svg` },
            { id: "server-boost-server-boost-5", name: "Server boosting for 9 months", icon: "https://cdn.discordapp.com/badge-icons/996b3e870e8a22ce519b3a50e6bdd52f.png", largeIcon: `${ASSETS}/0599f90e32c15b532647163edd72f70a.svg` },
            { id: "server-boost-server-boost-6", name: "Server boosting for 12 months", icon: "https://cdn.discordapp.com/badge-icons/991c9f39ee33d7537d9f408c3e53141e.png", largeIcon: `${ASSETS}/e07c08cdc72bcc78b69c76d2c7ceb344.svg` },
            { id: "server-boost-server-boost-7", name: "Server boosting for 15 months", icon: "https://cdn.discordapp.com/badge-icons/cb3ae83c15e970e8f3d410bc62cb8b99.png", largeIcon: `${ASSETS}/c7f26927db5e7806790f4e968038630a.svg` },
            { id: "server-boost-server-boost-8", name: "Server boosting for 18 months", icon: "https://cdn.discordapp.com/badge-icons/7142225d31238f6387d9f09efaa02759.png", largeIcon: `${ASSETS}/c6d88d1d12afe03bdc4ebb747f8d196b.svg` },
            { id: "server-boost-server-boost-9", name: "Server boosting for 24+ months", icon: "https://cdn.discordapp.com/badge-icons/ec92202290b48d0879b7413d2dde3bab.png", largeIcon: `${ASSETS}/d96ed283b74de75692487b7499fb8d09.svg` },
        ]
    },
    {
        title: "Profile",
        badges: [
            { id: "partnered-server-owner", name: "Partnered Server Owner", icon: `${ASSETS}/34306011e46e87f8ef25f3415d3b99ca.svg`, real: /^partner$/ },
            { id: "hypesquad-events", name: "HypeSquad Events", icon: `${ASSETS}/e666a84a7a5ea2abbbfa73adf22e627b.svg`, real: /^hypesquad$/ },
            { id: "hypesquad-bravery", name: "HypeSquad Bravery", icon: `${ASSETS}/efcc751513ec434ea4275ecda4f61136.svg`, real: /^hypesquad_house_/ },
            { id: "hypesquad-brilliance", name: "HypeSquad Brilliance", icon: `${ASSETS}/ec8e92568a7c8f19a052ef42f862ff18.svg`, real: /^hypesquad_house_/ },
            { id: "hypesquad-balance", name: "HypeSquad Balance", icon: `${ASSETS}/9f00b18e292e10fc0ae84ff5332e8b0b.svg`, real: /^hypesquad_house_/ },
            { id: "bug-hunter-level-1", name: "Bug Hunter Level 1", icon: `${ASSETS}/8353d89b529e13365c415aef08d1d1f4.svg`, real: /^bug_hunter_/ },
            { id: "bug-hunter-level-2", name: "Bug Hunter Level 2", icon: `${ASSETS}/f599063762165e0d23e8b11b684765a8.svg`, real: /^bug_hunter_/ },
            { id: "early-supporter", name: "Early Supporter", icon: `${ASSETS}/b802e9af134ff492276d94220e36ec5c.svg`, real: /^early_supporter$/ },
            { id: "early-verified-bot-developer", name: "Early Verified Bot Developer", icon: `${ASSETS}/4441e07fe0f46b3cb41b79366236fca6.svg`, real: /^verified_developer$/ },
            { id: "active-developer", name: "Active Developer", icon: `${ASSETS}/26c7a60fb1654315e0be26107bd47470.svg`, real: /^active_developer$/ },
            { id: "completed-a-quest", name: "Completed a Quest", icon: "https://cdn.discordapp.com/badge-icons/7d9ae358c8c5e118768335dbe68b4fb8.png", real: /^quest_completed$/ },
            { id: "legacy-username", name: "Legacy Username", icon: "https://cdn.discordapp.com/badge-icons/6de6d34650760ba5551a79732e98ed60.png", real: /^legacy_username$/ },
            { id: "orbs-apprentice", name: "Orbs Apprentice", icon: "https://cdn.discordapp.com/assets/content/615334270467aa3d5adc86cc67efee89f8380a87b945a96e89ec2eb37c27993d.png", real: /^orb_profile/ },
        ]
    },
    {
        title: "Account age",
        pickOne: true,
        real: /^account_age/,
        badges: [
            { id: "account-age-seed", name: "Seed: 1 year", icon: "https://cdn.discordapp.com/assets/content/dda73966211a0c16533f8fcd9f1f27c27a628ef562927270e79df9b9c5e6cb12.svg" },
            { id: "account-age-sprout", name: "Sprout: 2 years", icon: "https://cdn.discordapp.com/assets/content/74e1884f930b0d69986f92aeea77d3ff3d3d00c540f386b63e6ebb382d5e927d.svg" },
            { id: "account-age-bud", name: "Bud: 3 years", icon: "https://cdn.discordapp.com/assets/content/217dab12dcb72d4c95f2863e9dddd5c42003345a001684ea55a736172f32eea1.svg" },
            { id: "account-age-sapling", name: "Sapling: 4 years", icon: "https://cdn.discordapp.com/assets/content/26b89419a4f562ab31a1a72eac04833aa1026af937f1d53c088ec258df3db84b.svg" },
            { id: "account-age-blossom", name: "Blossom: 5 years", icon: "https://cdn.discordapp.com/assets/content/1db184b6d10a61a37dc30efdc74d587560fac5291c8bb329977e93bb5a312602.svg" },
            { id: "account-age-redwood", name: "Redwood: 6 years", icon: "https://cdn.discordapp.com/assets/content/6b0f2ed5be272942eeabea3a0289027d164c7b1ce6a76166d1c928a57db762c5.svg" },
            { id: "account-age-sequoia", name: "Sequoia: 7 years", icon: "https://cdn.discordapp.com/assets/content/c095e3e73591843a22dc979d1fcfe3d6cf6841d1f51387d208d19f8bed01deb7.svg" },
            { id: "account-age-bristlecone", name: "Bristlecone: 8 years", icon: "https://cdn.discordapp.com/assets/content/867feeff5acd481c80bae557c586718fb5390bbaaa1cbde55fae296a7884e799.svg" },
            { id: "account-age-stromatolite", name: "Stromatolite: 9 years", icon: "https://cdn.discordapp.com/assets/content/a6f4c487be2aa012f41f1fba40e664f914ede9251f4b967d890ab5c065a29fb7.svg" },
            { id: "account-age-primordial", name: "Primordial: 10+ years", icon: "https://cdn.discordapp.com/assets/content/1d8caace0299b12bcc469c35ce927e838abd9c645a22fe7c556f4394e57fa79b.svg" },
        ]
    },
    {
        title: "Streaming",
        pickOne: true,
        real: /^streaming/,
        badges: [
            { id: "streaming-newcomer", name: "Newcomer: 1 hour", icon: "https://cdn.discordapp.com/assets/content/c56b451e3bf04181182c2529e9bd3659e569ea80f582858090007f0752401b38.svg" },
            { id: "streaming-fledgling", name: "Fledgling: 5 hours", icon: "https://cdn.discordapp.com/assets/content/2e25ba794f6f371ea0f52eb2d3c8fb2b04094a56f388515e13a9bd6d7949a018.svg" },
            { id: "streaming-breakout", name: "Breakout: 20 hours", icon: "https://cdn.discordapp.com/assets/content/4e847b4dca20fbf1c56d3a47cac3c9204f02113c9d5a270ebebdf12909c75848.svg" },
            { id: "streaming-standout", name: "Standout: 75 hours", icon: "https://cdn.discordapp.com/assets/content/27d0e6939f13dcf113243fc9eac642b15e9764ad891e06c5ed78d45a17678582.svg" },
            { id: "streaming-trendsetter", name: "Trendsetter: 150 hours", icon: "https://cdn.discordapp.com/assets/content/af681483be2035f14b0f2bfe2e25a8944c97149172938888ca1008edbe037aad.svg" },
            { id: "streaming-headliner", name: "Headliner: 300 hours", icon: "https://cdn.discordapp.com/assets/content/e69a0c86a476c9782ea1d3e7b5ba308eec3d9d6a3eae6ab8af3180f67d16b468.svg" },
            { id: "streaming-star", name: "Star: 500 hours", icon: "https://cdn.discordapp.com/assets/content/06b6206db966635cf626651bdb94eacce5a23ab05dc7f600f7d31aa482b2058c.svg" },
            { id: "streaming-sensation", name: "Sensation: 1,000 hours", icon: "https://cdn.discordapp.com/assets/content/1a3b9120ecd64c342083c37980b225d29ebf4544da6ab546c9268f87904c9dfe.svg" },
            { id: "streaming-visionary", name: "Visionary: 2,000 hours", icon: "https://cdn.discordapp.com/assets/content/85f714b90ed3ceb1e00e1f2069bf3ebd564962fa940c92540061537a045e54ab.svg" },
            { id: "streaming-phenomenon", name: "Phenomenon: 5,000+ hours", icon: "https://cdn.discordapp.com/assets/content/61331d04b7a9542b38bfa59583360c0b9b93c6496a04f99c0ab37fa1d83ec58a.svg" },
        ]
    },
    {
        title: "Game time",
        pickOne: true,
        real: /^game_time/,
        badges: [
            { id: "game-time-casual", name: "Casual: 1 hour", icon: "https://cdn.discordapp.com/assets/content/b75fcc4dd1c65dfd4169a203e21023453fd6fe853c9b5c1fd839781fda98e80d.svg" },
            { id: "game-time-recreational", name: "Recreational: 5 hours", icon: "https://cdn.discordapp.com/assets/content/f0f32cb2a0003475e443b76a7a2baf454356953ecb84195c7a08c3ce2fd95b70.svg" },
            { id: "game-time-dedicated", name: "Dedicated: 20 hours", icon: "https://cdn.discordapp.com/assets/content/e0c82f41bcad94a2a52713800fbef7687d0d2c6a6066b09d5e5876156d086e1a.svg" },
            { id: "game-time-committed", name: "Committed: 75 hours", icon: "https://cdn.discordapp.com/assets/content/16f2aeb7465c99efce4d67d9333e3ddcf7435d6e60d2f5f93dc0c07bc7c5a69b.svg" },
            { id: "game-time-serious", name: "Serious: 150 hours", icon: "https://cdn.discordapp.com/assets/content/ba26e83fa68189b41837184e38706f41c288dd29ffba266035d1a5ad9adbae22.svg" },
            { id: "game-time-devoted", name: "Devoted: 300 hours", icon: "https://cdn.discordapp.com/assets/content/851b194288f1913ece6c8d99976519e48210580d6f42d994f21e37801611ad54.svg" },
            { id: "game-time-seasoned", name: "Seasoned: 500 hours", icon: "https://cdn.discordapp.com/assets/content/8b10f5c0c30abbd521be5afc2e0dd4ec6da18bfbc689f06d93a51d06577cd84a.svg" },
            { id: "game-time-ironclad", name: "Ironclad: 1,000 hours", icon: "https://cdn.discordapp.com/assets/content/d705628490898f2cc22d669cf8b415bc03fed1ddaf98a2a8cbd97442a509293c.svg" },
            { id: "game-time-unshakeable", name: "Unshakeable: 2,000 hours", icon: "https://cdn.discordapp.com/assets/content/2bddcbc9f9959dab805eb7196c8112ce9dc68b09766c8193ab499b1870e44ac7.svg" },
            { id: "game-time-eternal", name: "Eternal: 5,000+ hours", icon: "https://cdn.discordapp.com/assets/content/457ce4e657f0ced23197891cc3d75b7de29cafa065cdb8cbb81060ac0e63b07f.svg" },
        ]
    },
    {
        title: "Games played",
        pickOne: true,
        real: /^game_variety/,
        badges: [
            { id: "game-variety-sampler", name: "Sampler: 2 games", icon: "https://cdn.discordapp.com/assets/content/ed18d5976c01a4ea19f5a13af08f0547582405cbe48b098b0822e352b8e0a822.svg" },
            { id: "game-variety-dabbler", name: "Dabbler: 5 games", icon: "https://cdn.discordapp.com/assets/content/e450d5279537db06ee47a104af520b884adaa7ffc3ef2627157526bf1c58e840.svg" },
            { id: "game-variety-enthusiast", name: "Enthusiast: 10 games", icon: "https://cdn.discordapp.com/assets/content/158a9d91b8ca9e96d4afeee38cd640fc51483a8196edb9af0c26e44727acafae.svg" },
            { id: "game-variety-ranger", name: "Ranger: 15 games", icon: "https://cdn.discordapp.com/assets/content/9e491942070007f64011ae4fc478926b96433698c07621fc43bafdd5efe83912.svg" },
            { id: "game-variety-explorer", name: "Explorer: 20 games", icon: "https://cdn.discordapp.com/assets/content/e25fc55814262150e154ddb1a2b55fc5ed8ed5ba2ff1a22a33d4a41e651e370a.svg" },
            { id: "game-variety-adventurer", name: "Adventurer: 30 games", icon: "https://cdn.discordapp.com/assets/content/542d5277e0001ea738d5eb57b247dcab9ce6e0c29493d5892203f6258fde55b9.svg" },
            { id: "game-variety-voyager", name: "Voyager: 40 games", icon: "https://cdn.discordapp.com/assets/content/082e693cb9ce98b81af618978d449409efc6522b061bc0eac6e88a949fd888c6.svg" },
            { id: "game-variety-maverick", name: "Maverick: 60 games", icon: "https://cdn.discordapp.com/assets/content/6fc242e9e8259c471a5e4599cd09af5476e622a572ff235883173913bf506103.svg" },
            { id: "game-variety-polymath", name: "Polymath: 80 games", icon: "https://cdn.discordapp.com/assets/content/be9a4d119b8e0d7fc1df7e5a12081332637cb9c978a90377cb9c930500b2fbe6.svg" },
            { id: "game-variety-universalist", name: "Universalist: 100+ games", icon: "https://cdn.discordapp.com/assets/content/fcc34d343451505c642f3397cec2669a2de3a4a410fb968f794b3a1a0dcd1728.svg" },
        ]
    },
    {
        title: "Gifting",
        pickOne: true,
        real: /^gift/,
        badges: [
            { id: "gifting-patron", name: "Patron: 1 gift", icon: "https://cdn.discordapp.com/badge-icons/ac305d1b9481f312ce4419e7f8296558.png" },
            { id: "gifting-champion", name: "Champion: 2 gifts", icon: "https://cdn.discordapp.com/badge-icons/8b7792c4f65953d3ff564f23429cb79e.png" },
            { id: "gifting-luminary", name: "Luminary: 3 gifts", icon: "https://cdn.discordapp.com/badge-icons/3119f5504b2cd09576a323908c7c3517.png" },
            { id: "gifting-icon", name: "Icon: 6 gifts", icon: "https://cdn.discordapp.com/badge-icons/64f2413c9b9803661322aaad25826b62.png" },
            { id: "gifting-hero", name: "Hero: 10 gifts", icon: "https://cdn.discordapp.com/badge-icons/77d65b1f210014a11eb1582ee06ab684.png" },
            { id: "gifting-legend", name: "Legend: 20 gifts", icon: "https://cdn.discordapp.com/badge-icons/7fe346cfc5da1340087d8759a9e7a395.png" },
        ]
    },
];

export const ALL_BADGES = new Map(BADGE_GROUPS.flatMap(group => group.badges.map(badge => [badge.id, { real: group.real, ...badge }])));
