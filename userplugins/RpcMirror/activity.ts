// SPDX-License-Identifier: GPL-3.0-or-later
export function sanitize(value:unknown){
    if(!value||typeof value!=="object")return null;
    const a=value as Record<string,unknown>;
    if(typeof a.application_id!=="string"||!/^\d{1,22}$/.test(a.application_id)||(a.type!==0&&a.type!==2))return null;
    const clean=(v:unknown)=>typeof v==="string"?v.replace(/[\x00-\x1f]/g," ").slice(0,128).trim():"";
    const name=clean(a.name);
    if(!name)return null;
    return {name,application_id:a.application_id,type:a.type,flags:1,details:clean(a.details),state:clean(a.state)};
}
