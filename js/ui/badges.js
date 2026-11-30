const shapes = [
    [
        '#aab1bd', 'M19 3H45L61 19V45L45 61H19L3 45V19Z', 'M19 3L23 18H41L45 3M61 19L46 23V41L61 45M45 61L41 46H23L19 61M3 45L18 41V23L3 19M23 18L18 23M41 18L46 23M46 41L41 46M23 46L18 41'
    ],
    [
        '#45a9ed', 'M32 3C24 17 8 31 8 43A24 19 0 0 0 56 43C56 31 40 17 32 3Z', 'M19 40Q18 49 28 53'
    ],
    [
        '#f5b82f', 'M32 2L42 12L52 10L52 22L62 32L52 42L54 54L42 52L32 62L22 52L10 54L12 42L2 32L12 22L10 10L22 12Z', 'M22 18H42L46 22V42L42 46H22L18 42V22Z'
    ],
    [
        '#e77891', 'M32 3L40 15L53 10L50 24L62 32L50 40L53 54L40 50L32 62L24 50L11 54L14 40L2 32L14 24L11 10L24 15Z', 'M24 24H40V40H24Z'
    ],
    [
        '#e984b8', 'M32 18C10 -5 -9 22 9 39L32 60L55 39C73 22 54 -5 32 18Z', 'M12 23Q13 14 23 17'
    ],
    [
        '#e9bc44', 'M32 3A29 29 0 1 1 31.99 3Z', 'M32 16A16 16 0 1 1 31.99 16Z'
    ],
    [
        '#f27849', 'M12 4L23 17L32 3L43 17L55 4L51 25C75 57 34 72 13 54C0 43 5 27 12 20Z', 'M32 27L43 41L32 53L21 41Z'
    ],
    [
        '#6db85b', 'M32 2C14 2 12 16 22 20C4 22 6 37 21 38C6 49 20 58 28 51L28 62H36V51C44 58 58 49 43 38C58 37 60 22 42 20C52 16 50 2 32 2Z', 'M22 20Q32 28 42 20M21 38Q32 45 43 38'
    ]
];
export function renderBadges(el, owned, metadata, newId) {
    const ids = [
        'boulder', 'cascade', 'thunder', 'rainbow', 'soul', 'marsh', 'volcano', 'earth'
    ];
    el.innerHTML = `<h3>Insígnias de Kanto <small>${ids.filter(id => owned.includes(id)).length}/8</small></h3><div class="badge-grid">${ids.map((id, i) => {
        const [color, outline, detail] = shapes[i];
        const has = owned.includes(id);
        return `<div class="badge-slot ${has ? 'earned' : ''} ${id === newId ? 'new-badge' : ''}" title="${metadata[id].name}: ${has ? 'conquistada' : 'bloqueada'}"><svg role="img" aria-label="${metadata[id].name}: ${has ? 'conquistada' : 'bloqueada'}" viewBox="0 0 64 64"><path d="${outline}" fill="${has ? color : '#41464d'}" stroke="${has ? '#f1e8cf' : '#656b73'}" stroke-width="2" stroke-linejoin="round"/><path d="${detail}" fill="none" stroke="${has ? '#fff9' : '#555b63'}" stroke-width="2" stroke-linejoin="round"/></svg></div>`;
    }).join('')}</div>`;
}
