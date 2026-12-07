// Preserve the task worktree's remaining run outputs as phase10-closeout-runs@2026-12-06 (external
// evidence): the WP4 build lanes' development runs, the WP1 and WP1b known-answer outputs, lead 1's
// blocks A and B analyzer outputs and the operation records of this plan's collections A to E.
// Bounded use of the existing NAS lifecycle (decisions 0051 and 0061), adapted from
// docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-preserve.mjs: copy-first
// publication, fresh restore and catalogue registration. No source deletion, no archive layer. Plan
// and exact commands: docs/plans/phase10-program-preservation-dec01.md, section F.
//
// Modes: check (read-only: inventories the selection, runs the completeness and exclusion checks and
// prints JSON; copies and writes nothing), prepare, publish, restore, register. Each copy step
// re-inventories its source before and after and refuses on any change. Completeness: every analyzer
// output lead 1's committed table names (path, bytes, SHA-256) must be in the selection. Exclusions:
// every other top-level out/ entry must be held whole by a published collection, have pinned copies
// in evidence, be a fresh restore of an active catalogue collection or a staged payload with its
// collection's counts, or hold only declared scratch or nothing. prepare refuses a missing named
// file, an unclassified entry or a failed exclusion.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,copyFileSync,existsSync,readdirSync,statSync,constants} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {inventoryStableTree,hashStableRegularFile,parseNasAssetCatalogV1,writeJsonAtomic} from '../../../../scripts/nas-asset-lib.ts';
import {publishCollectionFixture,restoreCollectionFixture} from '../../../../scripts/nas-asset-transaction-lib.ts';
import {detectNasMount} from '../../../../scripts/nas-root.ts';

const ROOT=resolve(import.meta.dirname,'../../../..');
const TASK='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432';
const ID='phase10-closeout-runs',VERSION='2026-12-06',IDENTITY=`${ID}@${VERSION}`,LOCATOR=`collections/${ID}/${VERSION}/payload`;
const TXN=`${ID}-${VERSION.replaceAll('-','')}`;
const OUT=resolve(TASK,'out'),OP=resolve(OUT,`nas-save-${ID}-${VERSION}`),PAYLOAD=resolve(OP,'payload'),DEST=resolve(OUT,`restores/${ID}-${VERSION}`);
const recordRoot=resolve(ROOT,`docs/nas-assets/manifests/${ID}`),catalogPath=resolve(ROOT,'docs/nas-assets.json');

// Each source folder maps to the payload folder of the same name.
const PARTS=[
 'phase10-axisymmetric-dev','phase10-axisymmetric-dev-v1b','phase10-axisymmetric-dev-v4','phase10-axisymmetric-dev-v5',
 'phase10-known-answer','phase10-known-answer-balance','phase10-known-answer-balance-checks','phase10-known-answer-balance-resume','phase10-known-answer-balance-run-logs',
 'phase10-lead1-blocks-ab',
];
// The operation folders of collections A to E: their records (logs, inventories, completeness and
// exclusion lists, publication and restore results) join the selection under the same folder names;
// payload/, the staged copy of the published collection, does not.
const RECORDS=[
 'nas-save-hil-central-filling-2026-11-11','nas-save-phase10-axisymmetric-runs-2026-12-01','nas-save-phase10-oracle-modes-runs-2026-12-01',
 'nas-save-phase10-program-sources-2026-12-01','nas-save-phase10-stepped-surface-runs-2026-12-05',
];
const OWN_RECORDS=[`nas-save-${ID}-${VERSION}`,'nas-save-phase10-levitation-sources-2026-12-06']; // this collection's and G's
const LEAD1_TABLE='evidence/phase10-lead1-blocks-ab-v1/table.json';
// The selection as inventoried read-only at registration; prepare refuses any other.
const PINNED={fileCount:3225,totalBytes:1498574492,treeSha256:'dde1f0b7b851e89a16bda4a0aca668bb0478038c739db21607c15d802e3a98b5'};

