// Preserve the two copies of Harrison et al. (2016) that the Phase 10 program
// downloaded on 2026-12-06 as phase10-levitation-sources@2026-12-06 (private source: restricted
// third-party, private, not served). Bounded use of the existing NAS lifecycle (decisions 0051 and
// 0061), adapted from docs/nas-assets/manifests/phase10-program-sources/2026-12-01-preserve.mjs. No
// source deletion, no archive layer. Plan and exact commands:
// docs/plans/phase10-program-preservation-dec01.md, section G.
//
// Modes: check (read-only: hashes the selection against its tracked record and prints JSON; copies
// and writes nothing), prepare, publish, restore, register. Each copy step re-inventories its source
// before and after and refuses on any change. The file names below are also in the tracked research
// record (formed from the article's DOI slug and the Internet Archive capture IDs); the NAS-private
// owner manifest is written only on the NAS, and the tracked receipts carry aggregates only.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,copyFileSync,existsSync,readdirSync,openSync,writeFileSync,fsyncSync,closeSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {inventoryStableTree,hashStableRegularFile,parseNasAssetCatalogV1,writeJsonAtomic} from '../../../../scripts/nas-asset-lib.ts';
import {publishCollectionFixture,restoreCollectionFixture} from '../../../../scripts/nas-asset-transaction-lib.ts';
import {detectNasMount} from '../../../../scripts/nas-root.ts';

const ROOT=resolve(import.meta.dirname,'../../../..');
const TASK='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432';
const ID='phase10-levitation-sources',VERSION='2026-12-06',IDENTITY=`${ID}@${VERSION}`,LOCATOR=`collections/${ID}/${VERSION}/payload`;
const PRIVATE_MANIFEST=`collections/${ID}/${VERSION}/manifest.private.jsonl`,PRIVATE_FORMAT='snowflake-nas-private-owner-jsonl-v1';
const TXN=`${ID}-${VERSION.replaceAll('-','')}`;
const OP=resolve(TASK,`out/nas-save-${ID}-${VERSION}`),PAYLOAD=resolve(OP,'payload'),DEST=resolve(TASK,`out/restores/${ID}-${VERSION}`);
const recordRoot=resolve(ROOT,`docs/nas-assets/manifests/${ID}`),catalogPath=resolve(ROOT,'docs/nas-assets.json');

// The task worktree's ignored research/ intake folders. Bytes and SHA-256 are those the tracked record gives.
const RESEARCH=resolve(TASK,'research');
const RECORD='research/phase10-levitation-conditions-correction.md';
const SOURCES=[
 {path:'intake-harrison-2016-pdf/jas-d-15-0234.1.capture-20240808003941.pdf',bytes:2398170,sha256:'f53ef821f66a7d33a7ef59eeb12764063b16cec3f7eeb3a0fc22ef27d668c031',record:RECORD},
 {path:'intake-harrison-2016/jas-d-15-0234.1.capture-20240729204602.html',bytes:1149174,sha256:'39d2e81b65416393fc7b171534485cc7832f51016a9641ec8e937945335fba34',record:RECORD},
];
// The selection as hashed read-only at registration; prepare refuses any other.
const PINNED={fileCount:2,totalBytes:3547344,treeSha256:'cae4f752553fa0705194319a369eb76ff8bd34e2633d06dc3d37087832b2a253'};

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
 const files=SOURCES.map(s=>({path:s.path,...hashStableRegularFile(resolve(RESEARCH,s.path)),source:resolve(RESEARCH,s.path)})).sort(byPath);
 const differing=SOURCES.filter(s=>{const f=files.find(x=>x.path===s.path);return f.byteLength!==s.bytes||f.sha256!==s.sha256;}).map(s=>s.path);
 const unexpected=[];
 for(const dir of [...new Set(SOURCES.map(s=>s.path.slice(0,s.path.indexOf('/'))))]){const names=SOURCES.filter(s=>s.path.startsWith(`${dir}/`)).map(s=>s.path.slice(dir.length+1));for(const n of readdirSync(resolve(RESEARCH,dir)).sort())if(!names.includes(n))unexpected.push(`${dir}/${n}`);}
 return {source:RESEARCH,differing,unexpected,selection:tree(files),files};
};
const admissible=s=>{
 assert.deepEqual(s.differing,[],`Sources differ from their tracked record: ${s.differing.join(', ')}`);
 assert.deepEqual(s.unexpected,[],`Unexpected files beside the sources: ${s.unexpected.join(', ')}`);
 assert.deepEqual(s.selection,PINNED,'Source selection differs from the registered one');
};
const privateManifestBytes=inventory=>Buffer.from(`${[
 {recordType:'header',format:PRIVATE_FORMAT,identity:IDENTITY,files:inventory.fileCount,bytes:inventory.totalBytes},
 ...inventory.files.map(f=>({recordType:'file',collection:IDENTITY,storageClass:'private-source',path:f.path,bytes:f.byteLength,sha256:f.sha256})),
].map(r=>JSON.stringify(r)).join('\n')}\n`,'utf8');

