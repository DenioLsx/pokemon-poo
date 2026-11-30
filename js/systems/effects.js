const wait = ms => new Promise(r => setTimeout(r, ms));
const colors = {
    fire: '#ff7138',
    water: '#38bdf8',
    grass: '#83e34b',
    electric: '#ffe34b',
    ice: '#a5f3fc',
    poison: '#c084fc',
    psychic: '#f472b6',
    dark: '#a78bfa',
    normal: '#e5e7eb',
    fighting: '#fb923c',
    ground: '#c4a477',
    rock: '#b7a486',
    bug: '#a3e635',
    ghost: '#818cf8',
    dragon: '#6366f1',
    steel: '#cbd5e1',
    fairy: '#f9a8d4',
    flying: '#bae6fd'
};
export async function attackEffect(arena, from, to, type, move) {
    const layer = document.createElement('div');
    layer.className = 'attack-effects';
    arena.append(layer);
    const bounds = arena.getBoundingClientRect();
    const center = el => {
        const r = el.querySelector('canvas').getBoundingClientRect();
        return [
            r.left + r.width / 2 - bounds.left, r.top + r.height / 2 - bounds.top
        ];
    };
    const [x, y] = center(from);
    const [tx, ty] = center(to);
    const color = colors[type] || colors.normal;
    const ranged = [
        'fire', 'water', 'grass', 'electric', 'ice', 'psychic'
    ].includes(type);
    const count = Math.min(5, Math.max(1, Number(move?.visualHits) || 1));
    from.classList.add('attacking');
    try {
        for (let i = 0; i < count; i++) {
            const p = document.createElement('span');
            p.className = `attack-particle effect-${type}`;
            p.style.cssText = `left:${x}px;top:${y}px;--effect-color:${color};--dx:${tx - x}px;--dy:${ty - y}px;animation-delay:${i * 65}ms`;
            if (!ranged)
                p.classList.add('impact-only');
            layer.append(p);
        }
        await wait(350 + (count - 1) * 65);
        to.classList.add('hit-flash');
        const burst = document.createElement('span');
        burst.className = 'attack-burst';
        burst.style.cssText = `left:${tx}px;top:${ty}px;--effect-color:${color}`;
        layer.append(burst);
        await wait(220);
    }
    finally {
        from.classList.remove('attacking');
        to.classList.remove('hit-flash');
        layer.remove();
    }
}
