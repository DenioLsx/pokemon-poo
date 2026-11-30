export function createBattle(level, config) {
    const maxHp = config.hpBase + (level - 1) * config.hpPerLevel;
    const damage = config.damageBase + (level - 1) * config.damagePerLevel;
    return {
        maxHp,
        damage,
        playerHp: maxHp,
        enemyHp: maxHp,
        status: 'active'
    };
}
export function answer(battle, correct) {
    if (battle.status !== 'active')
        return battle;
    const next = {
        ...battle
    };
    if (correct)
        next.enemyHp = Math.max(0, next.enemyHp - next.damage);
    else
        next.playerHp = Math.max(0, next.playerHp - next.damage);
    next.status = next.enemyHp === 0 ? 'won' : next.playerHp === 0 ? 'lost' : 'active';
    return next;
}
