// Preserve the HIL central-filling campaign (producer aa20f96, 40 rows, 2026-11-11 to 2026-11-30)
// and WP0's closeout readout of it as hil-central-filling@2026-11-11 (external evidence). Bounded
// use of the existing NAS lifecycle (decisions 0051 and 0061), adapted from
// docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-preserve.mjs: copy-first
// publication, fresh restore and catalogue registration. No source deletion, no archive layer.
// Plan and exact commands: docs/plans/phase10-program-preservation-dec01.md, section E.
//
// The producer checkout is read only: this script runs from the task worktree, opens files there
// for reading only and starts no process there.
//
// Modes: check (read-only: inventories the selection, runs the completeness and exclusion checks and
// prints JSON; copies and writes nothing), prepare, publish, restore, register. Each copy step
// re-inventories its sources before and after and refuses on any change. Completeness: the readout
// and analyzer outputs WP0's table names must carry the table's bytes and SHA-256, and every
// campaign file those outputs name by bytes and SHA-256 must be in the selection with those bytes;
// prepare refuses otherwise. Files no record names are counted, not refused. Exclusions: the
// producer's out/restores/ must equal warm-switch-recovery@2026-11-11's bound owner manifest file
// for file, its empty test folder must stay empty, and any other top-level entry fails.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,copyFileSync,existsSync,readdirSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {inventoryStableTree,parseNasAssetCatalogV1,writeJsonAtomic} from '../../../../scripts/nas-asset-lib.ts';
import {publishCollectionFixture,restoreCollectionFixture} from '../../../../scripts/nas-asset-transaction-lib.ts';
import {detectNasMount} from '../../../../scripts/nas-root.ts';

const ROOT=resolve(import.meta.dirname,'../../../..');
const TASK='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432';
const PRODUCER='C:/Users/biao3/.codex/worktrees/hil-oct31-resume-record/snowflake',PRODUCER_OUT=`${PRODUCER}/out`,PRODUCER_COMMIT='aa20f969f8b25ad98cf7a25f1015a4f373080657';
const CLOSEOUT=resolve(TASK,'out/phase10-wp0-closeout');
const ID='hil-central-filling',VERSION='2026-11-11',IDENTITY=`${ID}@${VERSION}`,LOCATOR=`collections/${ID}/${VERSION}/payload`;
const TXN=`${ID}-${VERSION.replaceAll('-','')}`;
const OP=resolve(TASK,`out/nas-save-${ID}-${VERSION}`),PAYLOAD=resolve(OP,'payload'),DEST=resolve(TASK,`out/restores/${ID}-${VERSION}`);
const recordRoot=resolve(ROOT,`docs/nas-assets/manifests/${ID}`),catalogPath=resolve(ROOT,'docs/nas-assets.json');

// The producer's out/ entries this collection takes; payload paths keep their out/-relative names.
const PRODUCER_SELECTED=['hil-central-filling-nov11','hil-central-filling-nov11-controls','hil-central-filling-nov11-record','hil-central-filling-nov11-verification','hil-central-filling-nov11-witness','hil-central-filling-triage-20261112T1920','status-nov16.json'];
// Excluded: restores/ holds a CLI restore of warm-switch-recovery@2026-11-11; the test folder is empty.
const RESTORED_COPY='restores/warm-switch-recovery-2026-11-11-cli',WARM='warm-switch-recovery@2026-11-11',EMPTY='phase10-c0v-s6-worker-progress-tests';
// WP0's closeout outputs go to the payload folder phase10-wp0-closeout/; its inputs/ (extracted
// members of bld-growth-dynamics@2026-10-21-v1) is declared scratch.
const CLOSEOUT_KEY='phase10-wp0-closeout',CLOSEOUT_SCRATCH='inputs/';
const TABLE='evidence/phase10-wp0-fine-endpoints-v1/table.json',TABLE_SHA256='3de51b35d5ed7ddb25c11f1d74d5abaadde6cc092deb13ee4981dd8c11ad8004';
const OUTPUTS=['readout/campaign-readout.json','analysis/c-operands.json','analysis/coarse-demonstration.json'].map(p=>`${CLOSEOUT_KEY}/${p}`);
// The selection as inventoried read-only at registration (2026-12-06); prepare refuses any other.
const PINNED={fileCount:4372,totalBytes:8786614182,treeSha256:'b934e0bb8be12e402e2513b45f6c4f07938803a932a3b2604c110f69da9b5281'};

