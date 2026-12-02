// Preserve WP3's evidence-run outputs as phase10-oracle-modes-runs@2026-12-01 (external evidence).
// Bounded use of the existing NAS lifecycle (decisions 0051 and 0061), adapted from
// docs/nas-assets/manifests/warm-switch-recovery/2026-11-11-preserve.mjs: copy-first publication,
// fresh restore and catalogue registration. No source deletion, no archive layer, no new verifier.
// Plan and exact commands: docs/plans/phase10-program-preservation-dec01.md.
//
// Modes: check (read-only: inventories the selection and prints JSON; copies and writes nothing),
// prepare, publish, restore, register. Each copy step re-inventories its source before and after
// and refuses on any change.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,copyFileSync,existsSync,readdirSync,lstatSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {inventoryStableTree,hashStableRegularFile,parseNasAssetCatalogV1,writeJsonAtomic} from '../../../../scripts/nas-asset-lib.ts';
import {publishCollectionFixture,restoreCollectionFixture} from '../../../../scripts/nas-asset-transaction-lib.ts';
import {detectNasMount} from '../../../../scripts/nas-root.ts';

const ROOT=resolve(import.meta.dirname,'../../../..');
const WORKTREES='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees';
const TASK=`${WORKTREES}/phase10-two-month-kickoff-2a4432`,DETACHED=`${WORKTREES}/phase10-detached-runs`;
const ID='phase10-oracle-modes-runs',VERSION='2026-12-01',IDENTITY=`${ID}@${VERSION}`,LOCATOR=`collections/${ID}/${VERSION}/payload`;
const TXN=`${ID}-${VERSION.replaceAll('-','')}`;
const OP=resolve(TASK,`out/nas-save-${ID}-${VERSION}`),PAYLOAD=resolve(OP,'payload'),DEST=resolve(TASK,`out/restores/${ID}-${VERSION}`);
const recordRoot=resolve(ROOT,`docs/nas-assets/manifests/${ID}`),catalogPath=resolve(ROOT,'docs/nas-assets.json');

// WP3 item 10 step 3's output tree in the recorded detached worktree: stages 2 to 6 at 3759550,
// stage 1 (the three mutants, the 34-row rerun and its table, the first (iv) attempt) at f6842e5.
const SOURCE=resolve(DETACHED,'out/phase10-oracle-modes');
const INCLUDED=['check','cost','k-zero-crossing','logs','mutants','runs','superseded','table.json'];
// inputs/ is excluded: exact copies of members of hil-front-forecast@2026-11-26 and
// hil-exploration@2026-11-18 (declared scratch by WP3 item 9) and their receipt, which is tracked
// as evidence/phase10-oracle-modes-v1/receipts/inputs/inputs.json with this SHA-256.
const EXCLUDED={inputs:{receipt:'inputs.json',sha256:'f3be38607945644ed5d35543d610f5fe41e53a5a4453b9f7adb344ad3d9bb3a8'}};
// The selection as inventoried read-only at registration (2026-12-01); prepare refuses any other.
const PINNED={fileCount:1019,totalBytes:1188116660,treeSha256:'7ff5df132c302f901780e11fc7a7a03fc5ab8389048ffeeb4fe0983804a0bcbb'};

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
 const unexpected=readdirSync(SOURCE).filter(n=>!INCLUDED.includes(n)&&!(n in EXCLUDED)).sort(),parts={},files=[];
 for(const name of INCLUDED){
  const abs=resolve(SOURCE,name);
  if(lstatSync(abs).isDirectory()){const inv=inventoryStableTree(abs);parts[name]={fileCount:inv.fileCount,totalBytes:inv.totalBytes};for(const f of inv.files)files.push({path:`${name}/${f.path}`,byteLength:f.byteLength,sha256:f.sha256,source:resolve(abs,f.path)});}
  else{const h=hashStableRegularFile(abs);parts[name]={fileCount:1,totalBytes:h.byteLength};files.push({path:name,byteLength:h.byteLength,sha256:h.sha256,source:abs});}
 }
 files.sort(byPath);
 return {source:SOURCE,unexpected,parts,selection:tree(files),files};
};
const excluded=()=>{
 const inv=inventoryStableTree(resolve(SOURCE,'inputs')),r=inv.files.find(f=>f.path===EXCLUDED.inputs.receipt);
 return {inputs:{fileCount:inv.fileCount,totalBytes:inv.totalBytes,receiptSha256:r?.sha256??null,receiptMatches:r?.sha256===EXCLUDED.inputs.sha256}};
};
const admissible=s=>{
 assert.deepEqual(s.unexpected,[],`Unexpected source entries: ${s.unexpected.join(', ')}`);
 assert.deepEqual(s.selection,PINNED,'Source selection differs from the registered one');
 assert(excluded().inputs.receiptMatches,'The inputs receipt differs from the recorded one');
};

