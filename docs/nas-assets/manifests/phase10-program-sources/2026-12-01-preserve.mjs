// Preserve the research sources the Phase 10 two-month program downloaded as
// phase10-program-sources@2026-12-01 (private source: restricted third-party, private, not served).
// Bounded use of the existing NAS lifecycle (decisions 0051 and 0061), adapted from
// docs/nas-assets/manifests/warm-switch-recovery/2026-11-11-preserve.mjs; the private owner manifest
// follows phase10-source-intake@2026-08-21-v1 (runner/src/phase10-b-acquisition.ts). No source
// deletion, no archive layer. Plan and exact commands: docs/plans/phase10-program-preservation-dec01.md.
//
// Modes: check (read-only: hashes the selection against its tracked records and prints JSON; copies
// and writes nothing), prepare, publish, restore, register. Each copy step re-inventories its source
// before and after and refuses on any change. The file names below are already public in the tracked
// research records; the NAS-private owner manifest is written only on the NAS, and the tracked
// receipts carry aggregates only.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,copyFileSync,existsSync,readdirSync,openSync,writeFileSync,fsyncSync,closeSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {inventoryStableTree,hashStableRegularFile,parseNasAssetCatalogV1,writeJsonAtomic} from '../../../../scripts/nas-asset-lib.ts';
import {publishCollectionFixture,restoreCollectionFixture} from '../../../../scripts/nas-asset-transaction-lib.ts';
import {detectNasMount} from '../../../../scripts/nas-root.ts';

const ROOT=resolve(import.meta.dirname,'../../../..');
const WORKTREES='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees';
const TASK=`${WORKTREES}/phase10-two-month-kickoff-2a4432`;
const ID='phase10-program-sources',VERSION='2026-12-01',IDENTITY=`${ID}@${VERSION}`,LOCATOR=`collections/${ID}/${VERSION}/payload`;
const PRIVATE_MANIFEST=`collections/${ID}/${VERSION}/manifest.private.jsonl`,PRIVATE_FORMAT='snowflake-nas-private-owner-jsonl-v1';
const TXN=`${ID}-${VERSION.replaceAll('-','')}`;
const OP=resolve(TASK,`out/nas-save-${ID}-${VERSION}`),PAYLOAD=resolve(OP,'payload'),DEST=resolve(TASK,`out/restores/${ID}-${VERSION}`);
const recordRoot=resolve(ROOT,`docs/nas-assets/manifests/${ID}`),catalogPath=resolve(ROOT,'docs/nas-assets.json');

// The task worktree's ignored research/ folder. Bytes and SHA-256 are those the tracked records give.
const RESEARCH=resolve(TASK,'research');
const SOURCES=[
 {path:'0807.2616v1.pdf',bytes:499617,sha256:'438926a0623de8e66ff13f9173aa0c947a0de3c985ed98552cad68fff77b8a60',record:'research/0807.2616v1.md'},
 {path:'1509.08543v1.pdf',bytes:594562,sha256:'b142fdd5a9420ee59b54a45fb8b82a9486de85e1e94bc7453d5821a20fb88fec',record:'research/1509.08543v1.md'},
 {path:'1801.08202v1.pdf',bytes:1430801,sha256:'26032d0f5a532c54ff30af2bd97d2e1754bde91ab5fbe4b1cdcecfe3b8b89d46',record:'research/1801.08202v1.md'},
 {path:'libbrecht-2013-174806.pdf',bytes:2114760,sha256:'dec8b181606ee3271392ba0f375d014550816e08468e873eaac1df52895bf542',record:'research/libbrecht-2013-174806.md'},
 {path:'physics-0610038v3.pdf',bytes:895497,sha256:'a5c84e131f9d25729f729977f58361d62b5c938277f60f6bf66b9b0c45e8dea2',record:'research/westbrook-2008.md'},
 {path:'westbrook-2008-jas/inline-i1520-0469-65-1-206-e3.gif',bytes:1982,sha256:'b9b7d7f3d4bc845bac8e19b2c6ad8dc73ffaa4b7d37c2fc4a0beba444fd05c1b',record:'research/westbrook-2008.md'},
 {path:'westbrook-2008-jas/inline-i1520-0469-65-1-206-e4.gif',bytes:2200,sha256:'5ce453046083015a3ee924c72e189d39e8a6a853735b06b1a87a6b941053b934',record:'research/westbrook-2008.md'},
 {path:'westbrook-2008-jas/jas-full-text-wayback-20261018231418.html.gz',bytes:104435,sha256:'e964fefeac90deef971082070348a57b8d3b77f67df550e5cd057249d89eafd0',record:'research/westbrook-2008.md'},
];
// Excluded: identical bytes are already preserved in research-private-freeze@2026-08-11 (its private
// owner manifest row and the tracked media-inventory overlay row, path 1910.06389v2.pdf).
const DUPLICATE={path:'1910.06389v2.pdf',bytes:25611913,sha256:'f6cd58ab841f841bcc310d2f722459122f7850cda9681ae0c7d1877bf21ef471',heldBy:'research-private-freeze@2026-08-11'};
// The selection as hashed read-only at registration (2026-12-01); prepare refuses any other.
const PINNED={fileCount:8,totalBytes:5643854,treeSha256:'9f02388d411321c797329e0a93a17aceaebd1f57072bf1f0062e324436931f2d'};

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
 const jas=SOURCES.filter(s=>s.path.startsWith('westbrook-2008-jas/')).map(s=>s.path.slice('westbrook-2008-jas/'.length)).sort();
 const unexpected=readdirSync(resolve(RESEARCH,'westbrook-2008-jas')).sort().filter(n=>!jas.includes(n)).map(n=>`westbrook-2008-jas/${n}`);
 return {source:RESEARCH,differing,unexpected,selection:tree(files),files};
};
const admissible=s=>{
 assert.deepEqual(s.differing,[],`Sources differ from their tracked records: ${s.differing.join(', ')}`);
 assert.deepEqual(s.unexpected,[],`Unexpected files beside the journal-check sources: ${s.unexpected.join(', ')}`);
 assert.deepEqual(s.selection,PINNED,'Source selection differs from the registered one');
};
const privateManifestBytes=inventory=>Buffer.from(`${[
 {recordType:'header',format:PRIVATE_FORMAT,identity:IDENTITY,files:inventory.fileCount,bytes:inventory.totalBytes},
 ...inventory.files.map(f=>({recordType:'file',collection:IDENTITY,storageClass:'private-source',path:f.path,bytes:f.byteLength,sha256:f.sha256})),
].map(r=>JSON.stringify(r)).join('\n')}\n`,'utf8');

