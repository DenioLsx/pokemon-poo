import fs from 'node:fs/promises';
const read = async (n) => JSON.parse(await fs.readFile(`data/${n}.json`, 'utf8'));
const get = async (path) => {
    for (let i = 0; i < 3; i++) {
        try {
            const r = await fetch('https://pokeapi.co/api/v2/' + path, {
                signal: AbortSignal.timeout(20000)
            });
            if (!r.ok)
                throw Error(r.status);
            return await r.json();
        }
        catch (e) {
            if (i === 2)
                throw e;
            await new Promise(r => setTimeout(r, 1000));
        }
    }
};
const result = {
    pokemon: {},
    items: {},
    moves: {},
    types: {}
};
let failures = 0;
async function run(entries, fn) {
    for (const id of entries) {
        try {
            await fn(id);
            console.log('OK', id);
        }
        catch (e) {
            failures++;
            console.error('Pendente', id, e.message);
        }
    }
}
await fs.mkdir('assets/items', {
    recursive: true
});
await run(Object.keys(await read('pokemon')).filter(x => /^\d+$/.test(x)), async (id) => {
    const p = await get('pokemon/' + id);
    result.pokemon[id] = {
        types: p.types.map(t => t.type.name)
    };
});
await run(Object.keys(await read('moves')), async (id) => {
    const p = await get('move/' + id);
    result.moves[id] = {
        type: p.type.name
    };
});
await run([
    'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
], async (id) => {
    result.types[id] = (await get('type/' + id)).damage_relations;
});
await run([
    'potion', 'super-potion', 'hyper-potion', 'max-potion'
], async (id) => {
    const p = await get('item/' + id);
    result.items[id] = {
        name: p.name,
        cost: p.cost
    };
    if (p.sprites.default) {
        const r = await fetch(p.sprites.default);
        if (r.ok)
            await fs.writeFile(`assets/items/${id}.png`, Buffer.from(await r.arrayBuffer()));
    }
});
await fs.writeFile('data/pokeapi-cache.json', JSON.stringify(result, null, 2));
console.log('Cache salvo; pendências:', failures);