// The other top-level out/ entries, each with what holds it. Held whole by a published collection,
// by its tracked owner manifest, less declared scratch:
const HELD=[
 {dir:'phase10-axisymmetric',manifest:'phase10-axisymmetric-runs/2026-12-01.json',prefix:'v1v3/',scratch:[]},
 {dir:'phase10-axisymmetric-v1b',manifest:'phase10-axisymmetric-runs/2026-12-01.json',prefix:'v1b/',scratch:[]},
 {dir:'phase10-axisymmetric-v5',manifest:'phase10-axisymmetric-runs/2026-12-01.json',prefix:'v5/',scratch:[]},
 {dir:'phase10-axisymmetric-jan',manifest:'phase10-stepped-surface-runs/2026-12-05.json',prefix:'jan/',scratch:[]},
 {dir:'phase10-axisymmetric-corner',manifest:'phase10-stepped-surface-runs/2026-12-05.json',prefix:'corner/',scratch:[]},
 {dir:'phase10-wp0-closeout',manifest:'hil-central-filling/2026-11-11.json',prefix:'phase10-wp0-closeout/',scratch:['inputs/']}, // WP0 closeout protocol, item 1
];
// Every file outside declared scratch has a byte-identical copy pinned in one evidence folder:
const PINNED_COPIES=[
 {dir:'phase10-known-answer-growth',evidence:'phase10-known-answer-growth-v1/',scratch:[]},
 {dir:'phase10-k5-suite',evidence:'phase10-known-answer-growth-v1/',scratch:[]},
 {dir:'phase10-lead2-saved-field',evidence:'phase10-lead2-saved-field/',scratch:['inputs/coarse/','inputs/fine/']}, // lead 2 protocol, Staging
];
const SOURCE_COPIES={dir:'intake',script:'phase10-program-sources/2026-12-01-preserve.mjs'}; // each file has the bytes of one of that collection's eight SOURCES rows
const SCRATCH_ONLY={dir:'phase10-oracle-modes',entries:['inputs']}; // WP3 protocol, item 9
const EMPTY=['phase10-c0v-s6-worker-progress-tests'];
const RESTORES='restores'; // <asset-id>-<version>[-cli]: fresh restores of active catalogue collections, with their counts
const STAGING='nas-save-'; // nas-save-<asset-id>-<version>: payload/ is the staged copy, with its collection's counts; records in RECORDS or OWN_RECORDS

const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,'')),hash=b=>createHash('sha256').update(b).digest('hex');
const catalog=()=>parseNasAssetCatalogV1(readFileSync(catalogPath,'utf8'));
const selected=c=>{const x=c.collections.find(x=>x.assetId===ID&&x.version===VERSION);assert(x,`${IDENTITY} is not in the catalogue`);return x;};
const mount=()=>{const x=detectNasMount();assert(x,'Marked NAS is detached');return x;};
const brief=x=>({fileCount:x.fileCount,totalBytes:x.totalBytes,treeSha256:x.treeSha256}),equal=(a,b,m)=>assert.deepEqual(brief(a),brief(b),m);
const byPath=(a,b)=>a.path<b.path?-1:a.path>b.path?1:0; // the order inventoryStableTree uses
const tree=files=>{const f=[...files].sort(byPath);return {fileCount:f.length,totalBytes:f.reduce((s,x)=>s+x.byteLength,0),treeSha256:hash(JSON.stringify(f.map(x=>[x.path,x.byteLength,x.sha256])))};};
const shape=fs=>fs.map(f=>({path:f.path,byteLength:f.byteLength,sha256:f.sha256})).sort(byPath);
const save=(name,value)=>writeJsonAtomic(resolve(OP,name),value);
const key=(bytes,sha)=>`${bytes}:${sha}`,sum=fs=>fs.reduce((s,f)=>s+f.byteLength,0);
const walk=dir=>{let files=0,bytes=0;for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory()){const r=walk(p);files+=r.files;bytes+=r.bytes;}else if(e.isFile()){files++;bytes+=statSync(p).size;}else throw Error(`Not a regular file or folder: ${p}`);}return {files,bytes};};

