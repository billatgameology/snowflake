// Preserve WP4's evidence-run outputs (V1-V3, V1b, V4, V5) as phase10-axisymmetric-runs@2026-12-01
// (external evidence). Bounded use of the existing NAS lifecycle (decisions 0051 and 0061), adapted
// from docs/nas-assets/manifests/warm-switch-recovery/2026-11-11-preserve.mjs: copy-first
// publication, fresh restore and catalogue registration. No source deletion, no archive layer.
// Plan and exact commands: docs/plans/phase10-program-preservation-dec01.md.
//
// Modes: check (read-only: inventories the selection, runs the completeness check and prints JSON;
// copies and writes nothing), prepare, publish, restore, register. Each copy step re-inventories its
// source before and after and refuses on any change. Completeness: every field, events and probe-run
// file that the committed records name (path, bytes, SHA-256) must be in the selection; prepare
// refuses otherwise. Files no record names are listed, not refused.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,copyFileSync,existsSync,readdirSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {inventoryStableTree,parseNasAssetCatalogV1,writeJsonAtomic} from '../../../../scripts/nas-asset-lib.ts';
import {publishCollectionFixture,restoreCollectionFixture} from '../../../../scripts/nas-asset-transaction-lib.ts';
import {detectNasMount} from '../../../../scripts/nas-root.ts';

const ROOT=resolve(import.meta.dirname,'../../../..');
const WORKTREES='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees';
const TASK=`${WORKTREES}/phase10-two-month-kickoff-2a4432`,DETACHED=`${WORKTREES}/phase10-detached-runs`;
const ID='phase10-axisymmetric-runs',VERSION='2026-12-01',IDENTITY=`${ID}@${VERSION}`,LOCATOR=`collections/${ID}/${VERSION}/payload`;
const TXN=`${ID}-${VERSION.replaceAll('-','')}`;
const OP=resolve(TASK,`out/nas-save-${ID}-${VERSION}`),PAYLOAD=resolve(OP,'payload'),DEST=resolve(TASK,`out/restores/${ID}-${VERSION}`);
const recordRoot=resolve(ROOT,`docs/nas-assets/manifests/${ID}`),catalogPath=resolve(ROOT,'docs/nas-assets.json');

// Each case's whole evidence-run folder maps to one payload folder. The development runs in the task
// worktree's out/phase10-axisymmetric-dev*/ are not part of this collection.
const CASES=[
 {key:'v1v3',out:'phase10-axisymmetric',root:resolve(TASK,'out/phase10-axisymmetric'),ranAt:'e0af620',records:['evidence/phase10-axisymmetric-v1/rows']},
 {key:'v1b',out:'phase10-axisymmetric-v1b',root:resolve(TASK,'out/phase10-axisymmetric-v1b'),ranAt:'6c2ad4f',records:['evidence/phase10-axisymmetric-v1b/rows']},
 {key:'v4',out:'phase10-axisymmetric-v4',root:resolve(DETACHED,'out/phase10-axisymmetric-v4'),ranAt:'f6842e5',records:['evidence/phase10-axisymmetric-v4/rows']},
 {key:'v5',out:'phase10-axisymmetric-v5',root:resolve(TASK,'out/phase10-axisymmetric-v5'),ranAt:'2ea9558 (probe runs 1fa4b6b)',records:['evidence/phase10-axisymmetric-v5/rows','evidence/phase10-axisymmetric-v5/oracle'],probeExtract:'evidence/phase10-axisymmetric-v5/probe/runs-extract.json'},
];
// The selection as inventoried read-only at registration (2026-12-01); prepare refuses any other.
const PINNED={fileCount:773,totalBytes:720682558,treeSha256:'30381b70b1f46a4f820490977fa236de76015daa70dd1cc9aa3899f0c74f3bf8'};

