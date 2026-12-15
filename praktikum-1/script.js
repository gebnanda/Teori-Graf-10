'use strict';

const GAP_X = 46;
const GAP_Y = 104;
const R = 18;
const MAX_LEN = 20;
const MAX_NODES = 1500;
const SPEEDS = [0.5, 1, 2, 4];
const STEP_MS = 750;
const SVGNS = 'http://www.w3.org/2000/svg';
const ARROW_SVG = '<svg width="28" height="10" viewBox="0 0 28 10"><path d="M1 5H26M26 5L22 1.5M26 5L22 8.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const $ = id => document.getElementById(id);
const el = {
    input: $('seq'), run: $('run'), shuffle: $('shuffle'),
    array: $('array'),
    svg: $('tree'), viewport: $('viewport'), edges: $('edges'), nodes: $('nodes'),
    label: $('leafLabel'),
    treeCursor: $('treeCursor'),
    card: $('card'), cardTitle: $('cardTitle'), list: $('lisList'),
    first: $('first'), prev: $('prev'), play: $('play'), next: $('next'), last: $('last'),
    progress: $('progress'), speed: $('speed'),
    zoomIn: $('zoomIn'), zoomOut: $('zoomOut'), fit: $('fit'),
};
const labelL1 = el.label.querySelector('.l1');
const labelL2 = el.label.querySelector('.l2');

const state = {
    seq: [],
    nodes: [],
    steps: [],
    step: 0,
    cells: [],
    cursor: null,
    caption: null,
    cursorShown: false,
    labelNode: null,
    ring: { x: 0, y: 0, target: null, shown: false },
    lastLis: null,
    playing: false,
    timer: 0,
    speedIdx: 1,
    follow: true,
};
const view = { x: 0, y: 0, k: 1, tx: 0, ty: 0, tk: 1 };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const fmt = v => String(v);
const speed = () => SPEEDS[state.speedIdx];

function parse(text) {
    const parts = text.split(/[\s,;]+/).filter(Boolean);
    if (!parts.length) return null;
    const nums = parts.map(Number);
    return nums.some(n => !Number.isFinite(n)) ? null : nums;
}

function countNodes(a) {
    const f = a.map(() => 1);
    for (let i = a.length - 1; i >= 0; i--)
        for (let j = i + 1; j < a.length; j++)
            if (a[j] > a[i]) f[i] += f[j];
    return 1 + f.reduce((s, x) => s + x, 0);
}

function readInput() {
    const a = parse(el.input.value);
    let err = '';
    if (!a) err = 'Masukkan angka, dipisah koma atau spasi.';
    else if (a.length > MAX_LEN) err = `Maksimal ${MAX_LEN} angka.`;
    else if (countNodes(a) > MAX_NODES) err = 'Tree terlalu besar untuk divisualisasikan.';
    if (err) {
        el.input.classList.remove('invalid');
        void el.input.offsetWidth;
        el.input.classList.add('invalid');
        el.input.setCustomValidity(err);
        el.input.reportValidity();
        return null;
    }
    el.input.classList.remove('invalid');
    el.input.setCustomValidity('');
    return a;
}

function build(a) {
    const nodes = [];
    const steps = [];
    const make = (i, parent) => {
        const nd = {
            id: nodes.length, i, v: i < 0 ? null : a[i], parent,
            depth: parent ? parent.depth + 1 : 0, children: [], step: steps.length,
            x: 0, y: 0, tx: 0, ty: 0, p: 1, s: 1, el: null, edge: null, fresh: false, dying: false,
        };
        nodes.push(nd);
        if (parent) parent.children.push(nd);
        return nd;
    };

    let best = 0;
    let lis = [];
    const root = make(-1, null);
    steps.push({ cur: root.id, cursor: null, best, lis });

    (function dfs(nd) {
        for (let j = nd.i + 1; j < a.length; j++) {
            if (nd.i < 0 || a[j] > nd.v) {
                const child = make(j, nd);
                steps.push({ cur: child.id, cursor: j, best, lis });
                dfs(child);
                steps.push({ cur: nd.id, cursor: nd.i < 0 ? null : nd.i, back: true, best, lis });
            } else {
                steps.push({ cur: nd.id, cursor: j, skip: '≤ ' + fmt(nd.v), best, lis });
            }
        }
        if (nd.i >= 0 && nd.children.length === 0) {
            const len = nd.depth;
            let leaf;
            if (len > best) {
                leaf = { l1: `panjang ${len} > ${best}`, l2: 'LIS baru', ok: true };
                best = len;
                lis = [nd.id];
            } else if (len === best) {
                leaf = { l1: `panjang ${len} = ${best}`, l2: 'LIS sama panjang', ok: true };
                lis = [...lis, nd.id];
            } else {
                leaf = { l1: `panjang ${len} < ${best}`, l2: '', ok: false };
            }
            steps.push({ cur: nd.id, cursor: nd.i, leaf, best, lis });
        }
    })(root);

    steps.push({ cur: null, cursor: null, best, lis, done: true });
    state.nodes = nodes;
    state.steps = steps;
}

