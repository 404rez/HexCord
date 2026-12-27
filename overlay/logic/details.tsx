// SPDX-License-Identifier: GPL-3.0-or-later
import { ChannelStore, GuildMemberStore, GuildRoleStore, GuildStore, MessageStore, PermissionsBits, PermissionStore, RelationshipStore } from "@webpack/common";
import type { Message } from "@vencord/discord-types";

function table(text:string) {
    if (!text.includes("|")) return null;
    const lines=text.trim().split(/\r?\n/);
    const cells=(s:string)=>s.trim().replace(/^\||\|$/g,"").split("|").map(c=>c.trim());
    if (lines.length<3 || lines.length>32 || text.includes("|||") || text.includes("\\|")) return null;
    const [head,separator,...rows]=lines.map(cells);
    if (head.length<2 || head.length>8 || separator.length!==head.length ||
        !separator.every(s=>/^:?-{3,}:?$/.test(s)) || rows.some(r=>r.length!==head.length)) return null;
    return <div className="hc-table"><table><thead><tr>{head.map((h,i)=><th key={i}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((row,i)=><tr key={i}>{row.map((c,j)=><td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;
}

function timeHere(text:string,now:Date) {
    const m=/(?<!:)\b([01]?\d|2[0-3])(?::([0-5]\d))?\s*(am|pm)?\s*(UTC|GMT|EST|EDT|CST|CDT|MST|MDT|PST|PDT)\b(?![+-])/i.exec(text);
    if (!m || (m[3] && (+m[1]<1 || +m[1]>12))) return null;
    const offsets:Record<string,number>={UTC:0,GMT:0,EST:-5,EDT:-4,CST:-6,CDT:-5,MST:-7,MDT:-6,PST:-8,PDT:-7};
    const hour=m[3]?+m[1]%12+(/pm/i.test(m[3])?12:0):+m[1];
    const dt=new Date(now);
    dt.setUTCHours(hour-offsets[m[4].toUpperCase()],Number(m[2]||0),0,0);
    return m[0]+" → "+dt.toLocaleString(undefined,{weekday:"short",hour:"2-digit",minute:"2-digit"})+" local";
}

function dateLabel(value?:string) {
    if (!value) return null;
    const d=new Date(value);
    return Number.isFinite(d.getTime()) ? d.toISOString().slice(0,10) : null;
}

function replyChain(message:Message) {
    if (!message.messageReference || message.messageSnapshots?.length) return null;
    const seen=new Set([message.id]);
    const chain:string[]=[];
    let next=message.messageReference;
    while (chain.length<8 && next && next.channel_id===message.channel_id && !seen.has(next.message_id)) {
        seen.add(next.message_id);
        const item=MessageStore.getMessage(next.channel_id,next.message_id);
        if (!item || !item.author || RelationshipStore.isBlocked(item.author.id)) break;
        chain.unshift(item.author.username);
        if (!item.messageReference || item.messageSnapshots?.length) break;
        next=item.messageReference;
    }
    return chain.length ? "Replies · "+chain.join(" → ") : null;
}

// Render plain text only. Never load linked content or expand spoilers.
export function detail(name:string,m:Message) {
    const text=typeof m.content==="string"?m.content.slice(0,5000):"";
    if (name==="ReplyChain") return replyChain(m);
    if (name==="BetterForwardMeta") {
        const ref=m.messageReference;
        if(!ref || !m.messageSnapshots?.length) return null;
        const channel=ChannelStore.getChannel(ref.channel_id);
        if(!channel?.guild_id || !channel.name || !PermissionStore.can(PermissionsBits.VIEW_CHANNEL,channel)) return null;
        const guild=channel.guild_id && GuildStore.getGuild(channel.guild_id)?.name;
        return ["Forwarded",guild,"#"+channel.name].filter(Boolean).join(" · ");
    }
    if(name==="FriendsSince") {
        const id=m.author?.id;
        const date=id && RelationshipStore.isFriend(id) && dateLabel(RelationshipStore.getSince(id));
        return date ? "Friends since "+date : null;
    }
    if(name==="ShowRolesInChat" || name==="BetterJoinedDate") {
        const guild=ChannelStore.getChannel(m.channel_id)?.guild_id;
        if(!guild || !m.author?.id) return null;
        const member=GuildMemberStore.getMember(guild,m.author.id);
        if(!member) return null;
        if(name==="BetterJoinedDate"){
            const date=dateLabel(member.joinedAt);
            return date?"Joined "+date:null;
        }
        const top=GuildRoleStore.getSortedRoles(guild).slice().sort((a,b)=>b.position-a.position).find(r=>r.id!==guild && member.roles.includes(r.id));
        return top ? "Role · "+top.name : null;
    }
    if (!text || text.includes("||") || text.includes("`")) return null;
    switch(name){
        case "MarkdownTables": return table(text);
        case "LocalTimes": return timeHere(text,new Date());
        case "AntiRickRoll": return /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/))dQw4w9WgXcQ\b/i.test(text)?"Possible Rickroll":null;
        case "MessageColors": {
            const colors=[...new Set(text.match(/#(?:[\da-f]{6}|[\da-f]{3})\b/ig)?.map(c=>c.toUpperCase()))].slice(0,6);
            return colors.length?<span>{colors.map(c=><span key={c}><i className="hc-swatch" style={{backgroundColor:c}}/>{c} </span>)}</span>:null;
        }
        case "SuspiciousLinks": {
            for(const pair of text.matchAll(/\[((?:https?:\/\/)?[\w.-]+\.[a-z]{2,})\]\((https?:\/\/[^\s)]+)\)/gi)){
                try {
                    const actual=new URL(pair[2]).hostname.toLowerCase();
                    const label=pair[1].replace(/^https?:\/\//i,"").toLowerCase();
                    if(actual!==label) return "Displayed domain differs · destination "+actual;
                } catch { continue; }
            }
            return null;
        }
        case "RichMagnetLinks": {
            const match=/\bmagnet:\?[^\s<>]+/i.exec(text);
            if(!match) return null;
            const params=new URLSearchParams(match[0].split("?")[1]);
            if(!params.has("xt"))return null;
            return "Magnet · "+(params.get("dn")||"Unnamed").replace(/[\u202A-\u202E\u2066-\u2069]/g,"").slice(0,96);
        }
        case "IDTranslater": {
            const ids=[...new Set(text.match(/(?<![<@#&!\w/])\d{17,20}\b/g))].slice(0,5);
            const guild=ChannelStore.getChannel(m.channel_id)?.guild_id;
            if(!guild)return null;
            const labels=ids.map(id=>ChannelStore.getChannel(id)).filter(c=>c?.guild_id===guild && c.name && PermissionStore.can(PermissionsBits.VIEW_CHANNEL,c)).map(c=>"#"+c.name);
            return labels.length ? labels.join(" · ") : null;
        }
        default: return null;
    }
}