const sourceSelection=()=>{
 const parts={},files=[];
 for(const name of PARTS){const root=resolve(OUT,name),inv=inventoryStableTree(root);parts[name]={fileCount:inv.fileCount,totalBytes:inv.totalBytes};for(const f of inv.files)files.push({path:`${name}/${f.path}`,byteLength:f.byteLength,sha256:f.sha256,source:resolve(root,f.path)});}
 for(const name of RECORDS){
  const root=resolve(OUT,name),part=[];
  for(const e of readdirSync(root,{withFileTypes:true})){
   if(e.name==='payload')continue;
   const p=resolve(root,e.name);
   if(e.isDirectory())for(const f of inventoryStableTree(p).files)part.push({path:`${e.name}/${f.path}`,byteLength:f.byteLength,sha256:f.sha256,source:resolve(p,f.path)});
   else if(e.isFile())part.push({path:e.name,...hashStableRegularFile(p),source:p});
   else assert.fail(`Not a regular file or folder: ${p}`);
  }
  parts[name]={fileCount:part.length,totalBytes:sum(part)};
  for(const f of part)files.push({path:`${name}/${f.path}`,byteLength:f.byteLength,sha256:f.sha256,source:f.source});
 }
 files.sort(byPath);
 return {parts,selection:tree(files),files};
};
// Every analyzer output lead 1's committed table names, as a payload path with its bytes and SHA-256.
const named=()=>{
 const table=read(resolve(ROOT,LEAD1_TABLE)),rows=[];
 for(const x of table.inputs.filter(x=>x.role.startsWith('cavity analyzer'))){
  const p=x.path.replaceAll('\\','/'),i=p.indexOf('/out/phase10-lead1-blocks-ab/analysis/');
  assert(i>=0,`${LEAD1_TABLE}: ${x.path} is outside the lead 1 analysis folder`);
  rows.push({path:p.slice(i+'/out/'.length),byteLength:x.bytes,sha256:x.sha256});
 }
 assert.equal(rows.length,18,`${LEAD1_TABLE} names ${rows.length} analyzer outputs, not 18`);
 return rows;
};
const completeness=files=>{
 const have=new Map(files.map(f=>[f.path,f])),names=named();
 const missing=names.filter(n=>{const f=have.get(n.path);return f===undefined||key(f.byteLength,f.sha256)!==key(n.byteLength,n.sha256);}).map(n=>n.path);
 return {named:names.length,namedPresent:names.length-missing.length,missing};
};
const exclusions=()=>{
 const c=catalog(),byName=name=>c.collections.find(x=>`${x.assetId}-${x.version}`===name)??null,result={};
 const aggregateCheck=(entry,local)=>entry!==null&&entry.aggregate.files===local.files&&entry.aggregate.bytes===local.bytes;
 const entries=readdirSync(OUT).sort(),unknown=[];
 for(const name of entries){
  const held=HELD.find(h=>h.dir===name),pinned=PINNED_COPIES.find(p=>p.dir===name);
  if(PARTS.includes(name))continue;
  if(held){
   const m=read(resolve(ROOT,'docs/nas-assets/manifests',held.manifest)),base=`${m.locator}/${held.prefix}`,want=new Map();
   for(const f of m.files)if(f.path.startsWith(base))want.set(f.path.slice(base.length),key(f.bytes,f.sha256));
   const inv=inventoryStableTree(resolve(OUT,name)),scratch=inv.files.filter(f=>held.scratch.some(s=>f.path.startsWith(s))),kept=inv.files.filter(f=>!held.scratch.some(s=>f.path.startsWith(s)));
   const differing=kept.filter(f=>want.has(f.path)&&want.get(f.path)!==key(f.byteLength,f.sha256)).map(f=>f.path),onlyLocal=kept.filter(f=>!want.has(f.path)).map(f=>f.path),have=new Set(kept.map(f=>f.path)),onlyInCollection=[...want.keys()].filter(p=>!have.has(p));
   result[name]={heldBy:m.collection,prefix:held.prefix,files:inv.fileCount,declaredScratch:{files:scratch.length,bytes:sum(scratch)},collectionFiles:want.size,differing,onlyLocal,onlyInCollection,ok:differing.length+onlyLocal.length+onlyInCollection.length===0};
  }else if(pinned){
   const manifest=read(resolve(ROOT,'evidence/MANIFEST.json')),keys=new Set(Object.entries(manifest.files).filter(([k])=>k.startsWith(pinned.evidence)).map(([,v])=>key(v.bytes,v.sha256)));
   const inv=inventoryStableTree(resolve(OUT,name)),scratch=inv.files.filter(f=>pinned.scratch.some(s=>f.path.startsWith(s))),kept=inv.files.filter(f=>!pinned.scratch.some(s=>f.path.startsWith(s)));
   const unpinned=kept.filter(f=>!keys.has(key(f.byteLength,f.sha256))).map(f=>f.path);
   result[name]={pinnedIn:`evidence/${pinned.evidence}`,files:inv.fileCount,declaredScratch:{files:scratch.length,bytes:sum(scratch)},pinnedCopies:kept.length-unpinned.length,unpinned,ok:unpinned.length===0};
  }else if(name===SOURCE_COPIES.dir){
   const text=readFileSync(resolve(ROOT,'docs/nas-assets/manifests',SOURCE_COPIES.script),'utf8'),start=text.indexOf('const SOURCES=['),rows=text.slice(start,text.indexOf('\n];',start)),keys=new Set([...rows.matchAll(/bytes:(\d+),sha256:'([0-9a-f]{64})'/gu)].map(m=>key(Number(m[1]),m[2])));
   assert(start>=0&&keys.size===8,`${SOURCE_COPIES.script}: expected its eight SOURCES rows`);
   const inv=inventoryStableTree(resolve(OUT,name)),other=inv.files.filter(f=>!keys.has(key(f.byteLength,f.sha256))).map(f=>f.path);
   result[name]={copiesOf:'phase10-program-sources@2026-12-01',files:inv.fileCount,bytes:inv.totalBytes,notACopy:other,ok:other.length===0};
  }else if(name===SCRATCH_ONLY.dir){
   const found=readdirSync(resolve(OUT,name)).sort();result[name]={declaredScratch:SCRATCH_ONLY.entries,found,ok:isDeepStrictEqual(found,SCRATCH_ONLY.entries)};
  }else if(EMPTY.includes(name)){
   const found=readdirSync(resolve(OUT,name));result[name]={empty:true,entries:found.length,ok:found.length===0};
  }else if(name===RESTORES){
   result[name]=readdirSync(resolve(OUT,name)).sort().map(r=>{const entry=byName(r.endsWith('-cli')?r.slice(0,-4):r),local=walk(resolve(OUT,name,r));return {folder:r,collection:entry?`${entry.assetId}@${entry.version}`:null,state:entry?.state??null,local,ok:entry?.state==='active'&&aggregateCheck(entry,local)};});
  }else if(name.startsWith(STAGING)){
   // payload/ is excluded as a copy of its collection and must have that collection's catalogue
   // counts (a provisional entry's 0 and 0 while nothing is staged). The records are in the selection
   // (RECORDS) or are this collection's or G's own (section F: covered by their tracked receipts,
   // verification records and executed records).
   const entry=byName(name.slice(STAGING.length)),payload=resolve(OUT,name,'payload'),local=existsSync(payload)?walk(payload):{files:0,bytes:0},records=walk(resolve(OUT,name)),inSelection=RECORDS.includes(name);
   result[name]={collection:entry?`${entry.assetId}@${entry.version}`:null,state:entry?.state??null,payload:local,operationRecords:{files:records.files-local.files,bytes:records.bytes-local.bytes,inSelection},ok:aggregateCheck(entry,local)&&(inSelection||OWN_RECORDS.includes(name))};
  }else unknown.push(name);
 }
 const failed=Object.entries(result).filter(([,v])=>Array.isArray(v)?v.some(x=>!x.ok):!v.ok).map(([k])=>k);
 const absent=[...PARTS,...RECORDS,...HELD.map(h=>h.dir),...PINNED_COPIES.map(p=>p.dir),SOURCE_COPIES.dir,SCRATCH_ONLY.dir,...EMPTY,RESTORES].filter(n=>!entries.includes(n));
 return {entries:entries.length,unknown,absent,failed,result};
};
const admissible=ex=>{
 assert.deepEqual(ex.unknown,[],`Unclassified out/ entries: ${ex.unknown.join(', ')}`);
 assert.deepEqual(ex.failed,[],`Exclusion checks failed: ${ex.failed.join(', ')}`);
};

