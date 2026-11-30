export function evolve(id, level, rules, pokemon) {
    const seen = new Set();
    while (!seen.has(String(id))) {
        seen.add(String(id));
        const rule = rules?.[id];
        if (!rule || level < rule.level || !pokemon[rule.to] || String(rule.to) === '658-ash')
            break;
        id = rule.to;
    }
    return id;
}