const mode=process.argv[2];
if(mode==='check'){
 const s=sourceSelection(),nas=detectNasMount();
 console.log(JSON.stringify({identity:IDENTITY,mode,source:RESEARCH,differingFromRecord:s.differing,unexpectedFiles:s.unexpected,files:s.files.map(f=>({path:f.path,byteLength:f.byteLength,sha256:f.sha256})),selection:s.selection,pinned:PINNED,matchesPinned:isDeepStrictEqual(s.selection,PINNED),operationDir:{path:OP,exists:existsSync(OP)},freshRestore:{path:DEST,exists:existsSync(DEST)},nas:nas===null?null:{mount:nas,finalEnvelopeExists:existsSync(resolve(nas,`collections/${ID}/${VERSION}`))}},null,1));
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
 // Write-once NAS-private owner manifest beside payload/ (decision 0051); an existing file must be byte-identical.
 const manifestBytes=privateManifestBytes(inventory),manifestPath=resolve(mount(),PRIVATE_MANIFEST);
 if(existsSync(manifestPath))assert(readFileSync(manifestPath).equals(manifestBytes),'A different private owner manifest already exists');
 else{const fd=openSync(manifestPath,'wx');try{writeFileSync(fd,manifestBytes);fsyncSync(fd);}finally{closeSync(fd);}}
 const written=readFileSync(manifestPath);assert(written.equals(manifestBytes),'Private owner manifest bytes differ after writing');
 const receiptPath=`docs/nas-assets/manifests/${ID}/${VERSION}-verification.json`;
 const c=catalog(),entry=selected(c);assert.equal(entry.state,'provisional');
 const active={...entry,state:'active',aggregate:{files:inventory.fileCount,bytes:inventory.totalBytes},ownerManifest:{storage:'nas-private',path:PRIVATE_MANIFEST,format:PRIVATE_FORMAT,bytes:written.length,sha256:hash(written),selector:{kind:'jsonl-field-equals',recordType:'file',field:'collection',equals:IDENTITY}},backup:{status:'verified',independentDomains:['hil-workstation-c'],receipts:[receiptPath]},restore:{...entry.restore,status:'tested'},verification:{status:'full-hash',at:publication.receipt.verifiedAt.slice(0,10),host:'HIL',receipt:publication.publicationReceiptPath,limits:[`Publication receipt SHA-256 ${publication.publicationReceiptSha256}.`,`Fresh restore receipt ${restoration.restoreReceiptPath} SHA-256 ${restoration.restoreReceiptSha256}.`,`Exact scope and verification: ${receiptPath}.`,'Workstation originals retained in the task worktree research/ intake folders and re-verified at registration; each copy also has its recorded Internet Archive origin. No off-site recovery or prune authorization.','The two copies of Harrison et al. 2016 the program read for its levitation-conditions correction.']},unresolved:[]};
 const next={...c,collections:c.collections.map(x=>x===entry?active:x)};parseNasAssetCatalogV1(JSON.stringify(next));writeJsonAtomic(catalogPath,next);
 mkdirSync(recordRoot,{recursive:true});writeJsonAtomic(resolve(recordRoot,`${VERSION}-publication-receipt.json`),publication.receipt);writeJsonAtomic(resolve(recordRoot,`${VERSION}-restore-receipt.json`),restoration.receipt);
 const receipt={identity:IDENTITY,verifiedAt:new Date().toISOString(),payload:brief(inventory),sourceRoot:RESEARCH,sourceRecords:[RECORD],publicationReceiptPath:publication.publicationReceiptPath,publicationReceiptSha256:publication.publicationReceiptSha256,restoreReceiptPath:restoration.restoreReceiptPath,restoreReceiptSha256:restoration.restoreReceiptSha256,freshRestore:DEST,manifest:{storage:'nas-private',path:PRIVATE_MANIFEST,bytes:written.length,sha256:hash(written)},allPayloadFilesRestored:true,originalsRetained:true,pruningAuthorized:false};
 writeJsonAtomic(resolve(ROOT,receiptPath),receipt);console.log(JSON.stringify(receipt));
}else throw Error('Use check, prepare, publish, restore or register');
