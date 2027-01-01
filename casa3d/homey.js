// Homey adapter. Login happens on Homey's own page; only the client id/secret and Homey's token stay in this browser.
const LIB = 'https://cdn.athom.com/homey-api/3.21.3.js'; // Athom's licence: loaded from Athom, not copied here
const lib = () => new Promise((ok, no) => { if (self.AthomCloudAPI) return ok(); const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => no(new Error('Nu s-a încărcat biblioteca Homey. Verifică internetul.')); document.head.append(s); });
const plain = d => ({ id: d.id, name: d.name, driver: String(d.driverId || ''), class: d.virtualClass || d.class, realClass: d.class, zone: d.zone, available: d.available !== false, motiv: d.available === false && d.unavailableMessage ? String(d.unavailableMessage).slice(0, 160) : '', avert: d.warningMessage ? String(d.warningMessage).slice(0, 160) : '', poze: (d.images || []).filter(i => i.type === 'camera' && i.imageObj?.url).map(i => ({ titlu: i.title || '', url: i.imageObj.url })), video: (d.videos || []).filter(v => v.videoObj?.id).map(v => ({ id: v.videoObj.id, title: String(v.title || 'Video') })), cumulat: d.energyObj?.cumulative === true || d.energy?.cumulative === true, presiune: Object.entries(d.capabilitiesObj || {}).filter(([k, c]) => /^measure_/.test(k) && typeof c?.value === 'number' && /presiune|pressure/i.test(c?.title || '') && /bar/i.test(typeof c?.units === 'string' ? c.units : c?.units?.en || c?.units?.ro || '')).map(x => x[0])[0] || (typeof d.capabilitiesObj?.measure_pressure?.value === 'number' ? 'measure_pressure' : null), caps: Object.fromEntries(Object.entries(d.capabilitiesObj || {}).map(([k, c]) => [k, c?.value])), set: Object.fromEntries(Object.entries(d.capabilitiesObj || {}).filter(([, c]) => c?.setable === false).map(([k]) => [k, false])), titlu: Object.fromEntries(Object.entries(d.capabilitiesObj || {}).filter(([, c]) => typeof c?.title === 'string').map(([k, c]) => [k, c.title])), unit: Object.fromEntries(Object.entries(d.capabilitiesObj || {}).filter(([, c]) => typeof c?.units === 'string').map(([k, c]) => [k, c.units])), vaz: d.lastSeenAt ? +new Date(d.lastSeenAt) : d.lastSeenAt === null ? 0 : undefined, at: Object.fromEntries(Object.entries(d.capabilitiesObj || {}).map(([k, c]) => [k, c?.lastUpdated ? +new Date(c.lastUpdated) : 0])) });
export const DREPTURI = { 'homey.device.readonly': 'Citește dispozitivele', 'homey.device.control': 'Comandă dispozitivele', 'homey.zone.readonly': 'Citește zonele', 'homey.flow.readonly': 'Citește flow-urile', 'homey.flow.start': 'Pornește flow-uri', 'homey.logic.readonly': 'Citește variabilele', 'homey.notifications.readonly': 'Citește notificările', 'homey.insights.readonly': 'Citește istoricul valorilor', 'homey.geolocation.readonly': 'Citește vremea (nebulozitatea, pentru soare și nori)' };
export const cred = { get: () => { try { return { id: localStorage.c3d_cid || localStorage.p_cid || '', secret: localStorage.c3d_cs || localStorage.p_cs || '' } } catch { return { id: '', secret: '' } } }, set: (id, s) => { localStorage.c3d_cid = id; localStorage.c3d_cs = s } };
export const redirect = () => location.origin + location.pathname.replace(/index\.html$/, '');
const withTimeout = (p, ms, m) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(m)), ms))]);