const mode=process.argv[2];
if(mode==='check'){
 const s=sourceSelection(),nas=detectNasMount();
 console.log(JSON.stringify({identity:IDENTITY,mode,parts:s.parts,selection:s.selection,pinned:PINNED,matchesPinned:isDeepStrictEqual(s.selection,PINNED),completeness:completeness(s.files),exclusions:exclusions(),operationDir:{path:OP,exists:existsSync(OP)},freshRestore:{path:DEST,exists:existsSync(DEST)},nas:nas===null?null:{mount:nas,finalEnvelopeExists:existsSync(resolve(nas,`collections/${ID}/${VERSION}`))}},null,1));
}else if(mode==='prepare'){
 assert(!existsSync(PAYLOAD),'Local prepared payload already exists');
 const ex=exclusions();admissible(ex);
 const before=sourceSelection();assert.deepEqual(before.selection,PINNED,'Source selection differs from the registered one');
 const complete=completeness(before.files);assert.deepEqual(complete.missing,[],`Files the committed table names are missing or differ: ${complete.missing.join(', ')}`);
 mkdirSync(PAYLOAD,{recursive:true});
 for(const f of before.files){const p=resolve(PAYLOAD,f.path);mkdirSync(dirname(p),{recursive:true});copyFileSync(f.source,p,constants.COPYFILE_EXCL);}
 const after=sourceSelection();assert.deepEqual(after,before,'Source changed during staging');
 const inventory=inventoryStableTree(PAYLOAD);assert.deepEqual(shape(inventory.files),shape(before.files),'Staged payload differs from the selected source');equal(inventory,before.selection);
 save('source-inventory.json',before);save('completeness.json',complete);save('exclusions.json',ex);save('payload-inventory.json',inventory);save('prepared.json',{identity:IDENTITY,preparedAt:new Date().toISOString(),payload:brief(inventory),originalsRetained:true});console.log(JSON.stringify(brief(inventory)));
}else if(mode==='publish'){
 const staged=read(resolve(OP,'payload-inventory.json'));equal(inventoryStableTree(PAYLOAD),staged,'Prepared payload changed before publication');
 const c=catalog(),result=publishCollectionFixture({shareRoot:mount(),sourceRoot:PAYLOAD,collection:selected(c),catalogueCollections:c.collections,transactionId:`${TXN}-publish`});save('publication.json',result);
 equal(inventoryStableTree(PAYLOAD),staged,'Prepared payload changed during publication');equal(staged,result.receipt.final);console.log(JSON.stringify(result));
}else if(mode==='restore'){
 const publication=read(resolve(OP,'publication.json')),staged=read(resolve(OP,'payload-inventory.json'));mkdirSync(dirname(DEST),{recursive:true});
 const result=restoreCollectionFixture({shareRoot:mount(),destinationPath:DEST,collection:selected(catalog()),publicationReceiptPath:publication.publicationReceiptPath,transactionId:`${TXN}-restore`});save('restore.json',result);
 equal(staged,result.receipt.restored);assert.deepEqual(shape(inventoryStableTree(DEST).files),shape(staged.files),'Fresh restore differs from the prepared payload');console.log(JSON.stringify(result));
}else if(mode==='register'){
 const publication=read(resolve(OP,'publication.json')),restoration=read(resolve(OP,'restore.json')),inventory=read(resolve(OP,'payload-inventory.json')),sources=read(resolve(OP,'source-inventory.json')),complete=read(resolve(OP,'completeness.json')),ex=read(resolve(OP,'exclusions.json'));
 equal(inventory,publication.receipt.final);equal(inventory,restoration.receipt.restored);
 assert.deepEqual(sourceSelection().selection,sources.selection,'Workstation originals changed since staging');
 const manifest={format:'snowflake-nas-ledger-v1',collection:IDENTITY,locator:LOCATOR,treeSha256:inventory.treeSha256,files:inventory.files.map(f=>({path:`${LOCATOR}/${f.path}`,bytes:f.byteLength,sha256:f.sha256}))};
 const manifestRel=`docs/nas-assets/manifests/${ID}/${VERSION}.json`,manifestPath=resolve(ROOT,manifestRel);assert(!existsSync(manifestPath),'Owner manifest already exists');
 mkdirSync(recordRoot,{recursive:true});writeJsonAtomic(manifestPath,manifest);const bytes=readFileSync(manifestPath);
 const receiptPath=`docs/nas-assets/manifests/${ID}/${VERSION}-verification.json`;
 const c=catalog(),entry=selected(c);assert.equal(entry.state,'provisional');
 const active={...entry,state:'active',aggregate:{files:inventory.fileCount,bytes:inventory.totalBytes},ownerManifest:{storage:'tracked',path:manifestRel,format:manifest.format,bytes:bytes.length,sha256:hash(bytes),selector:{kind:'path-prefixes',include:[LOCATOR],exclude:[]}},backup:{status:'verified',independentDomains:['hil-workstation-c'],receipts:[receiptPath]},restore:{...entry.restore,status:'tested'},verification:{status:'full-hash',at:publication.receipt.verifiedAt.slice(0,10),host:'HIL',receipt:publication.publicationReceiptPath,limits:[`Publication receipt SHA-256 ${publication.publicationReceiptSha256}.`,`Fresh restore receipt ${restoration.restoreReceiptPath} SHA-256 ${restoration.restoreReceiptSha256}.`,`Exact scope and verification: ${receiptPath}.`,'Workstation originals retained in the task worktree and re-verified at registration; NAS and workstation are distinct domains, but no off-site recovery or prune authorization.',`The task worktree's remaining run outputs: the WP4 build lanes' development runs, the WP1 and WP1b known-answer outputs, lead 1's blocks A and B analyzer outputs and the operation records of hil-central-filling@2026-11-11, phase10-oracle-modes-runs@2026-12-01, phase10-axisymmetric-runs@2026-12-01, phase10-program-sources@2026-12-01 and phase10-stepped-surface-runs@2026-12-05; all ${complete.named} analyzer outputs lead 1's committed table names are present. The development runs have no exact recipe (their code was not committed when they ran).`]},unresolved:[]};
 const next={...c,collections:c.collections.map(x=>x===entry?active:x)};parseNasAssetCatalogV1(JSON.stringify(next));writeJsonAtomic(catalogPath,next);
 writeJsonAtomic(resolve(recordRoot,`${VERSION}-publication-receipt.json`),publication.receipt);writeJsonAtomic(resolve(recordRoot,`${VERSION}-restore-receipt.json`),restoration.receipt);
 const receipt={identity:IDENTITY,verifiedAt:new Date().toISOString(),payload:brief(inventory),parts:sources.parts,completeness:{named:complete.named,namedPresent:complete.namedPresent,missing:complete.missing.length},exclusions:{entries:ex.entries,unknown:ex.unknown,failed:ex.failed,result:ex.result},publicationReceiptPath:publication.publicationReceiptPath,publicationReceiptSha256:publication.publicationReceiptSha256,restoreReceiptPath:restoration.restoreReceiptPath,restoreReceiptSha256:restoration.restoreReceiptSha256,freshRestore:DEST,manifest:{path:manifestRel,bytes:bytes.length,sha256:hash(bytes)},allPayloadFilesRestored:true,originalsRetained:true,pruningAuthorized:false};
 writeJsonAtomic(resolve(ROOT,receiptPath),receipt);console.log(JSON.stringify(receipt));
}else throw Error('Use check, prepare, publish, restore or register');
