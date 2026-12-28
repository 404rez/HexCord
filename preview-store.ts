export function saveFile(file: File){Object.assign(window,{previewFile:file});}
export function addMessageAccessory(id:string,render:unknown){Object.assign(window,{previewRender:render});}
export function removeMessageAccessory(id:string){Object.assign(window,{previewRender:null});}
export function updateMessage(channel:string,id:string){
    window.dispatchEvent(new CustomEvent("preview-refresh",{detail:[channel,id]}));
}
export function insertTextIntoChatInputBox(value:string){Object.assign(window,{draftInsertion:value});}
// Browser fixture only. Store test data under the preview origin.
export async function get(key:string){return JSON.parse(localStorage.getItem(key)??"null");}
export async function getMany(keys:string[]){return Promise.all(keys.map(get));}
export async function set(key:string,data:unknown){localStorage.setItem(key,JSON.stringify(data));}
export async function del(key:string){localStorage.removeItem(key);}
const menus=new Map<string,unknown>();
Object.assign(window,{previewMenus:menus});
export function addContextMenuPatch(id:string,fn:unknown){menus.set(id,fn);}
export function removeContextMenuPatch(id:string){menus.delete(id);}
export const copyWithToast=(value:string)=>navigator.clipboard.writeText(value);