export class Homey {
  #api() { const c = cred.get(); return new AthomCloudAPI({ clientId: c.id, clientSecret: c.secret, redirectUrl: redirect() }) }
  async login() { await lib(); location.href = this.#api().getLoginUrl({}) } // empty scopes = the client's own scopes
  async logout() { try { await lib(); await this.#api().logout() } catch { } }
  // returns null when a login is needed
  async connect() {
    if (!cred.get().id) return null;
    await lib(); const api = this.#api();
    if (api.hasAuthorizationCode()) { try { await api.authenticateWithAuthorizationCode() } finally { history.replaceState(null, '', location.pathname) } }
    else if (!await api.isLoggedIn()) return null;
    const user = await api.getAuthenticatedUser(), hubs = await user.getHomeys();
    if (!hubs.length) throw new Error('Contul nu vede niciun Homey.');
    this.h = await hubs[0].authenticate({ strategy: [HomeyAPI.DISCOVERY_STRATEGIES.CLOUD] });
    const z = await this.h.zones.getZones();
    this.zones = Object.fromEntries(Object.values(z).map(x => [x.id, { id: x.id, name: x.name, parent: x.parent }]));
    return { zones: this.zones, devices: await this.refresh() };
  }
  async refresh() { this.d = await withTimeout(this.h.devices.getDevices({ $cache: false }), 20000, 'Homey nu a răspuns în 20 s.'); return Object.values(this.d).map(plain) }
  // Subscribe before any command, otherwise the first event is missed.
  async listen(ids, cb) { let bad = 0; const todo = [...ids]; const work = async () => { for (let id; id = todo.pop();) { const d = this.d[id]; if (!d) continue; try { d.on('capability', e => e && cb(id, e.capabilityId, e.value)); d.on('update', () => { if (d.capabilitiesObj) this.onDevice?.(plain(d)) }); await withTimeout(d.connect(), 15000, 'abonare') } catch { bad++ } } }; await Promise.all(Array.from({ length: 8 }, work)); return bad }
  // History of one value from Homey Insights: [{t, v}]
  async istoric(id, cap, resolution) { const u = `homey:device:${id}`, r = await withTimeout(this.h.insights.getLogEntries({ uri: u, id: `${u}:${cap}`, resolution }), 20000, 'istoric'); return (Array.isArray(r) ? r : Object.values(r?.values || {})).map(e => ({ t: e.t, v: e.v })) }
  // The same history for „Grafice”: numbers with the gaps kept as null. Homey writes the power of a device under another name.
  async serie(id, cap, resolution) { const u = `homey:device:${id}`, cere = c => withTimeout(this.h.insights.getLogEntries({ uri: u, id: `${u}:${c}`, resolution }), 25000, 'istoric'); let r; try { r = await cere(cap) } catch (e) { if (cap !== 'measure_power') throw e; r = await cere('energy_power') } return (Array.isArray(r) ? r : Object.values(r?.values || {})).map(e => [+new Date(e.t), e.v ?? null]).filter(e => e[0]).sort((a, b) => a[0] - b[0]) }
  // what has a history at all: 'device|capability'
  async jurnale() { const L = Object.values(await withTimeout(this.h.insights.getLogs({ $cache: false }), 25000, 'istoric')); return new Set(L.map(l => /^homey:device:([^:]+):(.+)$/.exec(l.id)).filter(Boolean).map(m => `${m[1]}|${m[2] === 'energy_power' ? 'measure_power' : m[2]}`)) }
  // Variables of Homey Logic, with live changes. cb gets { id, name, value }.
  async variabile(cb) { const f = v => ({ id: v.id, name: v.name, value: v.value }), L = Object.values(await withTimeout(this.h.logic.getVariables({ $cache: false }), 15000, 'variabile')).map(f); if (!this.logica) { this.logica = 1; this.h.logic.on('variable.update', v => cb(f(v))); this.h.logic.connect().catch(() => { this.logica = 0 }) } return L }
  async flowuri() { const [a, b] = await Promise.all([this.h.flow.getFlows(), this.h.flow.getAdvancedFlows()]), f = t => v => ({ id: v.id, name: v.name, enabled: v.enabled, tip: t, porneste: v.triggerable !== false, cards: v.cards, trigger: v.trigger, conditions: v.conditions, actions: v.actions }); return [...Object.values(a).map(f('s')), ...Object.values(b).map(f('a'))].filter(x => x.enabled !== false) }
  async pornesteFlow(f) { await withTimeout(f.tip === 'a' ? this.h.flow.triggerAdvancedFlow({ id: f.id }) : this.h.flow.triggerFlow({ id: f.id }), 10000, 'Homey nu a răspuns.') }
  async cronologie() { return Object.values(await withTimeout(this.h.notifications.getNotifications({ $cache: false }), 20000, 'Homey nu a răspuns în 20 s.')).map(n => ({ t: +new Date(n.dateCreated), text: String(n.excerpt || '').replace(/\*\*/g, ''), sursa: n.ownerName || '' })) }
  // A picture from a camera. The address given by Homey opens without a key; if a Homey asks for one, the second try has it.
  async imagine(url) { const b = await this.h.baseUrl, u = `${b}${url}?t=${Date.now()}`, f = h => fetch(u, { cache: 'no-store', headers: h, signal: AbortSignal.timeout(20000) }); let r = await f().catch(x => { if (x.name === 'TimeoutError') throw x; return { status: 401 } }); if (r.status === 401 || r.status === 403) r = await f({ Authorization: `Bearer ${this.h.__token}`, 'X-Homey-ID': this.h.id }); if (!r.ok) throw Object.assign(new Error(`Homey nu a dat imaginea (${r.status}).`), { status: r.status }); return r.blob() }
  // Live video: our offer goes to Homey, its answer comes back, then the picture flows directly between the two.
  #vid(op, id, body) { return this.h.call({ method: 'post', path: `/api/manager/videos/video/${id}/${op}`, body }) }
  async video(id, offer) { const r = await withTimeout(this.#vid('offer', id, { offer }), 20000, 'Homey nu a răspuns la cererea video.'); if (!r?.answerSdp) throw new Error('Homey a răspuns fără video.'); return r }
  async videoViu(id, streamId) { await withTimeout(this.#vid('keep-alive', id, { streamId }), 8000, 'video') }
  // Homey's own weather for the place of the house: { state, temperature, humidity… }; null without the right for it
  async vremea() { if (this.h.hasScope && !this.h.hasScope('homey.geolocation.readonly')) return null; const w = await withTimeout(this.h.weather.getWeather(), 15000, 'vremea'); return w?.state ? { state: String(w.state) } : null }
  // The names of the action cards, for showing what a flow does. Read once, when somebody asks.
  async carduri() { return this.k ??= new Map(Object.values(await withTimeout(this.h.flow.getFlowCardActions(), 25000, 'carduri')).map(c => [c.id, { t: c.title, f: c.titleFormatted }])) }
  async citeste(id) { return plain(await withTimeout(this.h.devices.getDevice({ id, $cache: false }), 8000, 'citire')) }
  // What this login may do. The rights are fixed when the login is made; new ones need a new login.
  drepturi() { return Object.fromEntries(Object.keys(DREPTURI).map(k => { try { return [k, !!this.h.hasScope(k)] } catch { return [k, null] } })) }
  async read(id) { return plain(await withTimeout(this.h.devices.getDevice({ id, $cache: false }), 8000, 'citire')).caps }
  async set(id, capabilityId, value) { await withTimeout(this.h.devices.setCapabilityValue({ deviceId: id, capabilityId, value }), 10000, 'Homey nu a răspuns la comandă.') }
}