const lisCache = new WeakMap();
function lisNodeSet(lis) {
    let set = lisCache.get(lis);
    if (!set) {
        set = new Set();
        for (const id of lis)
            for (let n = state.nodes[id]; n && n.i >= 0; n = n.parent) set.add(n.id);
        lisCache.set(lis, set);
    }
    return set;
}

function pathValues(id) {
    const out = [];
    for (let n = state.nodes[id]; n && n.i >= 0; n = n.parent) out.unshift(n.v);
    return out;
}

function layout(k) {
    let slot = 0;
    const place = nd => {
        nd.ty = nd.depth * GAP_Y;
        const kids = nd.children.filter(c => c.step <= k);
        if (!kids.length) {
            nd.tx = slot++ * GAP_X;
        } else {
            kids.forEach(place);
            nd.tx = (kids[0].tx + kids[kids.length - 1].tx) / 2;
        }
    };
    const root = state.nodes[0];
    place(root);
    const off = root.tx;
    for (const nd of state.nodes) {
        if (nd.step > k) continue;
        nd.tx -= off;
        if (nd.fresh) { nd.x = nd.tx; nd.y = nd.ty; nd.fresh = false; }
    }
}

function createNodeEl(nd, animate) {
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'node');
    const c = document.createElementNS(SVGNS, 'circle');
    c.setAttribute('r', R);
    g.appendChild(c);
    if (nd.i >= 0) {
        const t = document.createElementNS(SVGNS, 'text');
        t.textContent = fmt(nd.v);
        t.setAttribute('dy', '0.35em');
        const len = t.textContent.length;
        if (len >= 3) t.style.fontSize = len >= 4 ? '9px' : '11px';
        g.appendChild(t);
    }
    el.nodes.appendChild(g);
    nd.el = g;
    if (nd.parent) {
        const line = document.createElementNS(SVGNS, 'line');
        line.setAttribute('class', 'edge');
        el.edges.appendChild(line);
        nd.edge = line;
    }
    nd.fresh = true;
    nd.dying = false;
    nd.p = animate ? 0 : 1;
    nd.s = animate ? 0 : 1;
}

function removeNodeEl(nd) {
    nd.el?.remove();
    nd.edge?.remove();
    nd.el = nd.edge = null;
    nd.dying = false;
}

let rafId = 0;
let lastT = 0;

function kick() {
    if (!rafId) {
        lastT = performance.now();
        rafId = requestAnimationFrame(frame);
    }
}

function easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function frame(t) {
    const dt = Math.min(50, t - lastT);
    lastT = t;
    const sp = Math.sqrt(speed());
    const ease = 1 - Math.exp(-dt * sp / 90);
    const popDur = 420 / sp;
    let busy = false;

    for (const nd of state.nodes) {
        if (!nd.el) continue;
        if (nd.dying) {
            nd.s -= dt * sp / 160;
            if (nd.s <= 0) { removeNodeEl(nd); continue; }
            busy = true;
        } else if (nd.p < 1) {
            nd.p = Math.min(1, nd.p + dt / popDur);
            nd.s = easeOutBack(nd.p);
            busy = true;
        }
        const dx = nd.tx - nd.x, dy = nd.ty - nd.y;
        if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
            nd.x += dx * ease;
            nd.y += dy * ease;
            busy = true;
        } else {
            nd.x = nd.tx;
            nd.y = nd.ty;
        }
        nd.el.setAttribute('transform', `translate(${nd.x},${nd.y}) scale(${Math.max(0, nd.s)})`);
    }

    for (const nd of state.nodes) {
        if (!nd.edge) continue;
        const p = nd.parent;
        const grow = nd.dying ? Math.max(0, nd.s) : Math.min(1, nd.p * 1.4);
        const x1 = p.x, y1 = p.y + R;
        const x2 = x1 + (nd.x - x1) * grow;
        const y2 = y1 + (nd.y - R - y1) * grow;
        nd.edge.setAttribute('x1', x1);
        nd.edge.setAttribute('y1', y1);
        nd.edge.setAttribute('x2', x2);
        nd.edge.setAttribute('y2', y2);
    }

    const ring = state.ring;
    if (ring.target && ring.target.el) {
        if (!ring.shown) {
            ring.x = ring.target.x;
            ring.y = ring.target.y;
            ring.shown = true;
        } else {
            const rx = ring.target.x - ring.x, ry = ring.target.y - ring.y;
            if (Math.abs(rx) > 0.05 || Math.abs(ry) > 0.05) {
                ring.x += rx * ease;
                ring.y += ry * ease;
                busy = true;
            } else {
                ring.x = ring.target.x;
                ring.y = ring.target.y;
            }
        }
        el.treeCursor.setAttribute('transform', `translate(${ring.x},${ring.y})`);
    }

    const ln = state.labelNode;
    if (ln && ln.el) el.label.setAttribute('transform', `translate(${ln.x},${ln.y + R + 18})`);

    const vx = view.tx - view.x, vy = view.ty - view.y, vk = view.tk - view.k;
    if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05 || Math.abs(vk) > 0.0005) {
        view.x += vx * ease;
        view.y += vy * ease;
        view.k += vk * ease;
        busy = true;
    } else {
        view.x = view.tx; view.y = view.ty; view.k = view.tk;
    }
    applyView();

    rafId = busy ? requestAnimationFrame(frame) : 0;
}