const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,'')),hash=b=>createHash('sha256').update(b).digest('hex');
const catalog=()=>parseNasAssetCatalogV1(readFileSync(catalogPath,'utf8'));
const entryOf=(c,identity)=>{const [a,v]=identity.split('@'),x=c.collections.find(x=>x.assetId===a&&x.version===v);assert(x,`${identity} is not in the catalogue`);return x;};
const selected=c=>entryOf(c,IDENTITY);
const mount=()=>{const x=detectNasMount();assert(x,'Marked NAS is detached');return x;};
const brief=x=>({fileCount:x.fileCount,totalBytes:x.totalBytes,treeSha256:x.treeSha256}),equal=(a,b,m)=>assert.deepEqual(brief(a),brief(b),m);
const byPath=(a,b)=>a.path<b.path?-1:a.path>b.path?1:0; // the order inventoryStableTree uses
const tree=files=>{const f=[...files].sort(byPath);return {fileCount:f.length,totalBytes:f.reduce((s,x)=>s+x.byteLength,0),treeSha256:hash(JSON.stringify(f.map(x=>[x.path,x.byteLength,x.sha256])))};};
const shape=fs=>fs.map(f=>({path:f.path,byteLength:f.byteLength,sha256:f.sha256})).sort(byPath);
const save=(name,value)=>writeJsonAtomic(resolve(OP,name),value);
const slash=p=>p.replaceAll('\\','/');

const sourceSelection=()=>{
 const names=readdirSync(PRODUCER_OUT).sort(),known=new Set([...PRODUCER_SELECTED,'restores',EMPTY]);
 assert.deepEqual(names.filter(n=>!known.has(n)),[],'Unclassified entry in the producer out/');
 assert.deepEqual(PRODUCER_SELECTED.filter(n=>!names.includes(n)),[],'A selected producer entry is missing');
 const parts={},files=[],excluded={restores:[],closeoutScratch:[]};
 const part=(key,root,f)=>{const p=parts[key]??={root:slash(root),fileCount:0,totalBytes:0};p.fileCount++;p.totalBytes+=f.byteLength;};
 for(const f of inventoryStableTree(PRODUCER_OUT).files){
  const top=f.path.split('/')[0];
  if(top==='restores'){excluded.restores.push(shape([f])[0]);continue;}
  assert(PRODUCER_SELECTED.includes(top),`Unexpected producer file ${f.path}`); // the empty folder holds none
  part(top,`${PRODUCER_OUT}/${top}`,f);files.push({path:f.path,byteLength:f.byteLength,sha256:f.sha256,source:resolve(PRODUCER_OUT,f.path)});
 }
 for(const f of inventoryStableTree(CLOSEOUT).files){
  if(f.path.startsWith(CLOSEOUT_SCRATCH)){excluded.closeoutScratch.push(shape([f])[0]);continue;}
  part(CLOSEOUT_KEY,CLOSEOUT,f);files.push({path:`${CLOSEOUT_KEY}/${f.path}`,byteLength:f.byteLength,sha256:f.sha256,source:resolve(CLOSEOUT,f.path)});
 }
 files.sort(byPath);
 return {parts,selection:tree(files),files,excluded};
};

