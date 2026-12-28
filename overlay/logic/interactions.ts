// SPDX-License-Identifier: GPL-3.0-or-later
// Independent adaptations of ClickSparkles, MediaPlaybackSpeed and ElementHighlighter.
const sparks=new Set<HTMLElement>();
function sparkle(e:MouseEvent) {
    if(!e.isTrusted || window.matchMedia("(prefers-reduced-motion: reduce)").matches || sparks.size>=40)return;
    for(let i=0;i<6;i++){
        const dot=document.createElement("span");
        dot.className="hc-spark";
        dot.setAttribute("aria-hidden","true");
        dot.style.cssText="position:fixed;pointer-events:none;border-radius:50%;width:4px;height:4px;background:#eee;z-index:2147483646";
        dot.style.left=e.clientX+"px";
        dot.style.top=e.clientY+"px";
        document.body.append(dot);
        sparks.add(dot);
        const angle=i*Math.PI/3;
        const motion=dot.animate([{opacity:1},{opacity:0,transform:"translate("+Math.cos(angle)*28+"px,"+Math.sin(angle)*28+"px)"}],360);
        motion.onfinish=motion.oncancel=()=>{sparks.delete(dot);dot.remove();};
    }
}
const changed=new WeakMap<HTMLVideoElement,number>();
function speed(e:WheelEvent) {
    const video=e.target;
    if(!e.altKey || !(video instanceof HTMLVideoElement) || video.srcObject || !video.currentSrc || !e.deltaY)return;
    e.preventDefault();
    if(!changed.has(video))changed.set(video,video.playbackRate);
    video.playbackRate=Math.max(.25,Math.min(3,video.playbackRate-Math.sign(e.deltaY)*.25));
}
function forget(e:Event) {
    if(e.target instanceof HTMLVideoElement)restore(e.target);
}
function restore(video:HTMLVideoElement){
    const original=changed.get(video);
    if(original!==undefined)video.playbackRate=original;
    changed.delete(video);
}
let marker:HTMLDivElement|undefined;
function clearMarker(){marker?.remove();marker=undefined;}
function inspect(e:MouseEvent) {
    if(!e.altKey || !e.shiftKey || !(e.target instanceof Element)){clearMarker();return;}
    if(!marker){
        marker=document.createElement("div");
        marker.className="hc-inspector";
        marker.setAttribute("aria-hidden","true");
        marker.style.cssText="position:fixed;pointer-events:none;z-index:2147483646;outline:2px solid #80e7bf;background:#80e7bf12;color:white;font:12px monospace;text-shadow:0 1px 3px black";
        document.body.append(marker);
    }
    const {x,y,width,height}=e.target.getBoundingClientRect();
    Object.assign(marker.style,{left:x+"px",top:y+"px",width:width+"px",height:height+"px"});
    marker.textContent=e.target.tagName+" "+Math.round(width)+" x "+Math.round(height);
}
export const ClickSparkles={
    start(){document.addEventListener("click",sparkle,true);},
    stop(){document.removeEventListener("click",sparkle,true);for(const dot of sparks)dot.remove();sparks.clear();}
};
export const MediaPlaybackSpeed={
    start(){
        document.addEventListener("wheel",speed,{capture:true,passive:false});
        document.addEventListener("emptied",forget,true);
    },
    stop(){
        document.removeEventListener("wheel",speed,true);
        document.removeEventListener("emptied",forget,true);
        document.querySelectorAll("video").forEach(restore);
    }
};
export const ElementHighlighter={
    start(){
        document.addEventListener("mousemove",inspect,true);
        window.addEventListener("keyup",clearMarker,true);
        window.addEventListener("blur",clearMarker);
        window.addEventListener("scroll",clearMarker,true);
    },
    stop(){
        document.removeEventListener("mousemove",inspect,true);
        window.removeEventListener("keyup",clearMarker,true);
        window.removeEventListener("blur",clearMarker);
        window.removeEventListener("scroll",clearMarker,true);
        clearMarker();
    }
};
