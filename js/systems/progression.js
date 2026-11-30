export function xpNeeded(level, config) {
    const { base, factor, exponent } = config.xpCurve;
    return Math.floor(base + factor * Math.pow(level, exponent));
}
export function grantXp(state, amount, config) {
    const before = state.level;
    let gained = 0;
    if (state.level < config.maxLevel) {
        gained = Math.max(0, Math.floor(amount));
        state.xp += gained;
        while (state.level < config.maxLevel && state.xp >= xpNeeded(state.level, config)) {
            state.xp -= xpNeeded(state.level, config);
            state.level++;
        }
        if (state.level === config.maxLevel)
            state.xp = 0;
    }
    return {
        gained,
        levels: state.level - before
    };
}
