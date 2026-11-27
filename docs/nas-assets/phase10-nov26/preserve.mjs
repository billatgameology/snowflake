// Bounded application of ADR 0051 to the four owners in hil-phase10-nov26-preservation.md.
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { inventoryStableTree, parseNasAssetCatalogV1, writeJsonAtomic } from '../../../scripts/nas-asset-lib.ts';
import { publishCollectionFixture, restoreCollectionFixture } from '../../../scripts/nas-asset-transaction-lib.ts';
import { detectNasMount } from '../../../scripts/nas-root.ts';

const [identity, mode] = process.argv.slice(2);
const transfer = 'hil-transfer@2026-11-22';
const allowed = ['hil-growth-dynamics@2026-10-21-v1', 'hil-adventures@2026-11-12', 'hil-onset-followup@2026-11-13', transfer, 'hil-front-forecast@2026-11-26'];
if (!allowed.includes(identity)) throw Error('Unknown preservation collection');
const [id, version] = identity.split('@');
const root = resolve(import.meta.dirname, '../../..');
const op = resolve(root, 'out', `nas-save-${id}-${version}`);
const payload = resolve(op, 'payload');
const dest = resolve(root, 'out/restores', `${id}-${version}`);
const locator = `collections/${id}/${version}/payload`;
const base = `docs/nas-assets/manifests/${id}/${version}`;
const catalogPath = resolve(root, 'docs/nas-assets.json');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const local = name => read(resolve(op, name));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const rel = path => relative(root, path).replaceAll('\\', '/');
const assert = (value, message) => { if (!value) throw Error(message); };
const catalog = () => parseNasAssetCatalogV1(readFileSync(catalogPath, 'utf8'));
const collection = c => {
  const matching = c.collections.filter(x => x.assetId === id && x.version === version);
  assert(matching.length === 1, `Unregistered collection ${identity}`);
  return matching[0];
};
const mount = () => {
  const share = detectNasMount();
  assert(share, 'Marked NAS unavailable');
  return share;
};
const gist = inv => ({fileCount: inv.fileCount, totalBytes: inv.totalBytes, treeSha256: inv.treeSha256});
const sameInventory = (a, b) => assert(JSON.stringify(gist(a)) === JSON.stringify(gist(b)), 'Payload inventory mismatch');
function immutable(path, bytes) {
  if (existsSync(path)) {
    assert(readFileSync(path).equals(bytes), `Different bytes at ${path}`);
  } else {
    writeFileSync(path, bytes, {flag: 'wx'});
  }
}
const recordBytes = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const save = (name, value) => immutable(resolve(op, name), recordBytes(value));
const sourcesPath = resolve(root, base + '-sources.json');
const sources = read(sourcesPath);
const labels = sources.sources.map(source => source.label);
const names = labels.flatMap(label => [label + '-output.tar.gz', label + '-archive.json']).sort();

function verifyMemberReceipt(result, tree) {
  assert(result.identity === identity && result.archives.length === labels.length, 'Member receipt identity or group count');
  for (const label of labels) {
    const member = result.archives.find(g => g.label === label);
    const index = tree.files.find(f => f.path === label + '-archive.json');
    const archive = tree.files.find(f => f.path === label + '-output.tar.gz');
    assert(member?.allMembersMatch && member.memberIndexSha256 === index?.sha256 && member.archiveSha256 === archive?.sha256,
      `Unbound archive member verification for ${label}`);
  }
}

function verifiedShareReceipt(path, expectedDigest) {
  const bytes = readFileSync(resolve(mount(), path));
  assert(hash(bytes) === expectedDigest, `Changed transaction receipt ${path}`);
  const receipt = JSON.parse(bytes.toString('utf8'));
  assert(receipt.identity === identity && receipt.locator === locator, 'Receipt identity mismatch');
  return {bytes, receipt};
}

function lifecycleLogs() {
  const logs = [];
  for (const name of readdirSync(op).filter(n => /^\d{8}T\d{12}Z-.+\.json$/.test(n)).sort()) {
    const record = local(name);
    assert(record.identity === identity && hash(readFileSync(resolve(root, record.log))) === record.logSha256, 'Changed lifecycle log');
    logs.push(record);
  }
  return logs;
}

