// Parse pinned sources without running third-party scripts or loading their dependencies.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {createHash} from "node:crypto";

const ts=createRequire(join(resolve(process.argv[2]),"package.json"))("typescript");
const records=JSON.parse(readFileSync("catalog/community21.json","utf8"));
const parse=(name,text)=>ts.createSourceFile(name,text,ts.ScriptTarget.Latest,false,ts.ScriptKind.TSX);
const result={};
for(const p of records){
    const file=readFileSync(join(process.argv[3],p.name));
    if(createHash("sha256").update(file).digest("hex")!==p.sha)throw Error("Unverified "+p.name);
    const text=file.toString("utf8");
    let tree=parse(p.name,text);
    if(tree.parseDiagnostics.length){
        const plain=ts.createSourceFile(p.name,text,ts.ScriptTarget.Latest,false,ts.ScriptKind.TS);
        if(plain.parseDiagnostics.length<tree.parseDiagnostics.length)tree=plain;
    }
    const hooks=new Set(),apis=new Set(),settings=new Set();
    const addApi=value=>{
        if(/(@api|@utils|@webpack|powercord|replugged|vendetta|enmity|bunny)/i.test(value))apis.add(value.split("/").slice(0,2).join("/").slice(0,72));
    };
    function visit(node){
        if(ts.isImportDeclaration(node)&&ts.isStringLiteral(node.moduleSpecifier))addApi(node.moduleSpecifier.text);
        if(ts.isCallExpression(node)){
            const fn=node.expression.getText(tree).slice(-100);
            if(fn==="require"&&node.arguments.length&&ts.isStringLiteral(node.arguments[0]))addApi(node.arguments[0].text);
            if(/(registerCommand|addContextMenuPatch|injectCSS|addStyle|loadCSS|addMessageAccessory)$/.test(fn))hooks.add(fn.split(".").at(-1));
            if(fn==="definePluginSettings"&&node.arguments.length&&ts.isObjectLiteralExpression(node.arguments[0]))
                for(const prop of node.arguments[0].properties)if(prop.name)settings.add(prop.name.getText(tree).slice(0,40));
        }
        if(ts.isPropertyAssignment(node)||ts.isMethodDeclaration(node)||ts.isFunctionDeclaration(node)){
            const field=node.name?.getText(tree);
            if(/^(start|stop|onLoad|onUnload|startPlugin|pluginWillUnload|contextMenus|commands|flux|patches|settings|onEnable|onDisable)$/.test(field))hooks.add(field);
        }
        ts.forEachChild(node,visit);
    }
    visit(tree);
    result[p.name]={framework:p.license.split(" ")[0],syntaxErrors:tree.parseDiagnostics.length,
        hooks:[...hooks].sort(),imports:[...apis].sort(),upstreamSettings:[...settings].sort()};
}
writeFileSync("catalog/compatibility21.json",JSON.stringify(result,null,2)+"\n");
console.log("Parsed",records.length,"files. Syntax diagnostics:",Object.keys(result).filter(n=>result[n].syntaxErrors));
