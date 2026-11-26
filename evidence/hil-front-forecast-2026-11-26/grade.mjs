// Offline fw26 grading. Default: read out/hil-front-forecast-nov26 and print JSON to stdout.
// --campaign DIR changes the campaign root. --controls FILE maps historical row IDs to row directories.
// --check-anchors DIRECTORY checks both registered historical age-8 cases in their owner's rows/ directory.
// Redirect stdout to a new analysis file outside the campaign. No command writes to a scientific row.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { decodeDiscoveryResumeCheckpoint, hexSeedSites, takeDecodedDiscoveryResumeCheckpoint } from '@vcc/core';
import { bracketCavityTime } from '../../runner/src/post-phase10-cavity-analysis.ts';
import { measureCavityGeometry } from '../../runner/src/post-phase10-cavity-geometry.ts';
import { scoreFrontPair } from '../../runner/src/hil-front-forecast-score.ts';

const here = import.meta.dirname, repo = resolve(here, '../..');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
const roster = json(resolve(here, 'registered-roster.json')).rows;
const registration = json(resolve(here, 'registered-comparisons.json'));
const historical = json(resolve(here, 'historical-inputs.json')).controls;
const groups = registration.historicalReference.candidateSiteGroups;
const ordered = ids => [...ids].sort((a, b) => a - b);
function sameSet(a,b) {
  if (a.length!==b.length) return false;
  const left=ordered(a),right=ordered(b);
  return left.every((v,i)=>v===right[i]);
}
function groupOf(sites) {
  return Object.keys(groups).find(k => sameSet(sites, groups[k])) ?? 'other-or-mixed';
}
function readBound(path, ref, exact=false) {
  if (exact) assert.equal(statSync(path).size,ref.bytes,'historical input length changed: '+path);
  assert(Number.isSafeInteger(ref.bytes) && ref.bytes >= 0, 'bad bound byte length');
  const bytes = Buffer.alloc(ref.bytes), fd = openSync(path, 'r');
  try {
    for (let i = 0; i < bytes.length;) {
      const n = readSync(fd, bytes, i, bytes.length - i, i);
      assert(n > 0, 'bound input truncated: ' + path);
      i += n;
    }
  } finally { closeSync(fd); }
  assert.equal(digest(bytes), ref.sha256, 'bound input changed: ' + path);
  return bytes;
}
function committed(dir, row) {
  const ptr = resolve(dir, 'resume/latest.json');
  if (!existsSync(ptr)) return null;
  // A rolling generation may be retired between reading the pointer and opening its manifest.
  for (let n = 0; n < 3; n++) {
    const ref = json(ptr).current;
    try {
      const raw = readFileSync(resolve(dir, 'resume', ref.directory, 'manifest.json'));
      assert.equal(digest(raw), ref.manifestSha256);
      const manifest = JSON.parse(raw);
      assert.deepEqual(manifest.binding.row, row);
      return { manifest, manifestSha256: ref.manifestSha256, bytes: readBound(resolve(dir, 'events.jsonl'), manifest.eventPrefix) };
    } catch (error) {
      if (error.code !== 'ENOENT' || json(ptr).current.manifestSha256 === ref.manifestSha256 || n === 2) throw error;
    }
  }
}
function frames(bytes, row) {
  assert(!bytes.length || bytes.at(-1) === 10, 'partial event at committed boundary');
  const dims = { nx:row.dimsN, ny:row.dimsN, nz:row.dimsN };
  const seed = hexSeedSites(dims,row.seedRadius,row.seedThickness);
  const states = [{cycle:0, simTimeSeconds:0, attachedCount:seed.length, extent:Math.max(row.seedThickness,2*row.seedRadius+1), added:[]}];
  for (const line of bytes.toString('utf8').trimEnd().split('\n')) {
    if (!line) continue;
    const e = JSON.parse(line), last = states.at(-1);
    assert.equal(e.rowId,row.id); assert.equal(e.cycle, last.cycle+1);
    assert(e.simTimeSeconds >= last.simTimeSeconds);
    const added = e.attached.map(a=>a.index);
    assert.equal(e.attachedCount,last.attachedCount+added.length);
    states.push({cycle:e.cycle,simTimeSeconds:e.simTimeSeconds,attachedCount:e.attachedCount,extent:e.extent,added});
  }
  return {states,seed,dims};
}
function gradeNext(prediction, event, stage) {
  const truth = ordered(event.added), updates = event.cycle-stage;
  return { nextCycle:event.cycle, timeSeconds:event.simTimeSeconds, actualIndices:truth, actualGroup:groupOf(truth),
    actualAdditionalUpdates:updates, projectedIndices:prediction.indices, projectedAdditionalUpdates:prediction.additionalUpdates,
    exactSites:sameSet(prediction.indices,truth), exactUpdates:prediction.additionalUpdates===updates,
    predictedMinusActualUpdates:prediction.additionalUpdates-updates,
    highestFillExactSites:sameSet(prediction.highestFillIndices,truth), highestGainExactSites:sameSet(prediction.highestGainIndices,truth) };
}
function forecast(entry, dir, current, states, seed, terminal) {
  const stage = entry.forecastPauseAfterCycles;
  if (stage===null) return {scope:'not-applicable-pressure-arm'};
  if (current.manifest.tick<stage) return {scope:terminal?'ended-before-stage':'awaiting-stage',stage};
  const path=resolve(dir,'forecast/receipt.json');
  if (!existsSync(path)) {
    assert.equal(current.manifest.tick,stage,'continued past stage without issued forecast');
    return {scope:terminal?'ended-without-forecast':'awaiting-issue',stage};
  }
  const receiptBytes=readFileSync(path), {issuedAtUtc,report}=JSON.parse(receiptBytes);
  assert.equal(report.schema,'hil-front-forecast-v1'); assert.equal(report.stage,stage);
  assert.equal(report.rowId,entry.row.id); assert.equal(report.producer,current.manifest.binding.gitHead);
  assert.equal(report.eventPrefix.path,'events-through-stage.jsonl');
  assert(Number.isFinite(Date.parse(issuedAtUtc))); assert.deepEqual(report.states.map(s=>s.tick),[stage-1,stage]);
  const frozen=readFileSync(resolve(dir,'forecast/events-through-stage.jsonl'));
  assert.equal(frozen.length,report.eventPrefix.bytes); assert.equal(digest(frozen),report.eventPrefix.sha256);
  assert(frozen.equals(current.bytes.subarray(0,frozen.length)) && frozen.at(-1)===10);
  assert.equal(frozen.toString('utf8').trimEnd().split('\n').length,stage);
  for (const ref of report.states) {
    const raw=readFileSync(resolve(dir,ref.directory,'manifest.json')); assert.equal(digest(raw),ref.manifestSha256);
    const m=JSON.parse(raw); assert.deepEqual(m.binding.row,entry.row); assert.equal(m.binding.gitHead,report.producer);
    assert.equal(m.tick,ref.tick); assert.deepEqual(m.solver,ref.solver);
    assert.equal(digest(frozen.subarray(0,m.eventPrefix.bytes)),m.eventPrefix.sha256);
    if (m.tick===stage) assert.deepEqual(m.eventPrefix,{bytes:frozen.length,sha256:report.eventPrefix.sha256});
  }
  const cutoff=entry.row.experimentalBasalWidthHistory.cutoffSeconds;
  const mask=new Uint8Array(entry.row.dimsN**3); for (const i of seed) mask[i]=1;
  let switchHash=null; const order=[];
  for (const s of states.slice(1,stage+1)) {
    for (const i of s.added) mask[i]=1;
    if (!switchHash && s.simTimeSeconds>=cutoff) switchHash=digest(mask);
    else if (switchHash && s.added.length) order.push(ordered(s.added));
  }
  const reference=registration.historicalReference;
  const sameHistory=switchHash===reference.switchOccupiedSha256 && digest(mask)===reference.stageOccupiedSha256 &&
    order.length===reference.orderedNineNonemptyPostSwitchBatches.length &&
    order.every((v,i)=>sameSet(v,reference.orderedNineNonemptyPostSwitchBatches[i]));
  assert.equal(digest(mask),report.history.stageOccupancy);
  const scope=report.score.unavailable!==null?'unavailable':sameHistory?'primary-historical-order':'secondary-other-stage';
  assert.equal(scope,report.scope);
  const result={scope, stage, issuedAtUtc, receiptSha256:digest(receiptBytes), stagePrefix:report.eventPrefix,
    history:report.history.geometry, unavailable:report.score.unavailable, issued:report.score.prediction};
  assert.equal(report.score.prediction===null,scope==='unavailable');
  if (!report.score.prediction) return result;
  const next=states.slice(stage+1).find(s=>s.added.length);
  return {...result,status:next?'observed':terminal?'censored-at-terminal':'awaiting-next-attachment',
    score:next?gradeNext(report.score.prediction,next,stage):null};
}
function loadNew(entry, campaign) {
  const row=entry.row, dir=resolve(campaign,'rows',row.id), current=committed(dir,row);
  if (!current) {
    const exitPath=resolve(dir,'exit.json');
    if (!existsSync(exitPath)) return {row,status:'no-committed-generation'};
    const exit=json(exitPath);assert.equal(exit.rowId,row.id);
    return {row,status:'ended-without-committed-generation',stopReason:exit.error??'no-checkpoint',terminal:true};
  }
  const {states,seed,dims}=frames(current.bytes,row), last=states.at(-1), m=current.manifest;
  assert.equal(last.cycle,m.tick);
  let terminal=false, admitted=false, stopReason=m.runner.terminalStopReason;
  const exitPath=resolve(dir,'exit.json');
  if (existsSync(exitPath)) {
    const exit=json(exitPath), result=json(resolve(dir,'result.json'));
    assert.equal(exit.rowId,row.id);assert.equal(result.rowId,row.id);assert.equal(result.gitHead,m.binding.gitHead);
    assert(result.cycles>=last.cycle,'exit precedes sampled checkpoint');
    // The writer may reach its final checkpoint after this read sampled the prior generation.
    if (result.cycles===last.cycle) {
      assert.equal(result.extent,last.extent);assert.equal(result.simTimeSeconds,last.simTimeSeconds);
      terminal=true; stopReason=result.stopReason;
      admitted=stopReason==='size-target' && m.runner.terminalStopReason==='size-target' && result.admissible &&
        result.extent===row.targetExtent && !result.integrityErrors.length && exit.exitCode===0 && exit.signal===null;
    }
  }
  return {row,states,seed,dims,admitted,terminal,status:admitted?'size-target':terminal?'other-terminal':'live-committed-prefix',stopReason,
    source:{producer:m.binding.gitHead,manifestSha256:current.manifestSha256,eventPrefix:m.eventPrefix,tick:last.cycle,seconds:last.simTimeSeconds,extent:last.extent},
    local:forecast(entry,dir,current,states,seed,terminal)};
}
function loadControl(control,dir) {
  const bound = key => readBound(resolve(dir,key),control.files[key],true);
  const row=JSON.parse(bound('spec.json')).row, result=JSON.parse(bound('result.json')), exit=JSON.parse(bound('exit.json'));
  assert.equal(row.id,control.id);assert.equal(result.gitHead,control.producer);assert.equal(result.stopReason,'size-target');
  assert.equal(exit.exitCode,0);assert.equal(exit.signal,null);assert(result.admissible && !result.integrityErrors.length);
  const recording=frames(bound('events.jsonl'),row),end=recording.states.at(-1);
  assert.equal(end.cycle,result.cycles);assert.equal(end.extent,row.targetExtent);assert.equal(end.simTimeSeconds,result.simTimeSeconds);
  return {row,...recording,admitted:true,terminal:true,status:'historical-size-target',
    source:{producer:control.producer,eventPrefix:control.files['events.jsonl'],tick:end.cycle,seconds:end.simTimeSeconds,extent:end.extent}};
}
function readouts(rec, requested) {
  const {row,states,dims,seed}=rec,last=states.at(-1),cutoff=row.experimentalBasalWidthHistory.cutoffSeconds;
  const sw=states.find(s=>s.simTimeSeconds>=cutoff),when=sw?sw.simTimeSeconds+20:null;
  const brackets=new Map();
  for (const t of [...requested,...(when!==null && when<=last.simTimeSeconds?[when]:[])]) brackets.set(t,bracketCavityTime(states,t));
  const keep=new Set([last.cycle,sw?.cycle]);
  for (const b of brackets.values()) {keep.add(b.atOrBefore.cycle);if(b.nextEvent)keep.add(b.nextEvent.cycle);}
  const occupied=new Set(seed), snapshots=new Map(), halfHeight=(row.seedThickness-1)/2, center=Math.floor(row.dimsN/2);
  let top=halfHeight, bottom=-halfHeight, switchTop, switchBottom, originals=null, originalSeen=false;
  const alive=new Set(); let greatestAdvance=0;
  for (const s of states) {
    const axis=[];
    for(const i of s.added) {
      assert(!occupied.has(i));occupied.add(i);
      const z=Math.floor(i/(dims.nx*dims.ny))-center;
      if(i%(dims.nx*dims.ny)===center*dims.nx+center)axis.push(z);
      top=Math.max(top,z);bottom=Math.min(bottom,z);
    }
    if (originals) {
      // After lateral enclosure, attachment-only evolution can only remove its signed direct ray.
      for(const z of axis) for(const o of alive) if((o>0 && z>=o)||(o<0 && z<=o)) alive.delete(o);
      for(const o of alive) greatestAdvance=Math.max(greatestAdvance,(o>0?top-switchTop:switchBottom-bottom)*row.dxUm);
    }
    const checkingEarly=!originals && !originalSeen && s.added.length>0;
    if(!keep.has(s.cycle) && !checkingEarly)continue;
    const g=measureCavityGeometry(occupied,dims,row.dxUm);
    const open=g.layers.filter(l=>l.lateralVoid==='enclosed' && l.directAxialOpening[l.offset>0?'upper':'lower']).map(l=>l.offset);
    if (s.cycle===sw?.cycle) {
      originals=new Set(open); for(const o of open)alive.add(o);
      switchTop=top;switchBottom=bottom;
    }
    if (keep.has(s.cycle)) {
      const originalPlanes=open.filter(o=>originals?.has(o));
      if (originals) assert.deepEqual(originalPlanes,[...alive].sort((a,b)=>a-b));
      const depth=offsets=>offsets.reduce((v,o)=>Math.max(v,(o>0?top-o:o-bottom)*row.dxUm),0);
      snapshots.set(s.cycle,{cycle:s.cycle,simTimeSeconds:s.simTimeSeconds,extent:s.extent,attachedCount:s.attachedCount,
        originalPlanes:originals?originalPlanes:null,laterPlanes:originals?open.filter(o=>!originals.has(o)):null,
        originalDepthUm:originals?depth(originalPlanes):null,straightDepthUm:depth(open),originalMaxPostSwitchTipAdvanceUm:originals?greatestAdvance:null});
    }
    if(open.length && (!sw || s.cycle<=sw.cycle))originalSeen=true;
  }
  const unpack=b=>({requested:b.requestedTimeSeconds,atOrBefore:snapshots.get(b.atOrBefore.cycle),next:b.nextEvent?snapshots.get(b.nextEvent.cycle):null});
  const early=brackets.has(when)?unpack(brackets.get(when)):null, size=rec.admitted?snapshots.get(last.cycle):null;
  const fate=v=>v?.originalPlanes==null?null:v.originalPlanes.length>0;
  const verdict=size && early?[early.atOrBefore,early.next].filter(Boolean).map(v=>fate(v)===fate(size)):null;
  const result={actualSwitch:sw?snapshots.get(sw.cycle):null,everOpenThroughSwitch:sw?originalSeen:null,
    plus20:early,plus20Status:early?'observed':rec.terminal?'unavailable-at-terminal':'not-yet-observed',size,
    sizeClass:!size||!originals?null:originals.size===0?(originalSeen?'resealed-by-switch':'none-through-switch'):fate(size)?'original-survives':'all-originals-closed',
    plus20SizeAgreement:verdict,
    plus20SizeCountAgreement:verdict?[early.atOrBefore,early.next].filter(Boolean).map(v=>v.originalPlanes.length===size.originalPlanes.length):null,
    plus20SizeDepthAgreement:verdict?[early.atOrBefore,early.next].filter(Boolean).map(v=>v.originalDepthUm===size.originalDepthUm):null,
    plus20Prediction:verdict ? (verdict.every(Boolean)?'matches-all-available-brackets':verdict.some(Boolean)?'bracket-dependent':'miss') : 'unscored'};
  return {result,at:t=>unpack(brackets.get(t))};
}
function checkAnchors(root) {
  const results=[];
  for(const c of historical.filter(r=>r.id.startsWith('on13-'))) {
    const dir=resolve(root,c.id),rec=loadControl(c,dir),refs=c.labels['age-8'].states;
    const pair=refs.map(ref=>takeDecodedDiscoveryResumeCheckpoint(decodeDiscoveryResumeCheckpoint(readBound(resolve(dir,ref.solver),c.files[ref.solver],true))));
    const prediction=scoreFrontPair(...pair).prediction;
    const stage=pair[1].tick, e=rec.states.slice(stage+1).find(s=>s.added.length);
    const score=gradeNext(prediction,e,stage),short=c.id.endsWith('s4p25');
    assert.equal(score.actualGroup,short?'lateral24':'axial12');assert.equal(score.actualAdditionalUpdates,short?43:24);
    assert(score.exactSites && score.exactUpdates);
    assert.equal(gradeNext({...prediction,indices:[]},e,stage).exactSites,false);
    assert.equal(gradeNext({...prediction,indices:[]},e,stage).exactUpdates,true);
    assert.equal(gradeNext({...prediction,additionalUpdates:prediction.additionalUpdates+1},e,stage).exactSites,true);
    assert.equal(gradeNext({...prediction,additionalUpdates:prediction.additionalUpdates+1},e,stage).exactUpdates,false);
    const survival=readouts(rec,[]).result;
    assert.equal(survival.sizeClass,short?'all-originals-closed':'original-survives');
    assert(survival.plus20SizeAgreement.every(Boolean));
    results.push({id:c.id,stage,score,survival,independentWrongSitesAndTimingControls:'passed'});
  }
  assert.equal(results.length,2);return results;
}
function grade(campaign,overrides) {
  const records=new Map(roster.map(e=>[e.row.id,loadNew(e,campaign)]));
  const matched=registration.cohorts.filter(c=>/^(A-preparation-|A-timestep-|B-)/.test(c.id));
  const pressure=matched.filter(c=>c.id.startsWith('B-'));
  for (const c of historical.filter(c=>matched.some(p=>p.rowIds.includes(c.id)))) {
    const dir=overrides[c.id]??resolve(repo,c.rowDirectoryInOwnerCheckout);
    if(existsSync(resolve(dir,'events.jsonl'))) records.set(c.id,loadControl(c,dir));
  }
  const requested=new Map([...records.keys()].map(id=>[id,new Set()]));
  const comparisons=matched.map(c=>{
    const missing=c.rowIds.filter(id=>!records.get(id)?.admitted);
    if(missing.length)return {id:c.id,missing};
    const end=Math.min(...c.rowIds.map(id=>records.get(id).states.at(-1).simTimeSeconds));
    const times=[0,.25,.5,.75,1].map(f=>f*end);
    for(const id of c.rowIds) for(const t of times)requested.get(id).add(t);
    return {id:c.id,ids:c.rowIds,times};
  });
  const summaries=new Map();
  for(const [id,r] of records)if(r.states)summaries.set(id,readouts(r,requested.get(id)));
  for(const c of comparisons)if(c.ids) {
    c.members=c.ids.map(id=>({id,source:records.get(id).source,size:summaries.get(id).result.size,
      sizeClass:summaries.get(id).result.sizeClass,actualSwitch:summaries.get(id).result.actualSwitch,commonAge:c.times.map(t=>summaries.get(id).at(t))}));
  }
  const rows=roster.map(({row,block})=>{
    const r=records.get(row.id),s=summaries.get(row.id)?.result??null;
    const scored=r.local?.score, directional=r.local?.scope==='primary-historical-order' && ['axial12','lateral24'].includes(scored?.actualGroup);
    return {id:row.id,block,status:r.status,stopReason:r.stopReason??null,source:r.source??null,forecast:r.local??null,survival:s,
      historicalActualGroupAssociation:directional && s?.sizeClass ? {actualGroup:scored.actualGroup,
        expected:scored.actualGroup==='axial12'?'original-survives':'all-originals-closed',observed:s.sizeClass,
        agrees:s.sizeClass===(scored.actualGroup==='axial12'?'original-survives':'all-originals-closed')}:null};
  });
  const pressureControls=historical.filter(c=>pressure.some(p=>p.rowIds.includes(c.id))).map(c=>({
    id:c.id, source:records.get(c.id)?.source??null, survival:summaries.get(c.id)?.result??null,
  }));
  const conditions=rows.filter(r=>r.block==='B').map(r=>{
    const spec=records.get(r.id).row, p=spec.pressurePa;
    if(spec.cflFill!==.00625 || ![50662.5,101325].includes(p))return {id:r.id,prediction:'two-sided'};
    const expectation=p===50662.5?'original-survives':'all-originals-closed';
    return {id:r.id,expectation,observed:r.survival?.sizeClass??null,agrees:r.survival?.sizeClass?r.survival.sizeClass===expectation:null};
  });
  const eligible=rows.filter(r=>r.survival?.plus20SizeAgreement);
  const survivalCoverage={attempted:rows.length,eligible:eligible.length,
    agreementOnEveryAvailableBracket:eligible.filter(r=>r.survival.plus20SizeAgreement.every(Boolean)).length,
    disagreementIds:eligible.filter(r=>!r.survival.plus20SizeAgreement.every(Boolean)).map(r=>r.id),
    unscoredIds:rows.filter(r=>!r.survival?.plus20SizeAgreement).map(r=>r.id)};
  const scored=rows.filter(r=>r.forecast?.score);
  const counts=scope=>{
    const selected=scored.filter(r=>r.forecast.scope===scope);
    return {observed:selected.length,exactSites:selected.filter(r=>r.forecast.score.exactSites).length,
      exactUpdates:selected.filter(r=>r.forecast.score.exactUpdates).length,both:selected.filter(r=>r.forecast.score.exactSites&&r.forecast.score.exactUpdates).length,
      highestFillSites:selected.filter(r=>r.forecast.score.highestFillExactSites).length,highestGainSites:selected.filter(r=>r.forecast.score.highestGainExactSites).length};
  };
  return {schema:'hil-front-forecast-grading-v1',observedAtUtc:new Date().toISOString(),graderSha256:digest(readFileSync(import.meta.filename)),
    rosterRows:rows.length,survivalCoverage,forecastArmRows:rows.filter(r=>r.block==='A').length,primary:counts('primary-historical-order'),secondary:counts('secondary-other-stage'),rows,pressureControls,pressurePredictions:conditions,pressureComparisons:comparisons.filter(c=>c.id.startsWith('B-')),
    preparationAndTimestepComparisons:comparisons.filter(c=>c.id.startsWith('A-'))};
}
const opts=parseArgs({options:{campaign:{type:'string'},controls:{type:'string'},'check-anchors':{type:'string'}}}).values;
const result=opts['check-anchors']?checkAnchors(resolve(opts['check-anchors'])):
  grade(resolve(opts.campaign??resolve(repo,'out/hil-front-forecast-nov26')),opts.controls?json(resolve(opts.controls)):{});
console.log(JSON.stringify(result,null,2));