// A recorded absolute path as a payload path, or null outside the selection's two roots.
const toPayload=abs=>{
 const p=slash(abs),lower=p.toLowerCase(),producer=`${slash(PRODUCER_OUT)}/`.toLowerCase(),closeout=`${slash(CLOSEOUT)}/`.toLowerCase();
 if(lower.startsWith(producer))return p.slice(producer.length);
 if(lower.startsWith(closeout))return `${CLOSEOUT_KEY}/${p.slice(closeout.length)}`;
 return null;
};
const completeness=s=>{
 const t=readFileSync(resolve(ROOT,TABLE));assert.equal(hash(t),TABLE_SHA256,`${TABLE} differs from the registered table`);
 const have=new Map(s.files.map(f=>[f.path,f])),key=f=>`${f.byteLength}:${f.sha256}`,mentions=[],skipped={outsideTheSelection:0,closeoutScratch:0};
 const add=(abs,byteLength,sha256,record)=>{const path=toPayload(abs);if(path===null){skipped.outsideTheSelection++;return;}if(path.startsWith(`${CLOSEOUT_KEY}/${CLOSEOUT_SCRATCH}`)){skipped.closeoutScratch++;return;}mentions.push({path,byteLength,sha256,record});};
 for(const i of JSON.parse(t.toString('utf8')).inputs)add(i.path,i.bytes,i.sha256,TABLE);
 // An output is opened only after its bytes equal the table's.
 const open=path=>{const m=mentions.find(x=>x.path===path),f=have.get(path);assert(m,`${TABLE} names no ${path}`);assert(f&&key(f)===key(m),`${path} differs from ${TABLE}`);return read(f.source);};
 const [readout,...analyses]=OUTPUTS.map(open);
 for(const row of readout.rows)for(const i of [...(row.inputs??[]),...(row.retainedObservations?.inputs??[])])add(i.path,i.bytes,i.sha256,`campaign-readout.json ${row.rowId}`);
 analyses.forEach((a,k)=>{for(const row of a.rows)for(const i of row.analysis?.sources??[])add(i.path,i.byteLength,i.sha256,`${OUTPUTS[k+1].split('/').pop()} ${row.rowId}`);});
 const names=new Map(),conflicts=[];
 for(const m of mentions){const prev=names.get(m.path);if(prev===undefined)names.set(m.path,m);else if(key(prev)!==key(m))conflicts.push(m.path);}
 const missing=[...names.values()].filter(n=>{const f=have.get(n.path);return f===undefined||key(f)!==key(n);}).map(n=>({...n,found:have.has(n.path)?{byteLength:have.get(n.path).byteLength,sha256:have.get(n.path).sha256}:null}));
 const category=p=>{const s=p.split('/');return s[0]==='hil-central-filling-nov11'&&s[1]==='rows'&&s.length>4?`hil-central-filling-nov11/rows/*/${s[3]}/`:s[0]==='hil-central-filling-nov11'&&s[1]==='rows'?'hil-central-filling-nov11/rows/*/<file>':s.length>1?`${s[0]}/`:s[0];};
 const unnamedCounts={};for(const f of s.files)if(!names.has(f.path)){const c=category(f.path);unnamedCounts[c]=(unnamedCounts[c]??0)+1;}
 return {mentions:mentions.length,named:names.size,namedPresent:names.size-missing.length,missing,conflicts,skipped,unnamedCounts};
};
const exclusions=s=>{
 const entry=entryOf(catalog(),WARM),bytes=readFileSync(resolve(ROOT,entry.ownerManifest.path));
 assert.equal(hash(bytes),entry.ownerManifest.sha256,`${WARM}'s owner manifest differs from its catalogue binding`);
 const manifest=JSON.parse(bytes.toString('utf8')),prefix=`${manifest.locator}/`,key=(b,h)=>`${b}:${h}`;
 const want=new Map(manifest.files.map(f=>[f.path.slice(prefix.length),key(f.bytes,f.sha256)]));
 const have=new Map(s.excluded.restores.map(f=>{assert(f.path.startsWith(`${RESTORED_COPY}/`),`Unexpected file under restores/: ${f.path}`);return [f.path.slice(RESTORED_COPY.length+1),key(f.byteLength,f.sha256)];}));
 const differing=[...new Set([...want.keys(),...have.keys()])].filter(p=>want.get(p)!==have.get(p)).sort();
 const sum=fs=>fs.reduce((t,f)=>t+f.byteLength,0);
 return {restores:{files:have.size,bytes:sum(s.excluded.restores),heldBy:WARM,ownerManifest:entry.ownerManifest.path,ownerManifestFiles:want.size,differing},
  closeoutScratch:{files:s.excluded.closeoutScratch.length,bytes:sum(s.excluded.closeoutScratch),heldBy:'bld-growth-dynamics@2026-10-21-v1 (extracted members)'},emptyFolder:EMPTY};
};

