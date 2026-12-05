// One shared, procedurally generated stadium model used by the construction time machine,
// the finished aerial orbit and the eye-level walkthrough.

import * as THREE from 'three';
import type { BudgetId, GroupId, WorkState } from '../domain/types';
import { Collector, type GroupHandle } from './geometry/builder';
import { globalUniforms, BUDGET_INDEX, material, MATS } from './geometry/materials';
import { buildAccess, buildContext, buildExisting, buildFence, buildGrading, buildLandscape, buildTrees, buildUtilities } from './geometry/site';
import { buildRails, buildSeats, buildStandEnvelope, buildStands, type SeatMeshes } from './geometry/stands';
import { buildBuildingFrames, buildDoorTrim, buildRoofs, buildSlabs, buildWalls } from './geometry/buildings';
import { buildInteriors, buildMEPRough } from './geometry/interiors';
import { buildCommissioning, buildExpansionReserve, buildField, buildLightTowers, buildPlaza, buildScoreboard, buildWorkLimitLine, scoreboardOnTexture } from './geometry/fieldTech';
import { blankets, crane, enclosures, excavator, materialStack, snowPiles, stockpiles, truck, workerFigure } from './geometry/equipment';
import { makePrecipitation } from './geometry/weatherFx';
import { ALL_GROUPS } from '../domain/schedule';
import { LIGHT_TOWERS, WORK_LIMITS } from './layout';

export interface TaskActivity {
  id: string;
  simulated: number;
  state: WorkState;
  started: boolean;
}

export interface SceneState {
  groups: Record<GroupId, number>;
  tasks: TaskActivity[];
  month: number; // 1-12
  snowDepthIn: number;
  snowfallIn: number;
  rainIn: number;
  tMeanF: number;
  showPrecip: boolean;
  snowCover: boolean;
  preview: boolean;
  coordination: boolean;
  roofCutaway: boolean;
  highlightBudget: BudgetId | null;
  expansion: boolean;
  context: boolean;
  workLimits: boolean;
  equipment: boolean;
  instant: boolean;
}

const SEASON_CANOPY = ['#6b5f52', '#6b5f52', '#71665a', '#8fae5c', '#5f8f3f', '#4a7a36', '#467333', '#4a7234', '#5b7a35', '#b8792e', '#8a5a33', '#6b5f52'];
const SEASON_GRASS = ['#8a8763', '#8a8763', '#86885f', '#7d9a52', '#6f9a4a', '#6a9247', '#6c8f45', '#718d46', '#768e4a', '#83894d', '#8a8758', '#8a8763'];

export class StadiumModel {
  readonly root = new THREE.Group();
  readonly groups: Map<string, GroupHandle>;
  private seats: SeatMeshes;
  private current = Object.fromEntries(ALL_GROUPS.map((g) => [g, 0])) as Record<GroupId, number>;
  private target = Object.fromEntries(ALL_GROUPS.map((g) => [g, 0])) as Record<GroupId, number>;
  private state: SceneState | null = null;
  private trees: ReturnType<typeof buildTrees>;
  private eq: Record<string, THREE.Object3D> = {};
  private workers: THREE.Group[] = [];
  readonly snow: THREE.Points;
  readonly rain: THREE.LineSegments;
  readonly expansion: THREE.Group;
  readonly workLimits: THREE.LineSegments;
  private scoreboardScreen: THREE.Mesh;
  private scoreOn = scoreboardOnTexture();
  private scoreOff: THREE.Texture | null = null;
  private snowLevel = 0;
  private time = 0;

