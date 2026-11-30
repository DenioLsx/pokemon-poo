export function pendingMoves(state, data) {
    state.learnedMoves = [
        ...new Set([
            ...(state.learnedMoves || []), state.activeMove
        ].filter(id => data.moves[id] && id !== 'water-shuriken-ex'))
    ];
    return Object.entries(data.learnsets[state.starterId] || {}).filter(([lv, id]) => Number(lv) <= state.level && data.moves[id] && id !== 'water-shuriken-ex' && !state.learnedMoves.includes(id)).sort((a, b) => Number(a[0]) - Number(b[0])).map(([, id]) => id);
}
