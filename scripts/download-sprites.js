// Node.js 22+. Run from the project root.
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
const repo = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/';
const data = JSON.parse((await readFile('data/sprites.json', 'utf8')).replace(/^\uFEFF/, ''));
const pause = ms => new Promise(r => setTimeout(r, ms));
async function get(url, optional = false) {
    for (let i = 0; i < 4; i++) {
        try {
            const r = await fetch(url, {
                signal: AbortSignal.timeout(45000)
            });
            if (r.status === 404 && optional)
                return null;
            if (!r.ok)
                throw Error(`HTTP ${r.status}: ${url}`);
            return Buffer.from(await r.arrayBuffer());
        }
        catch (e) {
            if (i === 3)
                throw e;
            await pause(1000 * 2 ** i);
        }
    }
}
const tracker = JSON.parse((await get(repo + 'tracker.json')).toString());
const pad = n => String(n).padStart(4, '0');
const norm = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
function candidates(node, parts = [], labels = []) {
    if (!node)
        return [];
    const out = [
        {
            parts,
            labels,
            node
        }
    ];
    for (const [k, v] of Object.entries(node.subgroups ?? {}))
        out.push(...candidates(v, [
            ...parts, k
        ], [
            ...labels, v.name ?? ''
        ]));
    return out;
}
const manifest = {};
const failures = [];
await mkdir('assets/pokemon', {
    recursive: true
});
for (const [key, s] of Object.entries(data)) {
    try {
        const dex = pad(s.dex);
        const shiny = s.variant === 'shiny';
        const ash = s.form === 'ash';
        const options = candidates(tracker[dex]).filter(c => c.labels.some(x => norm(x).includes('shiny')) === shiny && c.labels.some(x => norm(x).includes('ash')) === ash && !c.labels.some(x => /female|male/.test(norm(x))));
        options.sort((a, b) => a.parts.length - b.parts.length);
        let selected;
        let xml;
        let base;
        for (const c of options) {
            base = repo + 'sprite/' + [
                dex, ...c.parts
            ].join('/') + '/';
            xml = await get(base + 'AnimData.xml', true);
            if (xml) {
                selected = c;
                break;
            }
        }
        if (!selected)
            throw Error('Variante solicitada indisponivel; nenhuma substituicao automatica.');
        const dir = path.join('assets', 'pokemon', key);
        await mkdir(dir, {
            recursive: true
        });
        await writeFile(path.join(dir, 'AnimData.xml'), xml);
        const names = [
            ...new Set([
                ...xml.toString().matchAll(/<Name>\s*([^<]+?)\s*<\/Name>/g)
            ].map(m => m[1]).filter(n => /^[A-Za-z0-9_-]+$/.test(n)))
        ];
        const wanted = new Set([
            'Idle', 'Attack', 'Shoot', 'Hurt', 'Faint', 'Walk', 'Special', 'Charge', 'Strike', 'Swing', 'Cast'
        ]);
        const files = [];
        for (const name of names.filter(n => wanted.has(n)))
            for (const suffix of [
                'Anim', 'Offsets', 'Shadow'
            ]) {
                const file = `${name}-${suffix}.png`;
                const dest = path.join(dir, file);
                let exists = false;
                try {
                    exists = (await stat(dest)).size > 0;
                }
                catch { }
                ;
                if (!exists) {
                    const b = await get(base + file, true);
                    if (!b)
                        continue;
                    await writeFile(dest, b);
                }
                files.push(file);
            }
        if (!files.some(f => f === 'Idle-Anim.png' || f === 'Walk-Anim.png'))
            throw Error('Sem Idle ou Walk direto; verificar CopyOf no XML.');
        const credits = await get(base + 'credits.txt', true);
        if (credits)
            await writeFile(path.join(dir, 'credits.txt'), credits);
        manifest[key] = {
            directory: dir.replaceAll('\\', '/'),
            source: base,
            files,
            credit: selected.node.sprite_credit ?? null
        };
        console.log(`OK ${key}: ${files.length} imagens`);
    }
    catch (e) {
        failures.push({
            key,
            error: e.message
        });
        console.warn(`PENDENTE ${key}: ${e.message}`);
    }
    await writeFile('assets/pokemon/manifest.json', JSON.stringify(manifest, null, 2));
    await writeFile('assets/pokemon/download-errors.json', JSON.stringify(failures, null, 2));
}
console.log(`Concluido: ${Object.keys(manifest).length} OK, ${failures.length} pendentes.`);
if (failures.length)
    process.exitCode = 1;