  constructor() {
    const c = new Collector();
    buildContext(c);
    buildExisting(c);
    buildFence(c);
    buildAccess(c);
    buildGrading(c);
    buildUtilities(c);
    buildStands(c);
    buildStandEnvelope(c);
    buildRails(c);
    buildSlabs(c);
    buildBuildingFrames(c);
    buildWalls(c);
    buildRoofs(c);
    buildDoorTrim(c);
    buildInteriors(c);
    buildMEPRough(c);
    buildField(c);
    this.scoreboardScreen = buildScoreboard(c);
    buildLightTowers(c);
    buildPlaza(c);
    buildLandscape(c);
    buildCommissioning(c);
    for (const g of ALL_GROUPS) c.handle(g);
    c.finalize();
    this.groups = c.groups as Map<string, GroupHandle>;
    this.root.add(c.root);
    this.root.name = 'StadiumModel';

    this.seats = buildSeats({ 'seating.west': c.handle('seating.west').uniforms, 'seating.east': c.handle('seating.east').uniforms });
    c.handle('seating.west').root.add(...this.seats.west);
    c.handle('seating.east').root.add(...this.seats.east);

    this.trees = buildTrees();
    this.root.add(this.trees.context, this.trees.onsite);

    this.eq.excavator = excavator();
    this.eq.dump = truck('dump');
    this.eq.mixer = truck('mixer');
    this.eq.plow = truck('plow');
    this.eq.crane = crane();
    this.eq.steelStack = materialStack('steel');
    this.eq.precastStack = materialStack('precast');
    this.eq.precastStack2 = materialStack('precast');
    this.eq.stockpiles = stockpiles();
    this.eq.snowPiles = snowPiles();
    this.eq.blankets = blankets();
    this.eq.enclosures = enclosures();
    const eqRoot = new THREE.Group();
    eqRoot.name = 'equipment';
    Object.values(this.eq).forEach((o) => {
      o.visible = false;
      eqRoot.add(o);
    });
    for (let i = 0; i < 10; i++) {
      const w = workerFigure();
      w.visible = false;
      this.workers.push(w);
      eqRoot.add(w);
    }
    this.root.add(eqRoot);

    this.snow = makePrecipitation('snow', 9000) as THREE.Points;
    this.rain = makePrecipitation('rain', 5000) as THREE.LineSegments;
    this.snow.visible = false;
    this.rain.visible = false;
    this.root.add(this.snow, this.rain);

    this.expansion = buildExpansionReserve();
    this.expansion.visible = false;
    this.workLimits = buildWorkLimitLine(WORK_LIMITS);
    this.root.add(this.expansion, this.workLimits);
  }

  /** World-space bounds of a group (for camera framing). */
  bounds(group: GroupId): THREE.Box3 {
    return this.groups.get(group)?.bounds.clone() ?? new THREE.Box3(new THREE.Vector3(-60, 0, -60), new THREE.Vector3(60, 10, 60));
  }

  setState(s: SceneState) {
    this.state = s;
    for (const g of ALL_GROUPS) this.target[g] = s.groups[g] ?? 0;
    if (s.instant) for (const g of ALL_GROUPS) this.current[g] = this.target[g];
    // Budget highlight
    const hl = new Array<number>(10).fill(0);
    if (s.highlightBudget) hl[BUDGET_INDEX[s.highlightBudget]] = 1;
    globalUniforms.uHL.value = hl;
    globalUniforms.uDim.value = s.coordination ? 1 : 0;
    // Seasonal colors
    const m = s.month - 1;
    const bare = m <= 2 || m === 11;
    for (const mat of this.trees.canopyMats) {
      mat.color.set(bare ? '#4f4338' : SEASON_CANOPY[m]);
      mat.wireframe = bare; // leafless crowns read as branch networks in winter
    }
    const grassCtx = this.groups.get('context') ? material('grass', 'context', this.groups.get('context')!.uniforms) : null;
    grassCtx?.color.set(SEASON_GRASS[m]);
    const grassLand = material('grass', 'landscape', this.groups.get('landscape')!.uniforms);
    grassLand.color.set(SEASON_GRASS[m]);
    const treeLand = material('tree', 'landscape', this.groups.get('landscape')!.uniforms);
    treeLand.color.set(bare ? '#4f4338' : SEASON_CANOPY[m]);
    treeLand.wireframe = bare;
    const ef = material('existingField', 'site.existing', this.groups.get('site.existing')!.uniforms);
    ef.color.set(m <= 2 || m === 11 ? '#8f9064' : MATS.existingField.color);
    this.applyVisibility();
  }

