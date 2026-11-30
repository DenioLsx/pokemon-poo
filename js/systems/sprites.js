const cache = new Map();
async function metadata(id) {
    if (!cache.has(id))
        cache.set(id, (async () => {
            const r = await fetch(`assets/pokemon/${id}/AnimData.xml`);
            if (!r.ok)
                throw Error('XML indisponível');
            const xml = new DOMParser().parseFromString(await r.text(), 'application/xml');
            return [
                ...xml.querySelectorAll('Anim')
            ];
        })());
    return cache.get(id);
}
const name = a => a?.querySelector('Name')?.textContent;
async function load(id, choices) {
    const list = await metadata(id);
    for (const choice of choices) {
        let a = list.find(x => name(x) === choice);
        const seen = new Set();
        while (a?.querySelector('CopyOf')) {
            if (seen.has(a)) {
                a = null;
                break;
            }
            seen.add(a);
            a = list.find(x => name(x) === a.querySelector('CopyOf').textContent);
        }
        if (!a)
            continue;
        const w = Number(a.querySelector('FrameWidth')?.textContent);
        const h = Number(a.querySelector('FrameHeight')?.textContent);
        if (!w || !h)
            continue;
        try {
            const img = new Image();
            img.src = `assets/pokemon/${id}/${name(a)}-Anim.png`;
            await img.decode();
            const durations = [
                ...a.querySelectorAll('Durations > Duration')
            ].map(x => Math.max(1, Number(x.textContent) || 1));
            const count = Math.min(Math.floor(img.width / w), durations.length || 1);
            if (count > 0)
                return {
                    img,
                    w,
                    h,
                    durations,
                    count
                };
        }
        catch { }
    }
    return null;
}
export function battleSprite(canvas, id, facing) {
    let generation = 0;
    let timer;
    const ctx = canvas.getContext('2d');
    canvas.width = 240;
    canvas.height = 160;
    ctx.imageSmoothingEnabled = false;
    async function play(choices, loop = false) {
        const token = ++generation;
        clearTimeout(timer);
        let a;
        try {
            a = await load(id, choices);
        }
        catch { }
        if (token !== generation || !canvas.isConnected)
            return;
        if (!a) {
            if (loop) {
                ctx.clearRect(0, 0, 240, 160);
                ctx.fillStyle = 'white';
                ctx.fillText('Sprite indisponível', 60, 80);
            }
            return;
        }
        const { img, w, h, count, durations } = a;
        const scale = Math.max(1, Math.min(4, Math.floor(Math.min(220 / w, 150 / h))));
        const rows = Math.floor(img.height / h);
        const row = rows >= 8 ? (facing === 'right' ? 2 : 6) : 0;
        let frame = 0;
        function draw() {
            if (token !== generation || !canvas.isConnected)
                return;
            ctx.clearRect(0, 0, 240, 160);
            ctx.drawImage(img, frame * w, row * h, w, h, (240 - w * scale) / 2, (160 - h * scale) / 2, w * scale, h * scale);
            const delay = (durations[frame] || 8) * 1000 / 60;
            frame++;
            if (frame < count || loop) {
                frame %= count;
                timer = setTimeout(draw, delay);
            }
        }
        draw();
    }
    return {
        idle: () => play([
            'Idle', 'Walk'
        ], true),
        attack: ranged => play(ranged ? [
            'Shoot', 'Special', 'Attack', 'Idle'
        ] : [
            'Attack', 'Strike', 'Swing', 'Idle'
        ]),
        hurt: () => play([
            'Hurt', 'Idle'
        ]),
        faint: () => play([
            'Faint', 'Hurt', 'Idle'
        ]),
        stop: () => {
            generation++;
            clearTimeout(timer);
        }
    };
}