const mode=process.argv[2];
if(mode==='check'){
 const s=sourceSelection(),nas=detectNasMount(),local=hashStableRegularFile(resolve(RESEARCH,DUPLICATE.path));
 const row=read(resolve(ROOT,'research/media-inventory.json')).files.find(f=>f.path===DUPLICATE.path);
 console.log(JSON.stringify({identity:IDENTITY,mode,source:RESEARCH,differingFromRecords:s.differing,unexpectedFiles:s.unexpected,files:s.files.map(f=>({path:f.path,byteLength:f.byteLength,sha256:f.sha256})),selection:s.selection,pinned:PINNED,matchesPinned:isDeepStrictEqual(s.selection,PINNED),excludedDuplicate:{...DUPLICATE,local,localMatches:local.byteLength===DUPLICATE.bytes&&local.sha256===DUPLICATE.sha256,mediaInventoryRowMatches:row?.bytes===DUPLICATE.bytes&&row?.sha256===DUPLICATE.sha256},operationDir:{path:OP,exists:existsSync(OP)},freshRestore:{path:DEST,exists:existsSync(DEST)},nas:nas===null?null:{mount:nas,finalEnvelopeExists:existsSync(resolve(nas,`collections/${ID}/${VERSION}`))}},null,1));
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
 const active={...entry,state:'active',aggregate:{files:inventory.fileCount,bytes:inventory.totalBytes},ownerManifest:{storage:'nas-private',path:PRIVATE_MANIFEST,format:PRIVATE_FORMAT,bytes:written.length,sha256:hash(written),selector:{kind:'jsonl-field-equals',recordType:'file',field:'collection',equals:IDENTITY}},backup:{status:'verified',independentDomains:['hil-workstation-c'],receipts:[receiptPath]},restore:{...entry.restore,status:'tested'},verification:{status:'full-hash',at:publication.receipt.verifiedAt.slice(0,10),host:'HIL',receipt:publication.publicationReceiptPath,limits:[`Publication receipt SHA-256 ${publication.publicationReceiptSha256}.`,`Fresh restore receipt ${restoration.restoreReceiptPath} SHA-256 ${restoration.restoreReceiptSha256}.`,`Exact scope and verification: ${receiptPath}.`,'Workstation originals retained in the task worktree research/ folder and re-verified at registration; each source also has its recorded origin. No off-site recovery or prune authorization.','Sources the program downloaded and not already on the NAS; the monograph PDF is excluded because research-private-freeze@2026-08-11 holds identical bytes.']},unresolved:[]};
 const next={...c,collections:c.collections.map(x=>x===entry?active:x)};parseNasAssetCatalogV1(JSON.stringify(next));writeJsonAtomic(catalogPath,next);
 mkdirSync(recordRoot,{recursive:true});writeJsonAtomic(resolve(recordRoot,`${VERSION}-publication-receipt.json`),publication.receipt);writeJsonAtomic(resolve(recordRoot,`${VERSION}-restore-receipt.json`),restoration.receipt);
 const receipt={identity:IDENTITY,verifiedAt:new Date().toISOString(),payload:brief(inventory),sourceRoot:RESEARCH,sourceRecords:[...new Set(SOURCES.map(s=>s.record))],excluded:`${DUPLICATE.path}: identical bytes (${DUPLICATE.bytes} bytes, SHA-256 ${DUPLICATE.sha256}) in ${DUPLICATE.heldBy}`,publicationReceiptPath:publication.publicationReceiptPath,publicationReceiptSha256:publication.publicationReceiptSha256,restoreReceiptPath:restoration.restoreReceiptPath,restoreReceiptSha256:restoration.restoreReceiptSha256,freshRestore:DEST,manifest:{storage:'nas-private',path:PRIVATE_MANIFEST,bytes:written.length,sha256:hash(written)},allPayloadFilesRestored:true,originalsRetained:true,pruningAuthorized:false};
 writeJsonAtomic(resolve(ROOT,receiptPath),receipt);console.log(JSON.stringify(receipt));
}else throw Error('Use check, prepare, publish, restore or register');