  private act(id: string): 'working' | 'held' | 'none' {
    const t = this.state?.tasks.find((x) => x.id === id);
    if (!t || !t.started || t.simulated >= 1) return 'none';
    if (t.state === 'held') return 'held';
    if (t.state === 'normal' || t.state === 'modified') return 'working';
    return 'none';
  }

  private prog(id: string): number {
    return this.state?.tasks.find((x) => x.id === id)?.simulated ?? 0;
  }

  private applyVisibility() {
    const s = this.state!;
    const g = (id: GroupId) => this.groups.get(id)!;
    g('site.fence').root.visible = this.target['site.fence'] > 0 && this.target.landscape < 0.98;
    g('site.access').root.visible = this.target['site.access'] > 0 && this.target.landscape < 0.98;
    g('site.grading').root.visible = this.target['site.grading'] > 0 && this.target.landscape < 0.999;
    // Trenches are open only while drainage or underground utilities are being installed.
    const trenchOpen = ['drainage', 'utilities'].some((id) => {
      const t = s.tasks.find((x) => x.id === id);
      return !!t && t.started && t.simulated < 1;
    });
    g('site.utilities').root.visible = trenchOpen || (s.coordination && this.target['site.utilities'] > 0);
    g('mep.rough').root.visible = this.target['mep.rough'] > 0 && (this.target['interior.finishes'] < 0.95 || s.coordination);
    g('field.base').root.visible = this.target['field.base'] > 0 && this.target['field.turf'] < 1;
    // Footings are encased below finished floors once interiors begin.
    g('foundation.footings').root.visible = this.target['foundation.footings'] > 0 && this.target['interior.finishes'] < 0.05;
    this.groups.get('context')!.root.visible = true;
    this.trees.context.visible = s.context;
    this.trees.onsite.visible = this.target['site.existing'] < 0.5;
    this.expansion.visible = s.expansion;
    this.workLimits.visible = s.workLimits && this.target.landscape < 0.98;
    // Roof cutaway & coordination: hide roofs/ceilings so interiors read from above
    const cut = s.roofCutaway || s.coordination;
    g('envelope.roof').root.visible = !cut;
    g('interior.finishes').root.children.forEach((o) => {
      if (o.name.endsWith(':ceiling') || o.name.endsWith(':ceilingLight')) o.visible = !cut;
    });
    for (const id of ALL_GROUPS) g(id).ghost.visible = s.preview && id !== 'site.existing';
    // Lighting & scoreboard once commissioned
    const lit = this.target.commissioning >= 0.5;
    const lamp = material('lamp', 'technology.lighting', g('technology.lighting').uniforms);
    lamp.emissiveIntensity = lit ? 1.6 : 0.15;
    const lampL = material('lamp', 'landscape', g('landscape').uniforms);
    lampL.emissiveIntensity = lit ? 1.2 : 0.1;
    const scr = this.scoreboardScreen.material as THREE.MeshStandardMaterial;
    if (!this.scoreOff) this.scoreOff = scr.map;
    const want = lit ? this.scoreOn : this.scoreOff;
    if (scr.map !== want) {
      scr.map = want;
      scr.emissiveMap = want;
      scr.emissiveIntensity = lit ? 0.85 : 0.15;
      scr.needsUpdate = true;
    }
    this.placeEquipment();
  }