const mode=process.argv[2];
if(mode==='check'){
 const s=sourceSelection(),nas=detectNasMount();
 console.log(JSON.stringify({identity:IDENTITY,mode,producer:{checkout:PRODUCER,commit:PRODUCER_COMMIT,recordedGitHead:read(`${PRODUCER_OUT}/hil-central-filling-nov11/campaign.json`).gitHead},parts:s.parts,selection:s.selection,pinned:PINNED,matchesPinned:isDeepStrictEqual(s.selection,PINNED),completeness:completeness(s),exclusions:exclusions(s),operationDir:{path:OP,exists:existsSync(OP)},freshRestore:{path:DEST,exists:existsSync(DEST)},nas:nas===null?null:{mount:nas,finalEnvelopeExists:existsSync(resolve(nas,`collections/${ID}/${VERSION}`))}},null,1));
}else if(mode==='prepare'){
 assert(!existsSync(PAYLOAD),'Local prepared payload already exists');
 assert.equal(read(`${PRODUCER_OUT}/hil-central-filling-nov11/campaign.json`).gitHead,PRODUCER_COMMIT,'The campaign records another producer');
 const before=sourceSelection();assert.deepEqual(before.selection,PINNED,'Source selection differs from the registered one');
 const complete=completeness(before);assert.equal(complete.missing.length,0,`Files the records name are missing or differ: ${complete.missing.map(n=>n.path).join(', ')}`);assert.equal(complete.conflicts.length,0,'A path is named with two digests');
 const excluded=exclusions(before);assert.equal(excluded.restores.differing.length,0,`restores/ differs from ${WARM}: ${excluded.restores.differing.join(', ')}`);
 mkdirSync(PAYLOAD,{recursive:true});
 for(const f of before.files){const p=resolve(PAYLOAD,f.path);mkdirSync(dirname(p),{recursive:true});copyFileSync(f.source,p,constants.COPYFILE_EXCL);}
 const after=sourceSelection();assert.deepEqual(after,before,'Source changed during staging');
 const inventory=inventoryStableTree(PAYLOAD);assert.deepEqual(shape(inventory.files),shape(before.files),'Staged payload differs from the selected source');equal(inventory,before.selection);
 save('source-inventory.json',{parts:before.parts,selection:before.selection,files:shape(before.files)});save('completeness.json',complete);save('exclusions.json',excluded);save('payload-inventory.json',inventory);save('prepared.json',{identity:IDENTITY,preparedAt:new Date().toISOString(),payload:brief(inventory),originalsRetained:true});console.log(JSON.stringify(brief(inventory)));
}else if(mode==='publish'){
 const staged=read(resolve(OP,'payload-inventory.json'));equal(inventoryStableTree(PAYLOAD),staged,'Prepared payload changed before publication');
 const c=catalog(),result=publishCollectionFixture({shareRoot:mount(),sourceRoot:PAYLOAD,collection:selected(c),catalogueCollections:c.collections,transactionId:`${TXN}-publish`});save('publication.json',result);
 equal(inventoryStableTree(PAYLOAD),staged,'Prepared payload changed during publication');equal(staged,result.receipt.final);console.log(JSON.stringify(result));
}else if(mode==='restore'){
 const publication=read(resolve(OP,'publication.json')),staged=read(resolve(OP,'payload-inventory.json'));mkdirSync(dirname(DEST),{recursive:true});
 const result=restoreCollectionFixture({shareRoot:mount(),destinationPath:DEST,collection:selected(catalog()),publicationReceiptPath:publication.publicationReceiptPath,transactionId:`${TXN}-restore`});save('restore.json',result);
 equal(staged,result.receipt.restored);assert.deepEqual(shape(inventoryStableTree(DEST).files),shape(staged.files),'Fresh restore differs from the prepared payload');console.log(JSON.stringify(result));
}else if(mode==='register'){
 const publication=read(resolve(OP,'publication.json')),restoration=read(resolve(OP,'restore.json')),inventory=read(resolve(OP,'payload-inventory.json')),sources=read(resolve(OP,'source-inventory.json')),complete=read(resolve(OP,'completeness.json')),excluded=read(resolve(OP,'exclusions.json'));
 equal(inventory,publication.receipt.final);equal(inventory,restoration.receipt.restored);
 assert.deepEqual(sourceSelection().selection,sources.selection,'Workstation originals changed since staging');
 const manifest={format:'snowflake-nas-ledger-v1',collection:IDENTITY,locator:LOCATOR,treeSha256:inventory.treeSha256,files:inventory.files.map(f=>({path:`${LOCATOR}/${f.path}`,bytes:f.byteLength,sha256:f.sha256}))};
 const manifestRel=`docs/nas-assets/manifests/${ID}/${VERSION}.json`,manifestPath=resolve(ROOT,manifestRel);assert(!existsSync(manifestPath),'Owner manifest already exists');
 mkdirSync(recordRoot,{recursive:true});writeJsonAtomic(manifestPath,manifest);const bytes=readFileSync(manifestPath);
 const receiptPath=`docs/nas-assets/manifests/${ID}/${VERSION}-verification.json`;
 const c=catalog(),entry=selected(c);assert.equal(entry.state,'provisional');
 const active={...entry,state:'active',aggregate:{files:inventory.fileCount,bytes:inventory.totalBytes},ownerManifest:{storage:'tracked',path:manifestRel,format:manifest.format,bytes:bytes.length,sha256:hash(bytes),selector:{kind:'path-prefixes',include:[LOCATOR],exclude:[]}},backup:{status:'verified',independentDomains:['hil-workstation-c'],receipts:[receiptPath]},restore:{...entry.restore,status:'tested'},verification:{status:'full-hash',at:publication.receipt.verifiedAt.slice(0,10),host:'HIL',receipt:publication.publicationReceiptPath,limits:[`Publication receipt SHA-256 ${publication.publicationReceiptSha256}.`,`Fresh restore receipt ${restoration.restoreReceiptPath} SHA-256 ${restoration.restoreReceiptSha256}.`,`Exact scope and verification: ${receiptPath}.`,'Workstation originals retained (the producer checkout, read only, and the task worktree) and re-verified at registration; NAS and workstation are distinct domains, but no off-site recovery or prune authorization.',`The 40-row HIL central-filling campaign at producer ${PRODUCER_COMMIT.slice(0,7)} with its controls, record, verification, witness and triage folders, and WP0's closeout readout and analyzer outputs; all ${complete.named} files the readout and analyzer outputs name are present.`]},unresolved:[]};
 const next={...c,collections:c.collections.map(x=>x===entry?active:x)};parseNasAssetCatalogV1(JSON.stringify(next));writeJsonAtomic(catalogPath,next);
 writeJsonAtomic(resolve(recordRoot,`${VERSION}-publication-receipt.json`),publication.receipt);writeJsonAtomic(resolve(recordRoot,`${VERSION}-restore-receipt.json`),restoration.receipt);
 const receipt={identity:IDENTITY,verifiedAt:new Date().toISOString(),producer:{checkout:PRODUCER,commit:PRODUCER_COMMIT,accessed:'read only, from the task worktree'},payload:brief(inventory),parts:sources.parts,completeness:{mentions:complete.mentions,named:complete.named,namedPresent:complete.namedPresent,missing:complete.missing.length,conflicts:complete.conflicts.length,skipped:complete.skipped,unnamedCounts:complete.unnamedCounts},excluded,publicationReceiptPath:publication.publicationReceiptPath,publicationReceiptSha256:publication.publicationReceiptSha256,restoreReceiptPath:restoration.restoreReceiptPath,restoreReceiptSha256:restoration.restoreReceiptSha256,freshRestore:DEST,manifest:{path:manifestRel,bytes:bytes.length,sha256:hash(bytes)},allPayloadFilesRestored:true,originalsRetained:true,pruningAuthorized:false};
 writeJsonAtomic(resolve(ROOT,receiptPath),receipt);console.log(JSON.stringify(receipt));
}else throw Error('Use check, prepare, publish, restore or register');