const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,'')),hash=b=>createHash('sha256').update(b).digest('hex');
const catalog=()=>parseNasAssetCatalogV1(readFileSync(catalogPath,'utf8'));
const selected=c=>{const x=c.collections.find(x=>x.assetId===ID&&x.version===VERSION);assert(x,`${IDENTITY} is not in the catalogue`);return x;};
const mount=()=>{const x=detectNasMount();assert(x,'Marked NAS is detached');return x;};
const brief=x=>({fileCount:x.fileCount,totalBytes:x.totalBytes,treeSha256:x.treeSha256}),equal=(a,b,m)=>assert.deepEqual(brief(a),brief(b),m);
const byPath=(a,b)=>a.path<b.path?-1:a.path>b.path?1:0; // the order inventoryStableTree uses
const tree=files=>{const f=[...files].sort(byPath);return {fileCount:f.length,totalBytes:f.reduce((s,x)=>s+x.byteLength,0),treeSha256:hash(JSON.stringify(f.map(x=>[x.path,x.byteLength,x.sha256])))};};
const shape=fs=>fs.map(f=>({path:f.path,byteLength:f.byteLength,sha256:f.sha256})).sort(byPath);
const save=(name,value)=>writeJsonAtomic(resolve(OP,name),value);

const sourceSelection=()=>{
 const parts={},files=[];
 for(const c of CASES){const inv=inventoryStableTree(c.root);parts[c.key]={root:c.root,ranAt:c.ranAt,fileCount:inv.fileCount,totalBytes:inv.totalBytes};for(const f of inv.files)files.push({path:`${c.key}/${f.path}`,byteLength:f.byteLength,sha256:f.sha256,source:resolve(c.root,f.path)});}
 files.sort(byPath);
 return {parts,selection:tree(files),files};
};
// Every file the committed row records (field, events; located by the --out of run.command) and the
// V5 probe extract (omittedFiles) name, as a payload path with its bytes and SHA-256.
const named=()=>{
 const byOut=new Map(CASES.map(c=>[c.out,c.key])),rows=[];
 for(const c of CASES){
  for(const dir of c.records)for(const name of readdirSync(resolve(ROOT,dir)).filter(n=>n.endsWith('.row.json')).sort()){
   const rec=read(resolve(ROOT,dir,name)),m=/--out (\S+)/u.exec(rec.run?.command??''),record=`${dir}/${name}`;
   assert(m,`${record}: run.command names no --out`);const parts=m[1].split('/');
   assert(parts[0]==='out'&&byOut.has(parts[1]),`${record}: --out ${m[1]} is outside the case folders`);
   for(const ref of [rec.field,rec.events])if(ref!==undefined)rows.push({path:[byOut.get(parts[1]),...parts.slice(2),ref.file].join('/'),byteLength:ref.bytes,sha256:ref.sha256,record});
  }
  if(c.probeExtract!==undefined)for(const f of read(resolve(ROOT,c.probeExtract)).omittedFiles)rows.push({path:`${c.key}/probe-runs/${f.path}`,byteLength:f.bytes,sha256:f.sha256,record:c.probeExtract});
 }
 return rows;
};
const completeness=files=>{
 const have=new Map(files.map(f=>[f.path,f])),names=named(),namedPaths=new Set(names.map(n=>n.path)),key=f=>`${f.byteLength}:${f.sha256}`;
 const missing=names.filter(n=>{const f=have.get(n.path);return f===undefined||key(f)!==key(n);}).map(n=>({...n,found:have.has(n.path)?{byteLength:have.get(n.path).byteLength,sha256:have.get(n.path).sha256}:null}));
 const namedDigests=new Set(names.map(key)),prefixes=['phase10-axisymmetric-v1/','phase10-axisymmetric-v1b/','phase10-axisymmetric-v4/','phase10-axisymmetric-v5/'];
 const trackedDigests=new Set(Object.entries(read(resolve(ROOT,'evidence/MANIFEST.json')).files).filter(([p])=>prefixes.some(x=>p.startsWith(x))).map(([,e])=>`${e.bytes}:${e.sha256}`));
 const unnamed={sameBytesAsANamedFile:[],sameBytesAsATrackedEvidenceFile:[],other:[]};
 for(const f of files)if(!namedPaths.has(f.path))(namedDigests.has(key(f))?unnamed.sameBytesAsANamedFile:trackedDigests.has(key(f))?unnamed.sameBytesAsATrackedEvidenceFile:unnamed.other).push(f.path);
 const counts=Object.fromEntries(Object.entries(unnamed).map(([k,v])=>[k,v.length]));
 return {named:names.length,namedPresent:names.length-missing.length,missing,unnamedCounts:counts,unnamed};
};