function applyView() {
    el.viewport.setAttribute('transform', `translate(${view.x},${view.y}) scale(${view.k})`);
}

function fitTarget() {
    const W = el.svg.clientWidth, H = el.svg.clientHeight;
    let minX = Infinity, maxX = -Infinity, maxY = 0;
    for (const nd of state.nodes) {
        if (nd.step > state.step) continue;
        minX = Math.min(minX, nd.tx);
        maxX = Math.max(maxX, nd.tx);
        maxY = Math.max(maxY, nd.ty);
    }
    const padX = 48, padTop = 40, padBottom = 72;
    const bw = maxX - minX + 2 * R;
    const bh = maxY + 2 * R;
    const k = clamp(Math.min((W - 2 * padX) / bw, (H - padTop - padBottom) / bh, 1.4), 0.08, 4);
    return { x: W / 2 - ((minX + maxX) / 2) * k, y: padTop + R * k, k };
}

function followView(snap) {
    if (!state.follow) return;
    const f = fitTarget();
    view.tx = f.x; view.ty = f.y; view.tk = f.k;
    if (snap) { view.x = f.x; view.y = f.y; view.k = f.k; applyView(); }
    kick();
}

function setViewNow(x, y, k) {
    state.follow = false;
    view.x = view.tx = x;
    view.y = view.ty = y;
    view.k = view.tk = k;
    applyView();
}

function zoomAt(px, py, factor, animate) {
    const base = animate ? { x: view.tx, y: view.ty, k: view.tk } : view;
    const nk = clamp(base.k * factor, 0.08, 4);
    const r = nk / base.k;
    const nx = px - (px - base.x) * r;
    const ny = py - (py - base.y) * r;
    if (animate) {
        state.follow = false;
        view.tx = nx; view.ty = ny; view.tk = nk;
        kick();
    } else {
        setViewNow(nx, ny, nk);
    }
}

function localPoint(e) {
    const r = el.svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
}

const pointers = new Map();

el.svg.addEventListener('pointerdown', e => {
    el.svg.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, localPoint(e));
    el.svg.classList.add('grabbing');
});

el.svg.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const cur = localPoint(e);
    if (pointers.size === 1) {
        setViewNow(view.x + cur.x - prev.x, view.y + cur.y - prev.y, view.k);
    } else if (pointers.size === 2) {
        const other = [...pointers].find(([id]) => id !== e.pointerId)[1];
        const d0 = Math.hypot(prev.x - other.x, prev.y - other.y);
        const d1 = Math.hypot(cur.x - other.x, cur.y - other.y);
        setViewNow(view.x + (cur.x - prev.x) / 2, view.y + (cur.y - prev.y) / 2, view.k);
        if (d0 > 0) zoomAt((cur.x + other.x) / 2, (cur.y + other.y) / 2, d1 / d0, false);
    }
    pointers.set(e.pointerId, cur);
});

function endPointer(e) {
    pointers.delete(e.pointerId);
    if (!pointers.size) el.svg.classList.remove('grabbing');
}
el.svg.addEventListener('pointerup', endPointer);
el.svg.addEventListener('pointercancel', endPointer);