const mode=process.argv[2];
if(mode==='check'){
 const s=sourceSelection(),nas=detectNasMount();
 console.log(JSON.stringify({identity:IDENTITY,mode,source:SOURCE,unexpectedEntries:s.unexpected,parts:s.parts,selection:s.selection,pinned:PINNED,matchesPinned:isDeepStrictEqual(s.selection,PINNED),excluded:excluded(),operationDir:{path:OP,exists:existsSync(OP)},freshRestore:{path:DEST,exists:existsSync(DEST)},nas:nas===null?null:{mount:nas,finalEnvelopeExists:existsSync(resolve(nas,`collections/${ID}/${VERSION}`))}},null,1));
}else if(mode==='prepare'){
 assert(!existsSync(PAYLOAD),'Local prepared payload already exists');
 const before=sourceSelection();admissible(before);
 mkdirSync(PAYLOAD,{recursive:true});
 for(const f of before.files){const p=resolve(PAYLOAD,f.path);mkdirSync(dirname(p),{recursive:true});copyFileSync(f.source,p,constants.COPYFILE_EXCL);}
 const after=sourceSelection();assert.deepEqual(after,before,'Source changed during staging');
 const inventory=inventoryStableTree(PAYLOAD);assert.deepEqual(shape(inventory.files),shape(before.files),'Staged payload differs from the selected source');equal(inventory,before.selection);
 save('source-inventory.json',before);save('payload-inventory.json',inventory);save('prepared.json',{identity:IDENTITY,preparedAt:new Date().toISOString(),payload:brief(inventory),originalsRetained:true});console.log(JSON.stringify(brief(inventory)));
}else if(mode==='publish'){
 const staged=read(resolve(OP,'payload-inventory.json'));equal(inventoryStableTree(PAYLOAD),staged,'Prepared payload changed before publication');
 const c=catalog(),result=publishCollectionFixture({shareRoot:mount(),sourceRoot:PAYLOAD,collection:selected(c),catalogueCollections:c.collections,transactionId:`${TXN}-publish`});save('publication.json',result);
 equal(inventoryStableTree(PAYLOAD),staged,'Prepared payload changed during publication');equal(staged,result.receipt.final);console.log(JSON.stringify(result));
}else if(mode==='restore'){
 const publication=read(resolve(OP,'publication.json')),staged=read(resolve(OP,'payload-inventory.json'));mkdirSync(dirname(DEST),{recursive:true});
 const result=restoreCollectionFixture({shareRoot:mount(),destinationPath:DEST,collection:selected(catalog()),publicationReceiptPath:publication.publicationReceiptPath,transactionId:`${TXN}-restore`});save('restore.json',result);
 equal(staged,result.receipt.restored);assert.deepEqual(shape(inventoryStableTree(DEST).files),shape(staged.files),'Fresh restore differs from the prepared payload');console.log(JSON.stringify(result));
}else if(mode==='register'){
 const publication=read(resolve(OP,'publication.json')),restoration=read(resolve(OP,'restore.json')),inventory=read(resolve(OP,'payload-inventory.json')),sources=read(resolve(OP,'source-inventory.json'));
 equal(inventory,publication.receipt.final);equal(inventory,restoration.receipt.restored);
 assert.deepEqual(sourceSelection().selection,sources.selection,'Workstation originals changed since staging');
 const manifest={format:'snowflake-nas-ledger-v1',collection:IDENTITY,locator:LOCATOR,treeSha256:inventory.treeSha256,files:inventory.files.map(f=>({path:`${LOCATOR}/${f.path}`,bytes:f.byteLength,sha256:f.sha256}))};
 const manifestRel=`docs/nas-assets/manifests/${ID}/${VERSION}.json`,manifestPath=resolve(ROOT,manifestRel);assert(!existsSync(manifestPath),'Owner manifest already exists');
 mkdirSync(recordRoot,{recursive:true});writeJsonAtomic(manifestPath,manifest);const bytes=readFileSync(manifestPath);
 const receiptPath=`docs/nas-assets/manifests/${ID}/${VERSION}-verification.json`;
 const c=catalog(),entry=selected(c);assert.equal(entry.state,'provisional');
 const active={...entry,state:'active',aggregate:{files:inventory.fileCount,bytes:inventory.totalBytes},ownerManifest:{storage:'tracked',path:manifestRel,format:manifest.format,bytes:bytes.length,sha256:hash(bytes),selector:{kind:'path-prefixes',include:[LOCATOR],exclude:[]}},backup:{status:'verified',independentDomains:['hil-workstation-c'],receipts:[receiptPath]},restore:{...entry.restore,status:'tested'},verification:{status:'full-hash',at:publication.receipt.verifiedAt.slice(0,10),host:'HIL',receipt:publication.publicationReceiptPath,limits:[`Publication receipt SHA-256 ${publication.publicationReceiptSha256}.`,`Fresh restore receipt ${restoration.restoreReceiptPath} SHA-256 ${restoration.restoreReceiptSha256}.`,`Exact scope and verification: ${receiptPath}.`,'Workstation originals retained and re-verified at registration; NAS and workstation are distinct domains, but no off-site recovery or prune authorization.','WP3 evidence-run outputs at 3759550 (stage 1 at f6842e5) except inputs/, which holds exact copies of members of two immutable collections.']},unresolved:[]};
 const next={...c,collections:c.collections.map(x=>x===entry?active:x)};parseNasAssetCatalogV1(JSON.stringify(next));writeJsonAtomic(catalogPath,next);
 writeJsonAtomic(resolve(recordRoot,`${VERSION}-publication-receipt.json`),publication.receipt);writeJsonAtomic(resolve(recordRoot,`${VERSION}-restore-receipt.json`),restoration.receipt);
 const receipt={identity:IDENTITY,verifiedAt:new Date().toISOString(),payload:brief(inventory),sourceRoot:SOURCE,included:INCLUDED,parts:sources.parts,excluded:'inputs/: exact copies of members of hil-front-forecast@2026-11-26 and hil-exploration@2026-11-18 (declared scratch by WP3 item 9) and their receipt, tracked as evidence/phase10-oracle-modes-v1/receipts/inputs/inputs.json',publicationReceiptPath:publication.publicationReceiptPath,publicationReceiptSha256:publication.publicationReceiptSha256,restoreReceiptPath:restoration.restoreReceiptPath,restoreReceiptSha256:restoration.restoreReceiptSha256,freshRestore:DEST,manifest:{path:manifestRel,bytes:bytes.length,sha256:hash(bytes)},allPayloadFilesRestored:true,originalsRetained:true,pruningAuthorized:false};
 writeJsonAtomic(resolve(ROOT,receiptPath),receipt);console.log(JSON.stringify(receipt));
}else throw Error('Use check, prepare, publish, restore or register');
