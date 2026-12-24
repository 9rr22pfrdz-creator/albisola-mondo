// Menu dei negozi (gt46): cosa si vende e cosa succede comprando, per categoria. Una funzione per categoria dà la definizione
// per js/shopmenu.js; C è il contesto del gioco (G, hero, ARM, addMoney, audio, flash, help, writeSave, talk, eat). Gli stessi
// dati servono alle schede della mappa (main.js poiInfo): una sola fonte.
import { ARMS, ORDER } from './weapons.js?v=gt65';
import { dealerMenu } from './dealer.js?v=gt65';
import { modaMenu } from './clothes.js?v=gt65';
import { cureMenu } from './salon.js?v=gt65';
import { homeMenu } from './home.js?v=gt65';

// ---- armerie (gt44): l'arma con la sua dotazione di colpi, poi i colpi a pacchi come quelli che si trovano in giro
export const GUNP = { bat: [30, 0], pistol: [200, 40], smg: [500, 100], shotgun: [600, 80], grenade: [250, 250], molotov: [150, 150], rocket: [2000, 600] };
export const GUNSUB = { bat: 'In legno, per chi non spara', pistol: 'Con 48 colpi', smg: 'Con 120 colpi', shotgun: 'Con 18 cartucce', grenade: 'Sei granate', molotov: 'Sei bottiglie', rocket: 'Con 4 razzi' };
export const AMMON = { pistol: 'Colpi per la pistola', smg: 'Colpi per la mitraglietta', shotgun: 'Cartucce per il fucile', grenade: 'Altre granate', molotov: 'Altre molotov', rocket: 'Razzi' };
const r5 = (v) => Math.max(5, Math.round(v / 5) * 5);

function gunMenu(C, shop) {
  const { ARM, hero, G } = C; let page = 'buy';
  const vestPrice = () => r5(30 + (100 - hero.armor) * 0.9);
  const sellPrice = (k) => {   // usato: circa un terzo del nuovo, più i colpi in più
    const [buy, ammo] = GUNP[k], A = ARMS[k];
    if (k === 'bat') return 10;
    if (A.throw) return r5(ARM.inv[k] / A.give * buy * 0.4);
    return r5(buy * 0.35 + Math.max(0, ARM.inv[k] - A.give) / A.give * ammo * 0.3);
  };
  return {
    title: shop.n,
    tip: ['armeria2', 'Scegli cosa comprare: un\'arma nuova arriva con i suoi colpi, poi i colpi si comprano a pacchi. Il giubbotto si rinnova. Le tue armi le puoi anche vendere.', 9],
    caption: () => (page === 'sell' ? 'Vendi le tue armi' : ''),
    hint: () => (page === 'sell' ? '↑↓ scegli · Invio vendi · Esc indietro' : '↑↓ scegli · Invio compra · Esc esci'),
    back: () => (page === 'sell' ? ((page = 'buy'), true) : false),
    items() {
      if (page === 'sell') {
        const L = ORDER.filter((k) => k !== 'fist' && ARM.has(k)).map((k) => ({ id: 'sell:' + k, t: ARMS[k].n, p: sellPrice(k), plus: true, sub: k === 'bat' ? 'Usata' : ARMS[k].throw ? `Ne hai ${ARM.inv[k]}` : `Con i tuoi ${ARM.inv[k]} colpi` }));
        if (!L.length) L.push({ id: 'none', t: 'Non hai armi da vendere', p: 0, sub: 'Le armi si comprano qui o si trovano in giro', off: true });
        L.push({ id: 'back', t: 'Indietro', p: 0, sub: 'Torna agli acquisti' });
        return L;
      }
      const L = [];
      for (const k of ['pistol', 'smg', 'shotgun', 'bat', 'grenade', 'molotov', 'rocket']) {
        const A = ARMS[k], [buy, ammo] = GUNP[k];
        if (!ARM.has(k)) L.push({ id: 'buy:' + k, t: A.n, p: buy, sub: GUNSUB[k] });
        else if (k === 'bat') L.push({ id: 'buy:bat', t: A.n, p: 0, sub: 'Ce l\'hai già', off: true });
        else { const full = !ARM.wants(k); L.push({ id: 'ammo:' + k, t: AMMON[k], p: ammo, sub: full ? 'Ne porti già il massimo' : `+${A.give} · ne hai ${ARM.inv[k]}`, off: full }); }
      }
      const vf = hero.armor >= 99.5;
      L.push({ id: 'vest', t: 'Giubbotto antiproiettile', p: vf ? 0 : vestPrice(), sub: vf ? 'Il tuo è ancora integro' : hero.armor > 0 ? `Nuovo al posto del tuo (${Math.ceil(hero.armor)})` : 'Prende i colpi al posto tuo', off: vf });
      L.push({ id: 'sell', t: 'Vendi le tue armi', p: 0, sub: 'Il commesso le compra usate' });
      L.push({ id: 'exit', t: 'Esci', p: 0, sub: 'Torna in strada' });
      return L;
    },
    pick(it, M) {
      if (it.id === 'sell') { page = 'sell'; M.sel = 0; return; }
      if (it.id === 'back') { page = 'buy'; M.sel = 0; return; }
      const [op, k] = it.id.split(':');
      if (op === 'sell') {
        ARM.inv[k] = 0; if (k in ARM.clip) ARM.clip[k] = 0; if (ARM.cur === k) { ARM.cur = 'fist'; ARM.lock = null; ARM.rl = 0; }
        C.addMoney(it.p, 'vendita'); C.audio.cash(); G.st.sold = (G.st.sold || 0) + 1;
      } else {
        if (G.money < it.p) { C.flash('Non hai abbastanza soldi (' + it.p + ' €)'); return; }
        if (op === 'vest') { hero.armor = 100; C.audio.pickup('armor'); }
        else { ARM.give(k); C.audio.pickup('arm'); if (op === 'buy') C.help.tip('armi', C.tipArmi(), 12); }
        C.addMoney(-it.p, op === 'ammo' ? 'colpi' : op === 'vest' ? 'giubbotto' : ARMS[k].n.toLowerCase()); G.st.bought = (G.st.bought || 0) + 1;
      }
      C.talk(1.2); C.writeSave();
    },
  };
}