el.svg.addEventListener('wheel', e => {
    e.preventDefault();
    const pt = localPoint(e);
    const unit = e.deltaMode === 1 ? 16 : 1;
    zoomAt(pt.x, pt.y, Math.exp(-e.deltaY * unit * 0.0015), false);
}, { passive: false });

function zoomCenter(factor) {
    zoomAt(el.svg.clientWidth / 2, el.svg.clientHeight / 2, factor, true);
}
el.zoomIn.addEventListener('click', () => zoomCenter(1.25));
el.zoomOut.addEventListener('click', () => zoomCenter(0.8));
el.fit.addEventListener('click', () => { state.follow = true; followView(false); });
window.addEventListener('resize', () => followView(false));

function renderArray(a) {
    el.array.innerHTML = '';
    state.cells = a.map((v, i) => {
        const c = document.createElement('div');
        c.className = 'cell';
        c.textContent = fmt(v);
        c.style.animationDelay = `${i * 45}ms`;
        el.array.appendChild(c);
        return c;
    });
    const ring = document.createElement('div');
    ring.className = 'cursor-ring';
    const cap = document.createElement('div');
    cap.className = 'caption';
    ring.appendChild(cap);
    el.array.appendChild(ring);
    state.cursor = ring;
    state.caption = cap;
    state.cursorShown = false;
}

function moveCursor(j, caption) {
    const ring = state.cursor;
    if (j == null) {
        ring.classList.remove('show');
        state.cursorShown = false;
    } else {
        const x = state.cells[j].offsetLeft;
        if (!state.cursorShown) {
            ring.style.transition = 'none';
            ring.style.transform = `translateX(${x}px)`;
            void ring.offsetWidth;
            ring.style.transition = '';
        } else {
            ring.style.transform = `translateX(${x}px)`;
        }
        ring.classList.add('show');
        state.cursorShown = true;
    }
    const cap = state.caption;
    cap.textContent = caption || '';
    cap.classList.remove('pop');
    if (caption) { void cap.offsetWidth; cap.classList.add('pop'); }
}

function renderCard(st) {
    if (!st.best) {
        el.card.classList.add('hidden');
        state.lastLis = st.lis;
        return;
    }
    el.card.classList.remove('hidden');
    if (st.lis === state.lastLis) return;
    const prev = new Set(state.lastLis || []);
    state.lastLis = st.lis;

    el.cardTitle.textContent = `Panjang LIS: ${st.best}`;
    el.list.style.gridTemplateColumns = `repeat(${2 * st.best - 1}, auto)`;
    el.list.innerHTML = '';
    for (const id of st.lis) {
        const isNew = !prev.has(id);
        pathValues(id).forEach((v, k) => {
            if (k) {
                const arrow = document.createElement('span');
                arrow.className = 'arrow' + (isNew ? ' new' : '');
                arrow.innerHTML = ARROW_SVG;
                el.list.appendChild(arrow);
            }
            const num = document.createElement('span');
            num.className = 'num' + (isNew ? ' new' : '');
            num.textContent = fmt(v);
            el.list.appendChild(num);
        });
    }
}

function applyStep(k, animate = true) {
    const { nodes, steps } = state;
    k = clamp(k, 0, steps.length - 1);
    state.step = k;
    const st = steps[k];

    for (const nd of nodes) {
        const visible = nd.step <= k;
        if (visible) {
            if (!nd.el) createNodeEl(nd, animate);
            else if (nd.dying) { nd.dying = false; nd.p = 1; nd.s = 1; }
        } else if (nd.el && !nd.dying) {
            if (animate) nd.dying = true; else removeNodeEl(nd);
        }
    }
    layout(k);

    const stack = new Set();
    for (let n = st.cur != null ? nodes[st.cur] : null; n; n = n.parent) stack.add(n.id);
    const lisSet = lisNodeSet(st.lis);

    for (const nd of nodes) {
        if (!nd.el || nd.dying) continue;
        const cls = nd.i < 0 ? 'root' : stack.has(nd.id) ? 'active' : lisSet.has(nd.id) ? 'path' : '';
        nd.el.setAttribute('class', `node ${cls}`);
        if (nd.edge) nd.edge.setAttribute('class', `edge ${cls}`);
    }

    const activeIdx = new Set();
    for (const id of stack) if (nodes[id].i >= 0) activeIdx.add(nodes[id].i);
    state.cells.forEach((c, i) => {
        c.classList.toggle('active', activeIdx.has(i));
        c.classList.toggle('checking', i === st.cursor);
    });
    moveCursor(st.cursor, st.skip);

    state.ring.target = st.cur != null ? nodes[st.cur] : null;
    if (!state.ring.target) state.ring.shown = false;
    el.treeCursor.classList.toggle('show', !!state.ring.target);

    if (st.leaf) {
        state.labelNode = nodes[st.cur];
        labelL1.textContent = st.leaf.l1;
        labelL2.textContent = st.leaf.l2;
        el.label.setAttribute('class', `leaf-label ${st.leaf.ok ? 'ok' : 'muted'}`);
        void el.label.getBoundingClientRect();
        el.label.classList.add('show');
    } else {
        state.labelNode = null;
        el.label.classList.remove('show');
    }

    renderCard(st);

    el.progress.max = steps.length - 1;
    el.progress.value = k;
    el.progress.style.setProperty('--p', `${(k / Math.max(1, steps.length - 1)) * 100}%`);

    followView(false);
    kick();
}

