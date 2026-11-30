export function chooseMove(app, state, data, id) {
    return new Promise(resolve => {
        const dialog = document.createElement('dialog');
        dialog.className = 'move-dialog';
        dialog.dataset.theme = data.starters.find(s => String(s.id) === String(state.starterId))?.type || 'water';
        const title = document.createElement('h2');
        title.textContent = 'Novo ataque: ' + data.moves[id].name;
        dialog.append(title);
        const base = data.progression.damageBase + (state.level - 1) * data.progression.damagePerLevel;
        for (const [label, moveId] of [
            [
                'Atual', state.activeMove
            ], [
                'Novo', id
            ]
        ]) {
            const move = data.moves[moveId];
            const type = data.api?.moves?.[moveId]?.type || move?.type || 'normal';
            const p = document.createElement('p');
            p.textContent = `${label}: ${move?.name || moveId} · ${type} · ${base} dano base`;
            dialog.append(p);
        }
        const note = document.createElement('p');
        note.textContent = 'O dano real depende da tipagem do adversário (0× a 4×).';
        dialog.append(note);
        function finish(equip) {
            if (equip)
                state.activeMove = id;
            if (!state.learnedMoves.includes(id))
                state.learnedMoves.push(id);
            dialog.close();
            dialog.remove();
            resolve();
        }
        for (const [label, equip] of [
            [
                'Aprender ' + data.moves[id].name, true
            ], [
                'Esquecer ' + data.moves[id].name, false
            ]
        ]) {
            const button = document.createElement('button');
            button.className = 'next';
            button.style.marginTop = '8px';
            button.textContent = label;
            button.onclick = () => finish(equip);
            dialog.append(button);
        }
        dialog.addEventListener('cancel', e => e.preventDefault());
        app.append(dialog);
        dialog.showModal();
    });
}
