// Offline host fixture for the actual staged panel. No Discord settings are changed.
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {PrismPanel,matchesSource,entry} from "@panel";
import data from "@data";
import "./preview.css";

function Example(){
    const [tag,setTag]=useState("");
    const [accent,onAccent]=useState("Silver");
    const [source,onSource]=useState("HexCord");
    const [search,onSearch]=useState("");
    const [compact,setCompact]=useState(false);
    const [status,onStatus]=useState(0);
    const [selected,setSelected]=useState(["Calculator","Calendar","BoldText","WordCount"]);
    const rows=[...data,["CallTimer","Show elapsed call time."],["CommandsAPI","Required by commands."]];
    const cards:React.ReactNode[]=[],locked:React.ReactNode[]=[];
    for(const [name,desc] of rows){
        const required=name==="CommandsAPI";
        const enabled=required||selected.includes(name);
        if(tag && (tag==="Commands")!==desc.startsWith("/"))continue;
        if (!matchesSource(name,source)||!(name+" "+desc).toLowerCase().includes(search.toLowerCase()))continue;
        if ((status===1&&!enabled)||(status===2&&enabled))continue;
        (required?locked:cards).push(entry(name,<label className="vc-addon-card">
            <span className="vc-addon-header"><span className="vc-addon-name-author"><span className="vc-addon-title-container"><span className="vc-addon-title">{name}</span></span></span><input aria-label={name} type="checkbox" checked={enabled} disabled={required}
                onChange={()=>setSelected(enabled?selected.filter(s=>s!==name):[...selected,name])}/></span>
            <span className="vc-addon-note">{desc.replace("HexCord · ","")}</span>
        </label>,enabled));
    }
    return <><div className="test-label">Offline preview · Sample switches only</div>
        <PrismPanel {...{accent,onAccent,source,onSource,search,onSearch,status,onStatus,compact,setCompact,cards,locked}}
            statuses={["Show all","Show enabled","Show disabled"]} enabled={selected.length+1} total={rows.length}
            changes={null} empty="No matches" controls={<span>Sample controls</span>} hostFilters={<select aria-label="Filter by tags" value={tag} onChange={e=>setTag(e.currentTarget.value)}><option value="">Filter by tags</option><option>Commands</option></select>}
            onClear={()=>{setTag("");onSource("All");onSearch("");onStatus(0);}}/></>;
}
createRoot(document.getElementById("root")!).render(<Example/>);