const mode=process.argv[2];
if(mode==='check'){
 const s=sourceSelection(),nas=detectNasMount();
 console.log(JSON.stringify({identity:IDENTITY,mode,parts:s.parts,selection:s.selection,pinned:PINNED,matchesPinned:isDeepStrictEqual(s.selection,PINNED),completeness:completeness(s.files),operationDir:{path:OP,exists:existsSync(OP)},freshRestore:{path:DEST,exists:existsSync(DEST)},nas:nas===null?null:{mount:nas,finalEnvelopeExists:existsSync(resolve(nas,`collections/${ID}/${VERSION}`))}},null,1));
}else if(mode==='prepare'){
 assert(!existsSync(PAYLOAD),'Local prepared payload already exists');
 const before=sourceSelection();assert.deepEqual(before.selection,PINNED,'Source selection differs from the registered one');
 const complete=completeness(before.files);assert.equal(complete.missing.length,0,`Files the committed records name are missing or differ: ${complete.missing.map(n=>n.path).join(', ')}`);
 mkdirSync(PAYLOAD,{recursive:true});
 for(const f of before.files){const p=resolve(PAYLOAD,f.path);mkdirSync(dirname(p),{recursive:true});copyFileSync(f.source,p,constants.COPYFILE_EXCL);}
 const after=sourceSelection();assert.deepEqual(after,before,'Source changed during staging');
 const inventory=inventoryStableTree(PAYLOAD);assert.deepEqual(shape(inventory.files),shape(before.files),'Staged payload differs from the selected source');equal(inventory,before.selection);
 save('source-inventory.json',before);save('completeness.json',complete);save('payload-inventory.json',inventory);save('prepared.json',{identity:IDENTITY,preparedAt:new Date().toISOString(),payload:brief(inventory),originalsRetained:true});console.log(JSON.stringify(brief(inventory)));
}else if(mode==='publish'){
 const staged=read(resolve(OP,'payload-inventory.json'));equal(inventoryStableTree(PAYLOAD),staged,'Prepared payload changed before publication');
 const c=catalog(),result=publishCollectionFixture({shareRoot:mount(),sourceRoot:PAYLOAD,collection:selected(c),catalogueCollections:c.collections,transactionId:`${TXN}-publish`});save('publication.json',result);
 equal(inventoryStableTree(PAYLOAD),staged,'Prepared payload changed during publication');equal(staged,result.receipt.final);console.log(JSON.stringify(result));
}else if(mode==='restore'){
 const publication=read(resolve(OP,'publication.json')),staged=read(resolve(OP,'payload-inventory.json'));mkdirSync(dirname(DEST),{recursive:true});
 const result=restoreCollectionFixture({shareRoot:mount(),destinationPath:DEST,collection:selected(catalog()),publicationReceiptPath:publication.publicationReceiptPath,transactionId:`${TXN}-restore`});save('restore.json',result);
 equal(staged,result.receipt.restored);assert.deepEqual(shape(inventoryStableTree(DEST).files),shape(staged.files),'Fresh restore differs from the prepared payload');console.log(JSON.stringify(result));
}else if(mode==='register'){
 const publication=read(resolve(OP,'publication.json')),restoration=read(resolve(OP,'restore.json')),inventory=read(resolve(OP,'payload-inventory.json')),sources=read(resolve(OP,'source-inventory.json')),complete=read(resolve(OP,'completeness.json'));
 equal(inventory,publication.receipt.final);equal(inventory,restoration.receipt.restored);
 assert.deepEqual(sourceSelection().selection,sources.selection,'Workstation originals changed since staging');
 const manifest={format:'snowflake-nas-ledger-v1',collection:IDENTITY,locator:LOCATOR,treeSha256:inventory.treeSha256,files:inventory.files.map(f=>({path:`${LOCATOR}/${f.path}`,bytes:f.byteLength,sha256:f.sha256}))};
 const manifestRel=`docs/nas-assets/manifests/${ID}/${VERSION}.json`,manifestPath=resolve(ROOT,manifestRel);assert(!existsSync(manifestPath),'Owner manifest already exists');
 mkdirSync(recordRoot,{recursive:true});writeJsonAtomic(manifestPath,manifest);const bytes=readFileSync(manifestPath);
 const receiptPath=`docs/nas-assets/manifests/${ID}/${VERSION}-verification.json`;
 const c=catalog(),entry=selected(c);assert.equal(entry.state,'provisional');
 const active={...entry,state:'active',aggregate:{files:inventory.fileCount,bytes:inventory.totalBytes},ownerManifest:{storage:'tracked',path:manifestRel,format:manifest.format,bytes:bytes.length,sha256:hash(bytes),selector:{kind:'path-prefixes',include:[LOCATOR],exclude:[]}},backup:{status:'verified',independentDomains:['hil-workstation-c'],receipts:[receiptPath]},restore:{...entry.restore,status:'tested'},verification:{status:'full-hash',at:publication.receipt.verifiedAt.slice(0,10),host:'HIL',receipt:publication.publicationReceiptPath,limits:[`Publication receipt SHA-256 ${publication.publicationReceiptSha256}.`,`Fresh restore receipt ${restoration.restoreReceiptPath} SHA-256 ${restoration.restoreReceiptSha256}.`,`Exact scope and verification: ${receiptPath}.`,'Workstation originals retained and re-verified at registration; NAS and workstation are distinct domains, but no off-site recovery or prune authorization.',`WP4 evidence-run outputs: V1-V3 rows at e0af620, V1b at 6c2ad4f, V4 at f6842e5, V5 at 2ea9558 (code 8a27652), V5 probe runs at 1fa4b6b; all ${complete.named} field, events and probe-run files the committed records name are present.`]},unresolved:[]};
 const next={...c,collections:c.collections.map(x=>x===entry?active:x)};parseNasAssetCatalogV1(JSON.stringify(next));writeJsonAtomic(catalogPath,next);
 writeJsonAtomic(resolve(recordRoot,`${VERSION}-publication-receipt.json`),publication.receipt);writeJsonAtomic(resolve(recordRoot,`${VERSION}-restore-receipt.json`),restoration.receipt);
 const receipt={identity:IDENTITY,verifiedAt:new Date().toISOString(),payload:brief(inventory),parts:sources.parts,completeness:{named:complete.named,namedPresent:complete.namedPresent,missing:complete.missing.length,unnamedCounts:complete.unnamedCounts},excluded:'the development runs in out/phase10-axisymmetric-dev*/ of the task worktree; they stay there for its later closeout',publicationReceiptPath:publication.publicationReceiptPath,publicationReceiptSha256:publication.publicationReceiptSha256,restoreReceiptPath:restoration.restoreReceiptPath,restoreReceiptSha256:restoration.restoreReceiptSha256,freshRestore:DEST,manifest:{path:manifestRel,bytes:bytes.length,sha256:hash(bytes)},allPayloadFilesRestored:true,originalsRetained:true,pruningAuthorized:false};
 writeJsonAtomic(resolve(ROOT,receiptPath),receipt);console.log(JSON.stringify(receipt));
}else throw Error('Use check, prepare, publish, restore or register');
