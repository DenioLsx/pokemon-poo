const rows = {
    normal: [
        '', 'rock steel', 'ghost'
    ],
    fire: [
        'grass ice bug steel', 'fire water rock dragon', ''
    ],
    water: [
        'fire ground rock', 'water grass dragon', ''
    ],
    electric: [
        'water flying', 'electric grass dragon', 'ground'
    ],
    grass: [
        'water ground rock', 'fire grass poison flying bug dragon steel', ''
    ],
    ice: [
        'grass ground flying dragon', 'fire water ice steel', ''
    ],
    fighting: [
        'normal ice rock dark steel', 'poison flying psychic bug fairy', 'ghost'
    ],
    poison: [
        'grass fairy', 'poison ground rock ghost', 'steel'
    ],
    ground: [
        'fire electric poison rock steel', 'grass bug', 'flying'
    ],
    flying: [
        'grass fighting bug', 'electric rock steel', ''
    ],
    psychic: [
        'fighting poison', 'psychic steel', 'dark'
    ],
    bug: [
        'grass psychic dark', 'fire fighting poison flying ghost steel fairy', ''
    ],
    rock: [
        'fire ice flying bug', 'fighting ground steel', ''
    ],
    ghost: [
        'psychic ghost', 'dark', 'normal'
    ],
    dragon: [
        'dragon', 'steel', 'fairy'
    ],
    dark: [
        'psychic ghost', 'fighting dark fairy', ''
    ],
    steel: [
        'ice rock fairy', 'fire water electric steel', ''
    ],
    fairy: [
        'fighting dragon dark', 'fire poison steel', ''
    ]
};
export function effectiveness(type, types) {
    const r = rows[type] || rows.normal;
    return types.reduce((m, t) => m * (r[2].split(' ').includes(t) ? 0 : r[0].split(' ').includes(t) ? 2 : r[1].split(' ').includes(t) ? .5 : 1), 1);
}
export const items = [
    [
        'potion', 'Poção', 20, 100
    ], [
        'super-potion', 'Super Poção', 50, 250
    ], [
        'hyper-potion', 'Hiper Poção', 200, 600
    ], [
        'max-potion', 'Poção Máxima', Infinity, 1000
    ]
];
export const gyms = {
    brock: [
        'Pedra', '#a99878'
    ],
    misty: [
        'Água', '#36bdf5'
    ],
    surge: [
        'Elétrico', '#f4d343'
    ],
    erika: [
        'Planta', '#83cf65'
    ],
    koga: [
        'Veneno', '#bb70db'
    ],
    sabrina: [
        'Psíquico', '#ed80c5'
    ],
    blaine: [
        'Fogo', '#ff7438'
    ],
    giovanni: [
        'Terra', '#c99b59'
    ]
};
export function typesOf(data, id) {
    return data.api?.pokemon?.[id]?.types || localTypes[id] || data.pokemon[id]?.types || [
        data.pokemon[id]?.type || 'normal'
    ];
}
const groups = {
    'normal flying': [
        16, 17, 18, 21, 22, 84, 85
    ],
    'bug flying': [
        12, 123
    ],
    'bug poison': [
        13, 14, 15, 48, 49
    ],
    'poison flying': [
        41, 42
    ],
    'rock ground': [
        74, 75, 76, 95
    ],
    'fighting': [
        56, 57, 66, 67, 68, 106, 107
    ],
    'psychic': [
        63, 64, 65, 96, 97, 150, 202
    ],
    'water flying': [
        130
    ],
    'dragon flying': [
        149
    ],
    'dragon': [
        147, 148
    ],
    'poison': [
        23, 24, 29, 30, 32, 33, 88, 89, 109, 110
    ],
    'ground': [
        27, 28, 51, 104, 105
    ],
    'grass poison': [
        1, 2, 3, 43, 44, 45, 70, 71
    ],
    'bug grass': [
        46, 47
    ],
    'water poison': [
        72, 73
    ],
    'electric steel': [
        81, 82
    ],
    'electric': [
        25, 26, 100, 101
    ],
    'ghost poison': [
        92, 93, 94
    ],
    'water ice': [
        87, 91, 131
    ],
    'water': [
        7, 8, 9, 54, 55, 60, 61, 86, 90, 98, 116, 117, 120, 129, 258, 656, 657
    ],
    'fire': [
        4, 5, 37, 58, 59, 77, 78, 255, 653, 654
    ],
    'ground rock': [
        111, 112
    ],
    'fairy': [
        35
    ],
    'normal fairy': [
        39
    ],
    'grass psychic': [
        102, 103
    ],
    'grass': [
        114, 252, 253, 254, 650, 651
    ],
    'water psychic': [
        80, 121
    ],
    'psychic fairy': [
        122
    ],
    'ice psychic': [
        124
    ],
    'ice flying': [
        144
    ],
    'fire flying': [
        6, 146
    ],
    'poison ground': [
        31, 34
    ],
    'rock flying': [
        142
    ],
    'bug': [
        10, 11
    ],
    'normal': [
        19, 20, 52, 53, 113, 115, 128, 132, 143
    ],
    'fire fighting': [
        256, 257
    ],
    'water ground': [
        259, 260
    ],
    'fire psychic': [
        655
    ],
    'grass fighting': [
        652
    ],
    'water dark': [
        658
    ]
};
export const localTypes = Object.fromEntries(Object.entries(groups).flatMap(([types, ids]) => ids.map(id => [
    id, types.split(' ')
])));
