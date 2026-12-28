// HexCord adaptation of Equicord · src/plugins/sortFriendRequests/index.tsx
/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/


import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import definePlugin, { OptionType } from "@utils/types";
import { User } from "@vencord/discord-types";
import { RelationshipStore } from "@webpack/common";

const formatter = new Intl.DateTimeFormat(undefined, {
    month: "numeric",
    day: "numeric",
    year: "numeric",
});


function getSince(user: User) {
    return new Date(RelationshipStore.getSince(user.id));
}

const settings = definePluginSettings({
    showDates: {
        type: OptionType.BOOLEAN,
        description: "Show dates on friend requests",
        default: false,
        restartNeeded: true
    }
});

export default definePlugin({
    name: "SortFriends",
    authors: [{ name: "Megu", id: 0n }, { name: "CallMeGii", id: 0n }],
    description: "Sorts friend requests by date of receipt",
    tags: ["Friends", "Organisation"],

    settings,

    patches: [
        {
            find: "getRelationshipCounts(){",
            replacement: {
                match: /\}\)\.sortBy\((.+?)\)\.value\(\)/,
                replace: "}).sortBy(row => $self.wrapSort(($1), row)).value()"
            }
        },
        {
            find: "peopleListItemRef",
            replacement: {
                predicate: () => settings.store.showDates,
                match: /(?<=children:.*user:(\i),.*subText:).+?(?=,hovered:\i,showAccountIdentifier)/,
                replace: "$self.makeSubtext({user:$1,origSubtext:$&})"
            }
        },
        {
            find: "#{intl::FRIENDS_ROW_ACCESSIBILITY_LABEL_VIEW_PENDING_OUTGOING}",
            replacement: {
                predicate: () => settings.store.showDates,
                match: /(?<=children:\[)\(0,.{0,100}user:\i,hovered:\i.+?(?=,\(0)(?<=user:(\i).+?)/,
                replace: (children, user) => `$self.WrapperDateComponent({user:${user},children:${children}})`
            }
        }
    ],

    wrapSort(comparator: Function, row: any) {
        return row.type === 3 || row.type === 4
            ? -(getSince(row.user).getTime() || 0)
            : comparator(row);
    },

    makeSubtext: ErrorBoundary.wrap(({ user, origSubtext }: { user: User; origSubtext: React.ReactNode; }) => {
        const since = getSince(user);
        return isNaN(since.getTime()) ? origSubtext :
            <div>{origSubtext}<div>Added {formatter.format(since)}</div></div>;
    }, { noop: true }),

    WrapperDateComponent: ErrorBoundary.wrap(({ user, children }: { user: User; children: React.ReactNode; }) => {
        const since = getSince(user);
        return <div>{children}{!isNaN(since.getTime()) &&
            <small title={since.toLocaleString()}>{formatter.format(since)}</small>}</div>;
    }, { noop: true })
});
