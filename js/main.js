import { showSelection } from './ui/starter-selection.js';
import { showBattle } from './ui/battle-screen.js';
const app = document.querySelector('#app');
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = 'css/battle.css';
document.head.append(css);
async function load(name) {
    const r = await fetch(`data/${name}.json`);
    if (!r.ok)
        throw Error(`${name}: HTTP ${r.status}`);
    return r.json();
}
try {
    const names = [
        'starters', 'pokemon', 'moves', 'progression', 'routes', 'evolutions', 'learnsets', 'campaign', 'trainers', 'badges'
    ];
    const data = Object.fromEntries(await Promise.all(names.map(async (n) => [
        n, await load(n)
    ])));
    try {
        data.api = await load("pokeapi-cache");
    }
    catch { }
    data.questions = Object.fromEntries(await Promise.all(data.campaign.map(async (t) => [
        t.questions, await load(`questions/${t.questions.replace(/\.json$/, '')}`)
    ])));
    const select = () => showSelection(app, {
        ...data,
        onStart: state => showBattle(app, data, state, () => {
            localStorage.removeItem('pokemon-poo-starter-v1');
            select();
        })
    });
    select();
}
catch (e) {
    app.textContent = `Não foi possível carregar os dados: ${e.message}`;
}