// ---- bar e ristoranti: listino per tipo di locale (p euro, h salute; h = 100: salute al massimo)
export const FOOD = {
  bar: [['Caffè', 2, 5], ['Cappuccino e brioche', 4, 12], ['Focaccia', 3, 15], ['Tramezzino', 4, 20], ['Panino', 6, 30], ['Spremuta', 4, 10]],
  pub: [['Hamburger', 10, 45], ['Patatine', 4, 15], ['Bibita', 3, 8]],
  pastry: [['Pasticcini', 6, 20], ['Brioche', 2, 8], ['Caffè', 2, 5]],
  restaurant: [['Antipasto di mare', 10, 30], ['Trofie al pesto', 12, 45], ['Frittura di pesce', 16, 55], ['Menu completo', 28, 100]],
  pizzeria: [['Farinata', 4, 15], ['Focaccia al formaggio', 8, 35], ['Pizza margherita', 7, 40], ['Pizza capricciosa', 9, 50]],
  fast_food: [['Panino', 6, 30], ['Patatine', 3, 12], ['Menu', 10, 50]],
  ice_cream: [['Cono', 3, 10], ['Coppa', 5, 18], ['Granita', 3, 10]],
};
FOOD.cafe = FOOD.coffee = FOOD.bar;
export const KINDN = { bar: 'Bar', cafe: 'Bar', coffee: 'Bar', pastry: 'Pasticceria', pub: 'Pub', restaurant: 'Ristorante', pizzeria: 'Pizzeria', fast_food: 'Fast food', ice_cream: 'Gelateria', armeria: 'Armeria' };
export const foodList = (k) => FOOD[k] || FOOD.bar;
// cosa ha in mano chi mangia o beve (js/rooms.js holdItem): tazzina, bicchiere, cono, fetta di pizza, patatine, forchetta, panino
export const itemOf = (t) => (/Caffè|Cappuccino/.test(t) ? 'cup' : /Spremuta|Bibita|Granita/.test(t) ? 'glass' : /Cono|Coppa/.test(t) ? 'cone' : /Pizza|Farinata|Focaccia al/.test(t) ? 'slice'
  : /Patatine/.test(t) ? 'fries' : /Antipasto|Trofie|Frittura|Menu completo/.test(t) ? 'fork' : 'food');

function foodMenu(C, shop) {
  const { hero, G } = C;
  return {
    title: shop.n,
    tip: ['bar2', 'Mangiare e bere rimettono in sesto: la salute sale di quanto scritto accanto al prezzo.', 8],
    hint: () => '↑↓ scegli · Invio ordina · Esc esci',
    items() {
      const full = hero.hp >= 100;
      const L = foodList(shop.k).map(([t, p, h], i) => ({ id: 'food:' + i, t, p, h, sub: full ? 'Sei già in forma' : G.money < p ? 'Non hai abbastanza soldi' : h >= 100 ? 'Salute al massimo' : `Salute +${h}`, off: full || G.money < p }));
      L.push({ id: 'exit', t: 'Esci', p: 0, sub: 'Torna in strada' });
      return L;
    },
    pick(it, M) {
      const gain = Math.min(100 - hero.hp, it.h); if (gain <= 0 || G.money < it.p) return;
      C.addMoney(-it.p, it.t.toLowerCase()); C.eat(itemOf(it.t), gain); G.st.meals = (G.st.meals || 0) + 1;
      M.busy = 1.6; C.talk(0.8); C.writeSave();
    },
  };
}

export const MENUS = { armi: gunMenu, bar: foodMenu, cibo: foodMenu, auto: dealerMenu, moda: modaMenu, cura: cureMenu, casa: homeMenu };   // case: js/home.js   // concessionari: js/dealer.js; vestiti: js/clothes.js; parrucchieri: js/salon.js
