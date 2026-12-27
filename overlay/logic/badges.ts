// SPDX-License-Identifier: GPL-3.0-or-later
export type LocalMessage = {
    id?:string;
    pinned?:boolean;
    author?:{id?:string; bot?:boolean;};
    attachments?:{filename?:string;}[];
};
export function created(id?:string) {
    if (!id || !/^\d{16,20}$/.test(id)) return null;
    return Number(BigInt(id) >> 22n)+1420070400000;
}
const channelTypes: Record<number,string> = {5:"Announcement",10:"Announcement thread",11:"Public thread",12:"Private thread",15:"Forum",16:"Media"};
export function badge(key:string, message:LocalMessage, channelType?:number, now=Date.now()) {
    switch(key) {
        case "PinIcon": return message.pinned ? "📌 Pinned" : null;
        case "ShowID": return created(message.author?.id) ? "ID "+message.author?.id : null;
        case "NewUserIndicator": {
            const start=created(message.author?.id);
            return start && !message.author?.bot && now>=start && now-start<604800000 ? "Account under 7 days old" : null;
        }
        case "RealtimeTimestamps": {
            const ms=created(message.id);
            return ms ? new Date(ms).toTimeString().slice(0,8) : null;
        }
        case "ContentWarning": return message.attachments?.some(a=>/flash(ing|es)?|strobe|epilep/i.test(a.filename??"")) ? "Filename mentions flashing lights" : null;
        case "ChannelBadges": return channelType==null ? null : channelTypes[channelType] ?? null;
        default: return null;
    }
}