  private placeEquipment() {
    const s = this.state!;
    for (const o of Object.values(this.eq)) o.visible = false;
    this.workers.forEach((w) => (w.visible = false));
    if (!s.equipment) return;
    const working: THREE.Vector3[] = [];
    const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
    // Earthwork
    const earth = (['clearing', 'grading', 'drainage', 'utilities', 'fieldBase'] as const).find((id) => this.act(id) !== 'none');
    if (earth) {
      const ex = this.eq.excavator;
      const p = this.prog(earth);
      ex.visible = true;
      const pos =
        earth === 'clearing' ? new THREE.Vector3(lerp(-78, 62, p), 0, -36) :
        earth === 'grading' ? new THREE.Vector3(lerp(-72, 60, p), 0, 14) :
        earth === 'drainage' ? new THREE.Vector3(6, 0, lerp(-50, 54, p)) :
        earth === 'utilities' ? new THREE.Vector3(lerp(-50, 54, p), 0, -34) :
        new THREE.Vector3(lerp(-28, 28, p), 0, -20);
      ex.position.copy(pos);
      ex.rotation.y = earth === 'drainage' ? Math.PI / 2 : 0;
      const held = this.act(earth) === 'held';
      (ex.userData.boom as THREE.Object3D).rotation.z = held ? -0.35 : 0.25;
      (ex.userData.stick as THREE.Object3D).rotation.z = held ? 0.3 : -0.2;
      ex.userData.anim = !held;
      if (!held) {
        working.push(pos);
        if (earth === 'grading' || earth === 'clearing') {
          this.eq.dump.visible = true;
          this.eq.dump.position.set(pos.x + 9, 0, pos.z + 7);
          this.eq.dump.rotation.y = Math.PI;
        }
      }
    }
    this.eq.stockpiles.visible = this.target['site.grading'] > 0.05 && this.target['field.base'] < 0.5;
    // Concrete
    const conc = (['footings', 'slabs'] as const).find((id) => this.act(id) !== 'none');
    if (conc) {
      const st = this.state!.tasks.find((t) => t.id === conc)!;
      const p = this.prog(conc);
      if (this.act(conc) === 'working') {
        const mx = this.eq.mixer;
        mx.visible = true;
        mx.position.set(p < 0.5 ? -34 : 34, 0, lerp(-24, 24, (p * 2) % 1));
        mx.rotation.y = Math.PI / 2;
        working.push(mx.position.clone());
      }
      if (s.tMeanF < 40 || st.state === 'held') this.eq.blankets.visible = true;
    }
    // Lifting
    const lift = (['steel', 'risers', 'roof', 'lighting'] as const).find((id) => this.act(id) !== 'none');
    if (lift) {
      const cr = this.eq.crane;
      const p = this.prog(lift);
      cr.visible = true;
      const held = this.act(lift) === 'held';
      const boom = cr.userData.boom as THREE.Object3D;
      const turret = cr.userData.turret as THREE.Object3D;
      if (lift === 'steel' || lift === 'risers') {
        const side = p < 0.5 ? -1 : 1;
        cr.position.set(side * 30, 0, lerp(-24, 24, (p * 2) % 1));
        cr.rotation.y = 0;
        turret.rotation.y = side < 0 ? Math.PI : 0;
      } else if (lift === 'roof') {
        cr.position.set(-84, 0, lerp(-30, 20, p));
        cr.rotation.y = 0;
        turret.rotation.y = 0;
      } else {
        const [tx, tz] = LIGHT_TOWERS[Math.min(3, Math.floor(p * 4))];
        cr.position.set(tx * 0.72, 0, tz * 0.8);
        cr.rotation.y = 0;
        turret.rotation.y = Math.atan2(-(tz - tz * 0.8), tx - tx * 0.72);
      }
      boom.rotation.z = held ? 0.08 : 0.85;
      (cr.userData.line as THREE.Object3D).visible = !held;
      (cr.userData.hook as THREE.Object3D).visible = !held;
      if (!held) working.push(cr.position.clone());
    }
    const steelActive = this.prog('steelfab') > 0.3 && this.prog('steel') < 1;
    this.eq.steelStack.visible = steelActive;
    this.eq.steelStack.position.set(70, 0, -72);
    const precastActive = this.prog('risers') > 0 && this.prog('risers') < 1;
    this.eq.precastStack.visible = precastActive;
    this.eq.precastStack.position.set(58, 0, -66);
    this.eq.precastStack2.visible = precastActive;
    this.eq.precastStack2.position.set(80, 0, -66);
    // Winter protection: temporary enclosures before dry-in
    const interiorWinter = (this.act('mepRough') !== 'none' || this.act('partitions') !== 'none') && s.tMeanF < 42 && this.target['envelope.walls'] < 1;
    this.eq.enclosures.visible = interiorWinter;
    // Snow operations
    const construction = this.target['site.fence'] > 0 && this.target.landscape < 0.98;
    const snowy = s.snowCover && s.snowDepthIn >= 1;
    this.eq.plow.visible = construction && snowy;
    this.eq.snowPiles.visible = construction && s.snowCover && s.snowDepthIn >= 1.5;
    this.eq.plow.position.set(20, 0, -73);
    this.eq.plow.rotation.y = 0;
    // Exterior workers (fewer in storms)
    const crews = working.length ? Math.min(10, working.length * 3) : 0;
    for (let i = 0; i < crews; i++) {
      const base = working[i % working.length];
      const w = this.workers[i];
      w.visible = true;
      w.position.set(base.x + Math.cos(i * 2.1) * 6, 0, base.z + Math.sin(i * 1.7) * 6);
      w.rotation.y = i;
    }
  }

