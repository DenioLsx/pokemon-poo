import { effectiveness, typesOf, items, gyms } from '../systems/rpg.js';
import { renderBadges } from './badges.js';
import { evolve } from '../systems/evolution.js';
import { pendingMoves } from '../systems/moves.js';
import { chooseMove } from './move-learning.js';
import { grantXp, xpNeeded } from '../systems/progression.js';
import { battleSprite } from '../systems/sprites.js';
import { attackEffect } from '../systems/effects.js';
import { createBattle, answer } from '../systems/battle.js';
export function showBattle(app, data, state, onExit) {
    const saved = state.campaign || {};
    let topicIndex = Number.isInteger(saved.topicIndex) && data.campaign[saved.topicIndex] ? saved.topicIndex : 0;
    let stageIndex = Number.isInteger(saved.stageIndex) && data.campaign[topicIndex].stages[saved.stageIndex] ? saved.stageIndex : 0;
    const topic = () => data.campaign[topicIndex];
    const stage = () => topic().stages[stageIndex];
    const trainer = () => data.trainers[stage().trainer];
    const getRoute = () => stage().type === 'wild' ? data.routes[stage().route] : {
        name: trainer().name,
        battles: trainer().team.length
    };
    let route = getRoute();
    let encounter = Number.isInteger(saved.encounter) && saved.encounter >= 0 && saved.encounter < route.battles ? saved.encounter : 0;
    let battle;
    let enemy;
    let locked = false;
    let question = Number.isInteger(saved.question) ? saved.question : 0;
    let disposed = false;
    let actors = new Map();
    let battleLevel = state.level;
    const config = data.progression;
    let repeats = saved.repeats || 0;
    let completed = !!saved.completed;
    let resume = saved.battle ? saved : null;
    state.bossRewards = state.bossRewards || [];
    state.badges = state.badges || [];
    let pendingLevels = 0;
    let review = saved.review || null;
    state.money ??= 0;
    state.bag ??= {};
    state.lives ??= 3;
    let gate = !!saved.gate;
    let entered = saved.entered || '';
    let carry = saved.battle?.playerHp ?? state.hp;
    const snapshot = () => JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(state).filter(([k]) => ![
        'campaign', 'checkpoint', 'lives'
    ].includes(k)))));
    state.checkpoint ??= {
        topicIndex,
        stageIndex,
        encounter,
        question,
        entered,
        player: snapshot()
    };
    app.innerHTML = `<section class="battle-page" data-theme="${data.starters.find(s => String(s.id) === String(state.starterId))?.type || 'water'}"><header><h1>Pokémon POO</h1><p>Campanha de Kanto</p></header><div class="battle-layout"><section class="arena"><div class="combatants"><article class="fighter player"><strong></strong><small></small><progress></progress><canvas></canvas></article><article class="fighter enemy"><strong></strong><small></small><progress></progress><canvas></canvas></article></div><div class="xp-hud"><small class="xp-label"></small><progress class="xp-bar" style="width:100%;accent-color:#38bdf8"></progress></div><p class="battle-log" role="status"></p></section><div class="battle-side"><section class="question-box"><h2>Encontro</h2><p class="question-text"></p><div class="answers"></div><p class="answer-feedback" role="status" hidden></p><button class="next" hidden></button></section><section class="badge-hud"></section></div><aside class="rpg-panel"></aside></div><div class="move-tools" style="margin-top:16px"><label>Ataque equipado: <select class="move-select"></select></label></div><button class="exit">Trocar inicial (reinicia o progresso)</button></section>`;
    const q = s => app.querySelector(s);
    const player = q('.player');
    const foe = q('.enemy');
    const answers = q('.answers');
    const next = q('.next');
    const log = q('.battle-log');
    function pick() {
        if (stage().type !== 'wild')
            return trainer().team[encounter];
        let n = Math.random() * route.pokemon.reduce((s, p) => s + p.weight, 0);
        return route.pokemon.find(p => (n -= p.weight) < 0)?.id ?? route.pokemon[0].id;
    }
    function stats() {
        for (const [el, hp] of [
            [
                player, battle.playerHp
            ], [
                foe, battle.enemyHp
            ]
        ]) {
            el.querySelector('small').textContent = `Lv. ${battleLevel} · HP ${hp}/${battle.maxHp}`;
            const bar = el.querySelector('progress');
            bar.max = battle.maxHp;
            bar.value = hp;
        }
    }
    function xpHud() {
        const cap = state.level >= config.maxLevel;
        const need = cap ? 1 : xpNeeded(state.level, config);
        q('.xp-label').textContent = cap ? `Lv. ${state.level} · Nível máximo` : `Lv. ${state.level} · XP ${state.xp}/${need}`;
        q('.xp-bar').max = need;
        q('.xp-bar').value = cap ? 1 : state.xp;
    }
    function reward(amount) {
        const result = grantXp(state, amount * (repeats ? config.repeatMultiplier : 1), config);
        pendingLevels += result.levels;
        xpHud();
        return result.gained;
    }
    function persist() {
        state.campaign = {
            topicIndex,
            stageIndex,
            encounter,
            question,
            repeats,
            completed,
            battle,
            enemy,
            battleLevel,
            pendingLevels,
            review,
            gate,
            entered
        };
        state.hp = battle?.playerHp ?? carry;
        try {
            localStorage.setItem('pokemon-poo-starter-v1', JSON.stringify(state));
        }
        catch (e) {
            log.textContent += ' Não foi possível salvar o progresso.';
        }
    }
    function panel() {
        const el = q('.rpg-panel');
        el.innerHTML = `<h3>${gate ? 'Poké Mart' : 'Mochila'}</h3><p>₽${state.money} · ${'♥'.repeat(state.lives)}${'♡'.repeat(3 - state.lives)}</p>`;
        for (const [id, name, heal, price] of items) {
            const b = document.createElement('button');
            b.textContent = gate ? `${name} · ₽${price}` : `${name} × ${state.bag[id] || 0}`;
            b.disabled = gate ? state.money < price : locked || !battle || battle.status !== 'active' || !state.bag[id] || battle.playerHp >= battle.maxHp;
            b.onclick = () => {
                if (gate) {
                    if (state.money < price)
                        return;
                    state.money -= price;
                    state.bag[id] = (state.bag[id] || 0) + 1;
                }
                else {
                    if (locked || !state.bag[id] || battle.status !== 'active')
                        return;
                    state.bag[id]--;
                    battle.playerHp = Math.min(battle.maxHp, battle.playerHp + heal);
                    stats();
                    log.textContent = `${name} utilizada! HP restaurado.`;
                }
                persist();
                panel();
            };
            el.append(b);
        }
    }
    function entrance() {
        const key = stage().trainer;
        const t = trainer();
        const g = gyms[key] || [
            'Liga Pokémon', '#e9c66b'
        ];
        gate = true;
        locked = true;
        answers.replaceChildren();
        q('.question-text').textContent = '';
        const card = document.createElement('div');
        card.className = 'gym-entry' + (t.rank ? ' league-entry' : '');
        card.style.setProperty('--gym', g[1]);
        card.innerHTML = `<h2>${t.rank ? 'LIGA POKÉMON' : 'Ginásio de ' + g[0]}</h2><h3>${t.name}</h3><p>Prepare sua mochila antes do desafio.</p>`;
        answers.append(card);
        next.hidden = false;
        next.textContent = 'Começar batalha';
        next.onclick = () => {
            gate = false;
            entered = `${topicIndex}:${stageIndex}:${repeats}`;
            locked = false;
            next.hidden = true;
            persist();
            refreshMoves();
            prompt();
            panel();
        };
        panel();
        persist();
    }
    function prompt(index = question) {
        const questions = data.questions[topic().questions];
        const item = questions[index % questions.length];
        q('.question-text').textContent = item.text;
        answers.replaceChildren();
        q('.answer-feedback').hidden = true;
        item.options.forEach((text, i) => {
            const b = document.createElement('button');
            b.textContent = text;
            b.onclick = () => hit(i, item);
            answers.append(b);
        });
        panel();
        return item;
    }
    function mark(item, selected) {
        const correct = selected === item.correct;
        for (const [i, b] of Array.from(answers.children).entries()) {
            b.disabled = true;
            if (i === item.correct)
                b.classList.add('answer-correct');
            else if (i === selected)
                b.classList.add('answer-wrong');
        }
        const f = q('.answer-feedback');
        f.hidden = false;
        f.textContent = correct ? 'Resposta correta!' : `Você errou. A resposta certa é: ${item.options[item.correct]}. ${item.explanation || ''}${item.sourcePage ? ' (PDF, página ' + item.sourcePage + ')' : ''}`;
    }
    function showReview() {
        locked = true;
        const item = prompt(review.index);
        mark(item, review.selected);
        next.hidden = false;
        next.textContent = 'Continuar';
        next.onclick = () => {
            review = null;
            next.hidden = true;
            q('.answer-feedback').hidden = true;
            locked = false;
            refreshMoves();
            persist();
            if (battle.status === 'active')
                prompt();
            else
                showResult(0);
        };
    }
    function refreshMoves() {
        const select = q('.move-select');
        select.replaceChildren();
        for (const id of state.learnedMoves || []) {
            if (!data.moves[id])
                continue;
            const option = document.createElement('option');
            option.value = id;
            option.textContent = data.moves[id].name;
            select.append(option);
        }
        select.value = state.activeMove;
        select.disabled = locked && !gate;
    }
    async function prepare() {
        locked = true;
        const old = state.pokemonId;
        state.pokemonId = evolve(old, state.level, data.evolutions.starters, data.pokemon);
        if (old !== state.pokemonId) {
            log.textContent = `${data.pokemon[old].name} evoluiu para ${data.pokemon[state.pokemonId].name}!`;
            player.querySelector('strong').textContent = data.pokemon[state.pokemonId].name;
            actors.get(player)?.stop();
            const c = document.createElement('canvas');
            player.querySelector('canvas').replaceWith(c);
            player.classList.remove('fainted');
            const a = battleSprite(c, state.pokemonId, 'right');
            actors.set(player, a);
            a.idle();
            persist();
            await new Promise(r => setTimeout(r, 1400));
        }
        if (disposed)
            return;
        for (const id of pendingMoves(state, data)) {
            await chooseMove(app, state, data, id);
            persist();
        }
        persist();
        if (!disposed)
            start();
    }
    function start() {
        const area = route.name.toLowerCase();
        q('.arena').dataset.scene = stage().type !== 'wild' ? 'gym' : /forest|floresta/.test(area) ? 'forest' : /cave|caverna|moon|tunnel|road|seafoam/.test(area) ? 'cave' : /19|20|21/.test(area) ? 'water' : 'grass';
        for (const a of actors.values())
            a.stop();
        actors.clear();
        locked = false;
        enemy = resume && data.pokemon[resume.enemy] ? resume.enemy : stage().type === 'wild' ? evolve(pick(), state.level, data.evolutions.enemies, data.pokemon) : pick();
        q('header p').textContent = `Tópico ${topic().id}: ${topic().topic} · ${route.name}`;
        renderBadges(q('.badge-hud'), state.badges, data.badges);
        battleLevel = resume?.battleLevel || state.level;
        pendingLevels = resume?.pendingLevels || 0;
        battle = resume?.battle || createBattle(battleLevel, config);
        if (!resume)
            battle.playerHp = Math.max(1, Math.min(battle.maxHp, carry ?? battle.maxHp));
        resume = null;
        xpHud();
        q('.question-box h2').textContent = `Encontro ${encounter + 1}/${route.battles}`;
        player.querySelector('strong').textContent = data.pokemon[state.pokemonId].name;
        foe.querySelector('strong').textContent = data.pokemon[enemy].name;
        for (const [el, id] of [
            [
                player, state.pokemonId
            ], [
                foe, enemy
            ]
        ]) {
            const c = document.createElement('canvas');
            el.querySelector('canvas').replaceWith(c);
            el.classList.remove('fainted');
            const a = battleSprite(c, id, el === player ? 'right' : 'left');
            actors.set(el, a);
            a.idle();
        }
        stats();
        refreshMoves();
        next.hidden = true;
        log.textContent = stage().type === 'wild' ? `Um ${data.pokemon[enemy].name} selvagem apareceu!` : `${trainer().name} enviou ${data.pokemon[enemy].name}!`;
        if (completed) {
            finishCampaign();
        }
        else if (gate || ((stage().type === 'gym' || (stage().type !== 'wild' && trainer().rank)) && encounter === 0 && entered !== `${topicIndex}:${stageIndex}:${repeats}`)) {
            entrance();
        }
        else if (review) {
            showReview();
        }
        else if (battle.status !== 'active') {
            showResult(0);
        }
        else {
            prompt();
        }
        panel();
        persist();
    }
    async function hit(selected, item) {
        const correct = selected === item.correct;
        if (locked || disposed || battle.status !== 'active')
            return;
        locked = true;
        mark(item, selected);
        const attacker = correct ? player : foe;
        const target = correct ? foe : player;
        const move = correct ? data.moves[state.activeMove] : null;
        const type = correct ? (data.api?.moves?.[state.activeMove]?.type || move?.type || 'normal') : typesOf(data, enemy)[0];
        const rawMult = effectiveness(type, typesOf(data, correct ? enemy : state.pokemonId));
        const mult = rawMult;
        panel();
        actors.get(attacker).attack([
            'fire', 'water', 'grass', 'electric', 'ice', 'psychic'
        ].includes(type));
        log.textContent = correct ? `${data.pokemon[state.pokemonId].name} usou ${data.moves[state.activeMove]?.name ?? 'Ataque'}!` : `${data.pokemon[enemy].name} contra-atacou!`;
        await attackEffect(q('.arena'), attacker, target, type, move);
        if (disposed)
            return;
        const damage = Math.floor(battle.damage * mult);
        if (correct)
            battle.enemyHp = Math.max(0, battle.enemyHp - damage);
        else
            battle.playerHp = Math.max(0, battle.playerHp - damage);
        battle.status = battle.enemyHp === 0 ? 'won' : battle.playerHp === 0 ? 'lost' : 'active';
        log.textContent += ` ${damage} dano · ${mult}x`;
        if (!correct)
            review = {
                index: question,
                selected
            };
        question++;
        let gained = correct ? reward(config.xp.correct) : 0;
        if (battle.status === 'won') {
            state.money += stage().type === 'wild' ? 50 : 100;
            if (encounter + 1 === route.battles && stage().type !== 'wild') {
                state.money += stage().type === 'gym' ? 500 : trainer().rank === 'elite' ? 1000 : trainer().rank === 'champion' ? 5000 : stage().trainer === 'mewtwo' ? 10000 : 0;
            }
            gained += reward(stage().type === 'wild' ? config.xp.wild : config.xp.trainer);
            if (encounter + 1 === route.battles && stage().type === 'gym' && !state.badges.includes(trainer().badge)) {
                state.badges.push(trainer().badge);
                gained += reward(config.xp.gym);
                renderBadges(q('.badge-hud'), state.badges, data.badges, trainer().badge);
            }
            if (encounter + 1 === route.battles && stage().type !== 'wild' && trainer().rank && !state.bossRewards.includes(stage().trainer)) {
                state.bossRewards.push(stage().trainer);
                gained += reward(config.xp[trainer().rank]);
            }
        }
        stats();
        panel();
        if (correct)
            log.textContent += ` +${gained} XP`;
        persist();
        actors.get(attacker).idle();
        if (battle.status === 'active') {
            actors.get(target).hurt();
            await new Promise(r => setTimeout(r, 250));
            if (disposed)
                return;
            actors.get(target).idle();
        }
        else {
            actors.get(target).faint();
            target.classList.add('fainted');
        }
        if (!correct) {
            showReview();
            return;
        }
        await new Promise(r => setTimeout(r, 650));
        if (disposed)
            return;
        q('.answer-feedback').hidden = true;
        if (battle.status === 'active') {
            locked = false;
            refreshMoves();
            prompt();
            return;
        }
        showResult(gained);
    }
    function finishCampaign() {
        q('.answer-feedback').hidden = true;
        completed = true;
        locked = false;
        answers.replaceChildren();
        q('.question-text').textContent = 'Campanha concluída! Mewtwo derrotado!';
        log.textContent = 'Parabéns! Você conquistou Kanto.';
        next.hidden = false;
        next.textContent = 'Revisar campanha (50% XP)';
        next.onclick = () => {
            completed = false;
            repeats++;
            topicIndex = stageIndex = encounter = question = 0;
            route = getRoute();
            battle = null;
            persist();
            prepare();
        };
        persist();
    }
    function restore() {
        const lives = state.lives - 1;
        const cp = state.checkpoint;
        if (lives <= 0) {
            const starter = data.starters.find(x => String(x.id) === String(state.starterId));
            Object.assign(state, {
                pokemonId: starter.id,
                level: 1,
                xp: 0,
                activeMove: starter.starterMove,
                learnedMoves: [
                    starter.starterMove
                ],
                money: 0,
                bag: {},
                badges: [],
                bossRewards: [],
                lives: 3
            });
            topicIndex = stageIndex = encounter = question = repeats = 0;
            entered = '';
            state.checkpoint = null;
        }
        else {
            Object.assign(state, JSON.parse(JSON.stringify(cp.player)), {
                lives
            });
            ({
                topicIndex,
                stageIndex,
                encounter,
                question,
                entered
            } = cp);
        }
        carry = config.hpBase + (state.level - 1) * config.hpPerLevel;
        state.hp = carry;
        state.checkpoint ??= {
            topicIndex,
            stageIndex,
            encounter,
            question,
            entered,
            player: snapshot()
        };
        route = getRoute();
        battle = null;
        review = null;
        gate = false;
        pendingLevels = 0;
        persist();
        prepare();
    }
    function showResult(gained) {
        q('.answer-feedback').hidden = true;
        answers.replaceChildren();
        q('.question-text').textContent = battle.status === 'won' ? 'Vitória!' : 'Derrota!';
        log.textContent = (battle.status === 'won' ? `Inimigo derrotado. +${gained} XP` : 'Seu Pokémon desmaiou.') + (pendingLevels ? ` Subiu ${pendingLevels} nível(is)! Lv. ${state.level}.` : '');
        locked = false;
        refreshMoves();
        panel();
        next.hidden = false;
        next.textContent = battle.status === 'lost' ? (state.lives === 1 ? 'Reiniciar campanha' : 'Voltar ao checkpoint') : encounter + 1 < route.battles ? 'Próximo encontro' : 'Próxima área';
        next.onclick = () => {
            if (locked)
                return;
            if (battle.status === 'lost') {
                restore();
                return;
            }
            next.disabled = true;
            const gymDone = stage().type === 'gym' && encounter + 1 === route.battles;
            carry = battle.playerHp;
            if (battle.status === 'won') {
                encounter++;
                if (encounter >= route.battles) {
                    encounter = 0;
                    stageIndex++;
                    if (stageIndex >= topic().stages.length) {
                        stageIndex = 0;
                        topicIndex++;
                        question = 0;
                    }
                    if (topicIndex >= data.campaign.length) {
                        topicIndex = data.campaign.length - 1;
                        stageIndex = topic().stages.length - 1;
                        encounter = 0;
                        finishCampaign();
                        next.disabled = false;
                        return;
                    }
                    route = getRoute();
                }
            }
            if (gymDone) {
                state.lives = 3;
                carry = config.hpBase + (state.level - 1) * config.hpPerLevel;
                state.hp = carry;
                state.checkpoint = {
                    topicIndex,
                    stageIndex,
                    encounter,
                    question,
                    entered,
                    player: snapshot()
                };
            }
            battle = null;
            persist();
            prepare().finally(() => {
                next.disabled = false;
            });
        };
    }
    q('.move-select').onchange = e => {
        if ((!locked || gate) && state.learnedMoves.includes(e.target.value)) {
            state.activeMove = e.target.value;
            persist();
        }
    };
    q('.exit').onclick = () => {
        if (confirm('Voltar à seleção e apagar o inicial salvo?')) {
            disposed = true;
            for (const a of actors.values())
                a.stop();
            onExit();
        }
    };
    if (resume || completed)
        start();
    else
        prepare();
}
