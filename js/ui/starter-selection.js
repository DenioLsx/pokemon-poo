const KEY = 'pokemon-poo-starter-v1';
const labels = {
    fire: 'Fogo',
    water: 'Água',
    grass: 'Planta'
};
export async function sprite(canvas, id) {
    const base = `assets/pokemon/${id}/`;
    try {
        const r = await fetch(base + 'AnimData.xml');
        if (!r.ok)
            throw Error();
        const xml = new DOMParser().parseFromString(await r.text(), 'application/xml');
        const anims = [
            ...xml.querySelectorAll('Anim')
        ];
        const name = a => a.querySelector('Name')?.textContent;
        let a = anims.find(a => name(a) === 'Idle') || anims.find(a => name(a) === 'Walk');
        const seen = new Set();
        while (a?.querySelector('CopyOf')) {
            if (seen.has(a))
                throw Error();
            seen.add(a);
            const target = a.querySelector('CopyOf').textContent;
            a = anims.find(x => name(x) === target);
        }
        if (!a)
            throw Error();
        const w = Number(a.querySelector('FrameWidth')?.textContent);
        const h = Number(a.querySelector('FrameHeight')?.textContent);
        if (!w || !h)
            throw Error();
        const img = new Image();
        img.src = base + name(a) + '-Anim.png';
        await img.decode();
        const ctx = canvas.getContext('2d');
        canvas.width = 240;
        canvas.height = 160;
        ctx.imageSmoothingEnabled = false;
        const scale = Math.max(1, Math.min(4, Math.floor(Math.min(220 / w, 150 / h))));
        const durations = [
            ...a.querySelectorAll('Durations > Duration')
        ].map(x => Math.max(1, Number(x.textContent) || 1));
        const count = Math.min(Math.floor(img.width / w), durations.length || 1);
        if (count < 1)
            throw Error();
        let frame = 0;
        function draw() {
            if (!canvas.isConnected)
                return;
            ctx.clearRect(0, 0, 240, 160);
            ctx.drawImage(img, frame * w, 0, w, h, (240 - w * scale) / 2, (160 - h * scale) / 2, w * scale, h * scale);
            frame = (frame + 1) % count;
            setTimeout(draw, (durations[(frame + count - 1) % count] || 8) * 1000 / 60);
        }
        draw();
    }
    catch {
        const ctx = canvas.getContext('2d');
        canvas.width = 240;
        canvas.height = 160;
        ctx.fillStyle = '#fff';
        ctx.font = '15px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('Sprite pendente', 120, 85);
    }
}
export function showSelection(app, { starters, pokemon, moves, progression, onStart }) {
    let selected = null;
    function render() {
        app.innerHTML = '<header><h1>Pokémon POO</h1><p>Escolha seu parceiro para a jornada de Kanto.</p></header>';
        const buttons = [];
        for (const region of [
            'kanto', 'hoenn', 'kalos'
        ]) {
            const section = document.createElement('section');
            section.className = 'region';
            section.innerHTML = `<h2>${region}</h2><div class="cards"></div>`;
            for (const type of [
                'fire', 'water', 'grass'
            ]) {
                const s = starters.find(x => x.region === region && x.type === type);
                if (!s)
                    continue;
                const b = document.createElement('button');
                b.className = `starter ${type}`;
                b.setAttribute('aria-pressed', String(selected?.id === s.id));
                b.innerHTML = `<canvas class="sprite" aria-hidden="true"></canvas><strong>${pokemon[s.id].name}</strong><small>${labels[type]}${s.shiny ? ' · Shiny ✦' : ''}</small>`;
                b.onclick = () => {
                    selected = s;
                    buttons.forEach(([el, x]) => el.setAttribute('aria-pressed', String(x.id === s.id)));
                    confirm.disabled = false;
                    confirm.textContent = `Escolher ${pokemon[s.id].name}`;
                };
                buttons.push([
                    b, s
                ]);
                section.lastElementChild.append(b);
                sprite(b.querySelector('canvas'), s.id);
            }
            app.append(section);
        }
        const footer = document.createElement('div');
        footer.className = 'actions';
        const confirm = document.createElement('button');
        confirm.className = 'primary';
        confirm.disabled = !selected;
        confirm.textContent = selected ? `Escolher ${pokemon[selected.id].name}` : 'Selecione um inicial';
        confirm.onclick = () => {
            const state = {
                starterId: selected.id,
                pokemonId: selected.id,
                shiny: selected.shiny,
                level: 1,
                xp: 0,
                hp: progression.hpBase,
                activeMove: selected.starterMove,
                learnedMoves: [
                    selected.starterMove
                ]
            };
            try {
                localStorage.setItem(KEY, JSON.stringify(state));
                onStart(state);
            }
            catch (e) {
                alert('Não foi possível salvar: ' + e.message);
            }
        };
        footer.append(confirm);
        app.append(footer);
    }
    function summary(state) {
        app.innerHTML = `<section class="summary"><h1>${pokemon[state.pokemonId].name}${state.shiny ? ' ✦' : ''}</h1><canvas class="sprite" style="max-width:240px"></canvas><p>Lv. ${state.level} · HP ${state.hp}/${progression.hpBase} · XP ${state.xp}</p><p>Ataque: ${moves[state.activeMove]?.name || state.activeMove}</p><p>Parceiro salvo. Motor de batalha ainda em desenvolvimento.</p><button class="secondary">Voltar à seleção</button></section>`;
        sprite(app.querySelector('canvas'), state.pokemonId);
        app.querySelector('button').onclick = render;
    }
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (saved && pokemon[saved.pokemonId]) {
            onStart(saved);
            return;
        }
    }
    catch { }
    render();
}