  tick(dt: number, camera: THREE.Camera, reducedMotion: boolean) {
    if (!this.state) return;
    this.time += dt;
    const k = reducedMotion || this.state.instant ? 1 : Math.min(1, dt * 3.5);
    for (const g of ALL_GROUPS) {
      const cur = this.current[g] + (this.target[g] - this.current[g]) * k;
      this.current[g] = Math.abs(cur - this.target[g]) < 1e-4 ? this.target[g] : cur;
      const h = this.groups.get(g)!;
      h.uniforms.uProgress.value = this.current[g];
      for (const l of h.loose) l.obj.visible = this.current[g] >= l.order - 1e-4 && this.current[g] > 0;
    }
    for (const side of ['west', 'east'] as const) {
      const p = this.current[side === 'west' ? 'seating.west' : 'seating.east'];
      this.seats[side].forEach((m) => {
        m.count = Math.round(p * (m.userData.total as number));
        m.visible = m.count > 0;
      });
    }
    // Snow cover eases in/out (visual)
    const s = this.state;
    const want = s.snowCover ? Math.min(1, s.snowDepthIn / 3) : 0;
    this.snowLevel += (want - this.snowLevel) * (reducedMotion ? 1 : Math.min(1, dt * 2));
    globalUniforms.uSnow.value = this.snowLevel;
    // Precipitation follows the camera target area
    const center = new THREE.Vector3();
    camera.getWorldPosition(center);
    const snowing = s.showPrecip && s.snowfallIn > 0;
    const raining = s.showPrecip && s.rainIn >= 0.05 && !snowing;
    this.snow.visible = snowing;
    this.rain.visible = raining;
    for (const fx of [this.snow, this.rain]) {
      const u = (fx.material as THREE.ShaderMaterial).uniforms;
      if (!reducedMotion) u.uTime.value = this.time;
      u.uCenter.value.set(center.x, 0, center.z);
    }
    (this.snow.material as THREE.ShaderMaterial).uniforms.uSpeed.value = s.snowfallIn >= 6 ? 3.6 : 2.2;
    (this.snow.material as THREE.ShaderMaterial).uniforms.uOpacity.value = s.snowfallIn >= 6 ? 1.0 : 0.75;
    // Equipment micro-animation
    if (!reducedMotion) {
      const ex = this.eq.excavator;
      if (ex.visible && ex.userData.anim) (ex.userData.upper as THREE.Object3D).rotation.y = Math.sin(this.time * 0.6) * 0.5;
      const drum = this.eq.mixer.userData.drum as THREE.Object3D | undefined;
      if (drum && this.eq.mixer.visible) drum.rotation.x += dt * 1.5;
      const turret = this.eq.crane.userData.turret as THREE.Object3D;
      if (this.eq.crane.visible && (this.eq.crane.userData.boom as THREE.Object3D).rotation.z > 0.5) turret.rotation.y += Math.sin(this.time * 0.25) * dt * 0.2;
    }
  }

  /** Approximate visual progress for tests/QA. */
  currentProgress(): Record<GroupId, number> {
    return { ...this.current };
  }

  dispose() {
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
  }
}