function register() {
  const published = local('publication.json'), restored = local('restore.json');
  const inventory = local('payload-inventory.json');
  const members = local('restored-members.json');
  assert(resolve(members.restoredPayload) === dest, 'Unexpected restored member source');
  verifyMemberReceipt(members, inventory);
  const a = verifiedShareReceipt(published.publicationReceiptPath, published.publicationReceiptSha256);
  const b = verifiedShareReceipt(restored.restoreReceiptPath, restored.restoreReceiptSha256);
  assert(b.receipt.publicationReceiptSha256 === published.publicationReceiptSha256, 'Restore does not bind publication');
  sameInventory(inventory, a.receipt.source);
  sameInventory(inventory, a.receipt.final);
  sameInventory(inventory, b.receipt.restored);
  sameInventory(inventory, inventoryStableTree(payload));
  const owner = {format: 'snowflake-nas-ledger-v1', collection: identity, locator, treeSha256: inventory.treeSha256,
    files: inventory.files.map(f => ({path: locator + '/' + f.path, bytes: f.byteLength, sha256: f.sha256}))};
  const ownerBytes = recordBytes(owner);
  const ownerPath = base + '.json';
  immutable(resolve(root, ownerPath), ownerBytes);
  immutable(resolve(root, base + '-publication-receipt.json'), a.bytes);
  immutable(resolve(root, base + '-restore-receipt.json'), b.bytes);
  const verificationPath = base + '-verification.json';
  const verification = {identity, sourceRecord: rel(sourcesPath), sourceRecordSha256: hash(readFileSync(sourcesPath)),
    payload: gist(inventory), ownerManifest: {path: ownerPath, bytes: ownerBytes.length, sha256: hash(ownerBytes)},
    publication: {at: a.receipt.verifiedAt, path: published.publicationReceiptPath, sha256: published.publicationReceiptSha256},
    restore: {at: b.receipt.verifiedAt, path: restored.restoreReceiptPath, sha256: restored.restoreReceiptSha256},
    memberVerification: members, independentWorkstationDomain: {id: 'hil-workstation-c', verifiedArchivePayload: rel(payload),
      allOriginalSourcesRetained: true, lastCopyPruningAuthorized: false},
    limits: ['Fresh recovery and member hashes confirm the saved bytes. They confer no scientific validation or authority to resume active fine rows.',
      'Windows SMB storage was verified by reopen and hash. The workstation and NAS are separate domains at the same site.']};
  immutable(resolve(root, verificationPath), recordBytes(verification));
  const lock = catalogPath + '.hil-publication.lock';
  const fd = openSync(lock, 'wx');
  try {
    const latest = catalog(), entry = collection(latest);
    const active = {...entry, state: 'active', aggregate: {files: inventory.fileCount, bytes: inventory.totalBytes},
      ownerManifest: {storage: 'tracked', path: ownerPath, format: owner.format, bytes: ownerBytes.length,
        sha256: hash(ownerBytes), selector: {kind: 'path-prefixes', include: [locator], exclude: []}},
      restore: {...entry.restore, status: 'tested'}, verification: {status: 'full-hash', at: a.receipt.verifiedAt.slice(0,10),
        host: 'HIL', receipt: published.publicationReceiptPath, limits: [`Verification record ${verificationPath}.`,
          `Publication SHA-256 ${published.publicationReceiptSha256}. Restore SHA-256 ${restored.restoreReceiptSha256}.`]},
      backup: {status: 'verified', independentDomains: ['hil-workstation-c'], receipts: [verificationPath]}, unresolved: []};
    if (entry.state === 'provisional') {
      const next = {...latest, collections: latest.collections.map(x => x === entry ? active : x)};
      parseNasAssetCatalogV1(JSON.stringify(next));
      writeJsonAtomic(catalogPath, next);
    } else {
      assert(entry.state === 'active' && JSON.stringify(entry) === JSON.stringify(active), 'Changed active registration');
    }
  } finally { closeSync(fd); unlinkSync(lock); }
  save('registration.json', {identity, ownerPath, ownerManifestSha256: hash(ownerBytes), verificationPath, ...gist(inventory)});
}

if (mode === 'prepare') {
  assert(collection(catalog()).state === 'provisional', 'Collection already active');
  assert(JSON.stringify(readdirSync(payload).sort()) === JSON.stringify(names), 'Unexpected prepared payload membership');
  const inventory = inventoryStableTree(payload);
  if (identity !== transfer) verifyMemberReceipt(local('staged-members.json'), inventory);
  else assert(existsSync(resolve(root, base + '-terminal-files.json')), 'Terminal science freeze missing');
  save('payload-inventory.json', inventory);
  console.log(JSON.stringify(gist(inventory)));
} else if (mode === 'publish') {
  const c = catalog(), selected = collection(c);
  assert(selected.state === 'provisional', 'Only provisional owners can publish');
  const expected = local('payload-inventory.json');
  sameInventory(expected, inventoryStableTree(payload));
  const result = publishCollectionFixture({shareRoot: mount(), sourceRoot: payload, collection: selected,
    catalogueCollections: c.collections, transactionId: `${id}-${version}-publish`});
  sameInventory(expected, result.receipt.final);
  save('publication.json', result);
  console.log(result.publicationReceiptPath, result.receipt.verifiedAt);
} else if (mode === 'restore') {
  const published = local('publication.json');
  mkdirSync(dirname(dest), {recursive: true});
  const result = restoreCollectionFixture({shareRoot: mount(), destinationPath: dest, collection: collection(catalog()),
    publicationReceiptPath: published.publicationReceiptPath, transactionId: `${id}-${version}-restore`});
  sameInventory(local('payload-inventory.json'), result.receipt.restored);
  save('restore.json', result);
  console.log(result.restoreReceiptPath, result.receipt.verifiedAt);
} else if (mode === 'register') {
  register();
  console.log(JSON.stringify(local('registration.json')));
} else if (mode === 'seal') {
  const history = lifecycleLogs();
  const steps = identity === transfer ? ['freeze-review', 'pack'] : ['check-staged'];
  for (const required of [...steps, 'prepare','publish','restore','verify-restored','register','full-catalogue','catalogue-restored']) {
    assert(history.some(r => r.action === required && r.exitCode === 0), `Missing successful logged ${required}`);
  }
  const record = {identity, operations: history, recipesAtExecution: 'Per-command digests bind the implementation used.',
    disposition: 'Published, freshly restored and independently verified against all archive members and the registered catalogue.'};
  immutable(resolve(root, base + '-operations.json'), recordBytes(record));
  console.log(base + '-operations.json');
} else {
  throw Error('Use prepare, publish, restore, register or seal');
}
