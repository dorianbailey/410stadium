// Illustrative work-status rules. Every threshold here is a DEMO-ONLY simulation parameter,
// not an OSHA/ACI requirement, lift limit, engineering decision or real safety criterion.
// A real superintendent, engineers and trade partners set task-specific thresholds.

import type { DayWeather, Environment, Sensitivity, TaskDayStatus } from './types';

const normal = (reason = 'Suitable conditions for this activity'): TaskDayStatus => ({ multiplier: 1, state: 'normal', reason });
const modified = (m: number, reason: string, mitigation: string): TaskDayStatus => ({ multiplier: m, state: 'modified', reason, mitigation });
const held = (reason: string, mitigation: string): TaskDayStatus => ({ multiplier: 0, state: 'held', reason, mitigation });

export function dayStatus(w: DayWeather, environment: Environment, sensitivity: Sensitivity): TaskDayStatus {
  switch (sensitivity) {
    case 'planning':
      return normal('Office, design and planning work continues');
    case 'interior':
      if (w.snowfallIn >= 8)
        return modified(0.8, 'Heavy snow slows site access and deliveries', 'Cleared access routes; materials staged inside the enclosed building ahead of storms');
      return normal('Weather-tight, heated work area');
    default:
      break;
  }
  if (environment === 'offsite') return normal('Offsite fabrication continues under shop conditions');
  if (environment === 'sheltered') {
    if (w.snowfallIn >= 6) return modified(0.6, 'Storm limits access to partially enclosed areas', 'Plowed access, temporary enclosures and heat');
    if (w.tMaxF < 25) return modified(0.75, 'Severe cold in partially enclosed spaces', 'Temporary enclosure and heat in protected zones');
    return normal('Protected work zone');
  }
  switch (sensitivity) {
    case 'earthwork':
      if (w.snowDepthIn >= 2) return held('Snow cover on exposed ground', 'Defer exposed grading; keep access plowed; resequence to protected work');
      if (w.tMaxF <= 32) return held('Frozen ground: exposed earthwork deferred', 'Protect subgrade from frost; resume after inspection');
      if (w.rainIn >= 0.5) return held('Saturated ground after heavy rain', 'Erosion controls maintained; inspect before restart');
      if (w.groundWet) return modified(0.6, 'Wet or thawing ground', 'Check substrate and drainage; protected haul routes');
      return normal();
    case 'concrete':
      if (w.snowfallIn >= 4) return held('Heavy snow: exposed placement paused', 'Maintain curing protection on placed concrete');
      if (w.tMaxF < 20) return held('Severe cold: placement paused', 'Keep insulated blankets/heat on recent pours');
      if (w.tMeanF < 40) return modified(0.7, 'Cold-weather concreting', 'Insulated blankets or heated enclosures as approved; verify strength before removing support');
      if (w.rainIn >= 0.5) return modified(0.6, 'Heavy rain', 'Cover fresh concrete; reschedule finishing');
      return normal('Placement with planned quality checks');
    case 'lifting':
      if (w.snowfallIn >= 2) return held('Snowfall and reduced visibility: exposed lifts paused', 'Continue offsite assembly; resume after safety clearance');
      if (w.tMaxF < 25) return modified(0.6, 'Ice risk on steel surfaces', 'Clear and inspect members; slower pace');
      if (w.snowDepthIn >= 4) return modified(0.7, 'Snow on decks and laydown areas', 'Clear decks and crane pad before lifts');
      if (w.rainIn >= 0.5) return modified(0.6, 'Heavy rain and slippery surfaces', 'Evaluate footing and visibility');
      return normal('Lifts proceed under the approved lift plan');
    case 'roof':
      if (w.snowfallIn > 0 || w.rainIn >= 0.1) return held('Precipitation: roofing paused', 'Temporary covers on open roof areas');
      if (w.snowDepthIn >= 1) return held('Snow on deck must be cleared first', 'Clear and dry deck before resuming');
      if (w.tMaxF < 40) return modified(0.7, 'Cold-weather roofing', 'Materials and procedures suited to low temperatures');
      return normal();
    case 'turf':
      if (w.snowDepthIn > 0 || w.tMaxF < 45) return held('Too cold or snow-covered for turf installation', 'Install turf in the spring/summer window');
      if (w.rainIn >= 0.25) return held('Rain: turf seaming paused', 'Protect base and drainage');
      if (w.groundWet) return modified(0.6, 'Wet base', 'Verify base drainage before rolling out turf');
      return normal();
    case 'exterior':
      if (w.snowfallIn >= 2 || w.snowDepthIn >= 4) return held('Snow on exposed work areas', 'Clear stands and walkways; resequence to interior work');
      if (w.tMaxF < 32) return modified(0.7, 'Cold exposed work', 'Shorter exposure, warm-up breaks per cold-stress planning');
      if (w.rainIn >= 0.5) return modified(0.6, 'Heavy rain', 'Weather covers for installed components');
      return normal();
  }
  return normal();
}

export const idleStatus: TaskDayStatus = { multiplier: 0, state: 'idle', reason: 'Weekend (five-day workweek assumption)' };