function updatePlayButton() {
    el.play.classList.toggle('playing', state.playing);
    el.play.setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
}

function schedule(delay = STEP_MS / speed()) {
    clearTimeout(state.timer);
    if (!state.playing) return;
    state.timer = setTimeout(() => {
        if (state.step < state.steps.length - 1) {
            applyStep(state.step + 1);
            schedule();
        } else {
            pause();
        }
    }, delay);
}

function play() {
    if (state.step >= state.steps.length - 1) applyStep(0);
    state.playing = true;
    updatePlayButton();
    schedule();
}

function pause() {
    state.playing = false;
    clearTimeout(state.timer);
    updatePlayButton();
}

function goTo(k) {
    pause();
    applyStep(k);
}

el.play.addEventListener('click', () => (state.playing ? pause() : play()));
el.first.addEventListener('click', () => goTo(0));
el.prev.addEventListener('click', () => goTo(state.step - 1));
el.next.addEventListener('click', () => goTo(state.step + 1));
el.last.addEventListener('click', () => goTo(state.steps.length - 1));
el.progress.addEventListener('input', () => goTo(Number(el.progress.value)));

el.speed.addEventListener('click', () => {
    state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
    el.speed.textContent = `${speed()}×`;
    document.documentElement.style.setProperty('--dur', `${Math.round(260 / Math.sqrt(speed()))}ms`);
    if (state.playing) schedule();
});

document.addEventListener('keydown', e => {
    if (e.target === el.input || e.ctrlKey || e.metaKey || e.altKey) return;
    const actions = {
        ' ': () => (state.playing ? pause() : play()),
        ArrowRight: () => goTo(state.step + 1),
        ArrowLeft: () => goTo(state.step - 1),
        Home: () => goTo(0),
        End: () => goTo(state.steps.length - 1),
        '+': () => zoomCenter(1.25),
        '=': () => zoomCenter(1.25),
        '-': () => zoomCenter(0.8),
        '0': () => { state.follow = true; followView(false); },
    };
    const fn = actions[e.key];
    if (fn) { e.preventDefault(); fn(); }
});

function load(a, autoplay) {
    pause();
    state.seq = a;
    build(a);
    el.nodes.innerHTML = '';
    el.edges.innerHTML = '';
    state.lastLis = null;
    state.labelNode = null;
    state.ring.shown = false;
    renderArray(a);

    state.follow = true;
    applyStep(0);
    followView(true);

    if (autoplay) {
        state.playing = true;
        updatePlayButton();
        schedule(a.length * 45 + 400);
    }
}

el.run.addEventListener('click', () => {
    const a = readInput();
    if (!a) return;
    const same = a.length === state.seq.length && a.every((v, i) => v === state.seq[i]);
    if (same) {
        pause();
        applyStep(0);
        play();
    } else {
        load(a, true);
    }
});

el.input.addEventListener('keydown', e => {
    if (e.key === 'Enter') el.run.click();
});
el.input.addEventListener('input', () => {
    el.input.setCustomValidity('');
    el.input.classList.remove('invalid');
});

el.shuffle.addEventListener('click', () => {
    const a = readInput();
    if (!a) return;
    const b = [...a];
    for (let tries = 0; tries < 10; tries++) {
        for (let i = b.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [b[i], b[j]] = [b[j], b[i]];
        }
        if (b.some((v, i) => v !== a[i])) break;
    }
    el.input.value = b.join(', ');
    if (countNodes(b) > MAX_NODES) { readInput(); return; }
    load(b, false);
});

load(parse(el.input.value), false);
