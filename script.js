/* =====================================================================
   My Baby's Little Learning World  –  script.js
   Plain JavaScript, no libraries.

   Contents
    1. Configuration
    2. Learning content (edit these lists to change what the baby sees)
    3. Small helpers
    4. Settings (saved in the browser)
    5. Media store (parent's own pictures + recordings, saved in IndexedDB)
    6. Sound engine (your MP3 files first, speech synthesis as fallback)
    7. Pictures (emoji placeholder -> your image files -> parent uploads)
    8. Effects (sparkles, confetti, praise)
    9. Router + navigation
   10. Home screen
   11. Learn viewer (alphabet, numbers, colours, animals …)
   12. Games
   13. Nursery rhymes
   14. Parents area
   15. Start-up
   ===================================================================== */
(function () {
  'use strict';

  /* ===================================================================
     1. CONFIGURATION
     =================================================================== */
  const CONFIG = {
    // When true, the app looks for your own files and uses them if they exist.
    // If a file is missing it quietly falls back to the emoji / speech voice.
    useImageFiles: true,
    useAudioFiles: true,

    imageDir: 'assets/images',   // assets/images/<category>/<item>.png
    imageExt: 'png',
    audioDir: 'assets/audio',    // assets/audio/<category>/<item>.mp3
    audioExt: 'mp3',

    storageKey: 'blw.settings.v1',
    mutedStepMs: 700,            // when muted, steps (counting, rhymes) still advance at this pace
    tapLockMs: 300,              // ignore a second tap on the same button within this time
    maxImagePx: 800,             // uploaded pictures are shrunk to this size to stay light
  };

  const PRAISE = ['Wonderful!', 'Great job!', 'Well done, little star!', 'Super!', 'Hooray!', 'You did it!', 'Amazing!'];
  const TRY_AGAIN = ['Try again!', 'Almost! Try again!', 'You can do it!'];

  /* ===================================================================
     2. LEARNING CONTENT
     Every item has: id (used in file names), name (shown + spoken),
     emoji (placeholder picture). Extra fields depend on the category.
     =================================================================== */

  /* --- Alphabet: [Letter, how to say the letter, example word, emoji] ---
     If your phone's voice says a letter oddly, change the 2nd value here. */
  const LETTERS = [
    ['A', 'Ay',  'Appa',      '👨'],
    ['B', 'Bee', 'Bhagavan',  '🙏'],
    ['C', 'See', 'Cat',       '🐱'],
    ['D', 'Dee', 'Dog',       '🐶'],
    ['E', 'Ee',  'Elephant',  '🐘'],
    ['F', 'Eff', 'Flower',    '🌸'],
    ['G', 'Jee', 'Grapes',    '🍇'],
    ['H', 'Aitch', 'Hand',    '✋'],
    ['I', 'Eye', 'Ice cream', '🍦'],
    ['J', 'Jay', 'Jelly',     '🍮'],
    ['K', 'Kay', 'Kite',      '🪁'],
    ['L', 'Ell', 'Lamp',      '🪔'],
    ['M', 'Em',  'Maha',      '👧'],
    ['N', 'En',  'Nanna',     '👨‍👧'],
    ['O', 'Oh',  'Owl',       '🦉'],
    ['P', 'Pee', 'Parents',   '👨‍👩‍👧'],
    ['Q', 'Cue', 'Queen',     '👸'],
    ['R', 'Ar',  'Rowdy',     '😎'],
    ['S', 'Ess', 'Smile',     '😊'],
    ['T', 'Tee', 'Time',      '⏰'],
    ['U', 'You', 'Umbrella',  '☂️'],
    ['V', 'Vee', 'Vote',      '🗳️'],
    ['W', 'Double you', 'Win', '🏆'],
    ['X', 'Ex',  'Xerox',     '🖨️'],
    ['Y', 'Why', 'Yellow',    '💛'],
    ['Z', 'Zee', 'Ziraffe',   '🦒'],
  ];
  const ALPHABET = LETTERS.map(([L, sayLetter, name, emoji]) => ({
    id: L.toLowerCase(), letter: L, lower: L.toLowerCase(), sayLetter, name, emoji,
  }));

  /* --- Numbers 1–20: [name, singular, plural, emoji] --- */
  const NUMBER_DATA = [
    ['One', 'apple', 'apples', '🍎'], ['Two', 'ball', 'balls', '⚽'], ['Three', 'star', 'stars', '⭐'],
    ['Four', 'flower', 'flowers', '🌸'], ['Five', 'chick', 'chicks', '🐥'], ['Six', 'balloon', 'balloons', '🎈'],
    ['Seven', 'strawberry', 'strawberries', '🍓'], ['Eight', 'fish', 'fish', '🐟'], ['Nine', 'butterfly', 'butterflies', '🦋'],
    ['Ten', 'cookie', 'cookies', '🍪'], ['Eleven', 'car', 'cars', '🚗'], ['Twelve', 'banana', 'bananas', '🍌'],
    ['Thirteen', 'teddy bear', 'teddy bears', '🧸'], ['Fourteen', 'sweet', 'sweets', '🍬'], ['Fifteen', 'ladybird', 'ladybirds', '🐞'],
    ['Sixteen', 'doughnut', 'doughnuts', '🍩'], ['Seventeen', 'rainbow', 'rainbows', '🌈'], ['Eighteen', 'turtle', 'turtles', '🐢'],
    ['Nineteen', 'cherry', 'cherries', '🍒'], ['Twenty', 'heart', 'hearts', '💖'],
  ];
  const NUMBERS = NUMBER_DATA.map(([name, one, many, emoji], i) => ({
    id: String(i + 1), num: i + 1, name, one, many, emoji,
  }));

  /* --- Colours: [id, name, hex, examples[[emoji, name]]] --- */
  const COLOURS = [
    ['red', 'Red', '#FF5A5F', [['🍎', 'apple'], ['🍓', 'strawberry'], ['🌹', 'rose']]],
    ['blue', 'Blue', '#4DA3FF', [['🐳', 'whale'], ['🫐', 'blueberry'], ['🦋', 'butterfly']]],
    ['green', 'Green', '#3CC47C', [['🐸', 'frog'], ['🥦', 'broccoli'], ['🍏', 'apple']]],
    ['yellow', 'Yellow', '#FFD93D', [['🍌', 'banana'], ['🌻', 'sunflower'], ['🐥', 'chick']]],
    ['orange', 'Orange', '#FF9F43', [['🍊', 'orange'], ['🥕', 'carrot'], ['🦊', 'fox']]],
    ['pink', 'Pink', '#FF8CC6', [['🌸', 'blossom'], ['🐷', 'piggy'], ['🍭', 'lollipop']]],
    ['purple', 'Purple', '#A56CF0', [['🍇', 'grapes'], ['🍆', 'brinjal'], ['🔮', 'magic ball']]],
    ['black', 'Black', '#2F2B36', [['🐈‍⬛', 'cat'], ['🎩', 'hat'], ['🕶️', 'sunglasses']]],
    ['white', 'White', '#FFFFFF', [['☁️', 'cloud'], ['⛄', 'snowman'], ['🥛', 'milk']]],
    ['brown', 'Brown', '#A0674B', [['🐻', 'bear'], ['🍫', 'chocolate'], ['🌰', 'nut']]],
  ].map(([id, name, hex, examples]) => ({ id, name, hex, examples }));

  /* --- Shapes: simple SVG drawings (viewBox 0 0 100 100) --- */
  const SHAPES = [
    ['circle', 'Circle', '#FF8FB8', '<circle cx="50" cy="50" r="42"/>', 50, [['⚽', 'ball'], ['🌕', 'moon'], ['🍪', 'cookie']]],
    ['square', 'Square', '#6FB8F7', '<rect x="10" y="10" width="80" height="80" rx="9"/>', 50, [['🎁', 'gift'], ['🧇', 'waffle'], ['🧊', 'ice cube']]],
    ['rectangle', 'Rectangle', '#5FD3A0', '<rect x="4" y="22" width="92" height="56" rx="9"/>', 50, [['🚪', 'door'], ['📱', 'phone'], ['📖', 'book']]],
    ['triangle', 'Triangle', '#FFC93C', '<path d="M50 10 L92 86 L8 86 Z"/>', 66, [['🍕', 'pizza'], ['⛺', 'tent'], ['🎺', 'party hat']]],
    ['star', 'Star', '#FFD84D', '<polygon points="50,6 62,37 95,38 69,58 78,92 50,72 22,92 31,58 5,38 38,37"/>', 52, [['🌟', 'star'], ['✨', 'sparkles'], ['⭐', 'twinkle']]],
    ['heart', 'Heart', '#FF6FAE', '<path d="M50 88 C8 58 4 30 25 18 C39 10 50 22 50 29 C50 22 61 10 75 18 C96 30 92 58 50 88 Z"/>', 46, [['❤️', 'heart'], ['💝', 'gift heart'], ['🧡', 'orange heart']]],
    ['oval', 'Oval', '#B393F0', '<ellipse cx="50" cy="50" rx="31" ry="43"/>', 50, [['🥚', 'egg'], ['🍉', 'watermelon'], ['🏈', 'rugby ball']]],
  ].map(([id, name, fill, markup, faceY, examples]) => ({ id, name, fill, markup, faceY, examples }));

  /* --- Picture categories: [id, name, emoji, optional sound word] --- */
  const pics = (rows) => rows.map(([id, name, emoji, sound]) => ({ id, name, emoji, sound }));

  const ANIMALS = pics([
    ['lion', 'Lion', '🦁', 'Roar!'], ['elephant', 'Elephant', '🐘', 'Paaaroo!'], ['tiger', 'Tiger', '🐯', 'Grrr!'],
    ['monkey', 'Monkey', '🐵', 'Ooh ooh ah ah!'], ['cow', 'Cow', '🐮', 'Moo!'], ['dog', 'Dog', '🐶', 'Woof woof!'],
    ['cat', 'Cat', '🐱', 'Meow!'], ['horse', 'Horse', '🐴', 'Neigh!'], ['rabbit', 'Rabbit', '🐰', 'Thump thump!'],
    ['giraffe', 'Giraffe', '🦒', 'Hum hum!'], ['pig', 'Pig', '🐷', 'Oink oink!'], ['sheep', 'Sheep', '🐑', 'Baa baa!'],
  ]);
  const BIRDS = pics([
    ['parrot', 'Parrot', '🦜', 'Hello!'], ['peacock', 'Peacock', '🦚', 'Kee-ow!'], ['duck', 'Duck', '🦆', 'Quack quack!'],
    ['owl', 'Owl', '🦉', 'Hoo hoo!'], ['crow', 'Crow', '🐦‍⬛', 'Caw caw!'], ['hen', 'Hen', '🐔', 'Cluck cluck!'],
    ['sparrow', 'Sparrow', '🐦', 'Tweet tweet!'], ['swan', 'Swan', '🦢', 'Honk!'], ['eagle', 'Eagle', '🦅', 'Screee!'],
    ['penguin', 'Penguin', '🐧', 'Honk honk!'],
  ]);
  const FRUITS = pics([
    ['apple', 'Apple', '🍎'], ['banana', 'Banana', '🍌'], ['mango', 'Mango', '🥭'], ['orange', 'Orange', '🍊'],
    ['grapes', 'Grapes', '🍇'], ['watermelon', 'Watermelon', '🍉'], ['strawberry', 'Strawberry', '🍓'],
    ['pineapple', 'Pineapple', '🍍'], ['pear', 'Pear', '🍐'], ['cherry', 'Cherries', '🍒'],
  ]);
  const VEGETABLES = pics([
    ['carrot', 'Carrot', '🥕'], ['tomato', 'Tomato', '🍅'], ['potato', 'Potato', '🥔'], ['broccoli', 'Broccoli', '🥦'],
    ['corn', 'Corn', '🌽'], ['cucumber', 'Cucumber', '🥒'], ['brinjal', 'Brinjal', '🍆'], ['onion', 'Onion', '🧅'],
    ['capsicum', 'Capsicum', '🫑'], ['mushroom', 'Mushroom', '🍄'],
  ]);
  const VEHICLES = pics([
    ['car', 'Car', '🚗', 'Beep beep!'], ['bus', 'Bus', '🚌', 'Honk honk!'], ['train', 'Train', '🚆', 'Choo choo!'],
    ['aeroplane', 'Aeroplane', '✈️', 'Whoosh!'], ['boat', 'Boat', '⛵'], ['bicycle', 'Bicycle', '🚲', 'Ring ring!'],
    ['truck', 'Truck', '🚚', 'Vroom!'], ['helicopter', 'Helicopter', '🚁', 'Whop whop!'], ['tractor', 'Tractor', '🚜', 'Putt putt!'],
    ['auto', 'Auto', '🛺', 'Beep beep!'], ['ambulance', 'Ambulance', '🚑', 'Nee naw!'], ['firetruck', 'Fire truck', '🚒', 'Nee naw!'],
  ]);
  const BODY = pics([
    ['eyes', 'Eyes', '👀'], ['nose', 'Nose', '👃'], ['mouth', 'Mouth', '👄'], ['ears', 'Ears', '👂'],
    ['hand', 'Hand', '✋'], ['foot', 'Foot', '🦶'], ['leg', 'Leg', '🦵'], ['arm', 'Arm', '💪'],
    ['tongue', 'Tongue', '👅'], ['teeth', 'Teeth', '🦷'],
  ]);
  const FAMILY = pics([
    ['mummy', 'Mummy', '👩'], ['daddy', 'Daddy', '👨'], ['baby', 'Baby', '👶'], ['grandma', 'Grandma', '👵'],
    ['grandpa', 'Grandpa', '👴'], ['brother', 'Brother', '👦'], ['sister', 'Sister', '👧'],
    ['uncle', 'Uncle', '🧔'], ['aunty', 'Aunty', '👩‍🦰'],
  ]);

  /* --- Category list: this order = the order on the Home screen ---
     type decides how the Learn viewer draws it:
       alphabet | numbers | colours | shapes | picture | rhymes (opens the Rhymes tab) */
  const CATEGORIES = [
    { id: 'alphabet',   title: 'ABC Alphabet',   emoji: '🔤', color: '#FFC8DD', accent: '#FF8FB8', type: 'alphabet', items: ALPHABET },
    { id: 'numbers',    title: 'Numbers',        emoji: '🔢', color: '#BDE0FE', accent: '#6FB8F7', type: 'numbers',  items: NUMBERS },
    { id: 'colours',    title: 'Colours',        emoji: '🎨', color: '#FFF1A8', accent: '#FFD84D', type: 'colours',  items: COLOURS },
    { id: 'animals',    title: 'Animals',        emoji: '🦁', color: '#BFF1D6', accent: '#5FD3A0', type: 'picture',  items: ANIMALS },
    { id: 'birds',      title: 'Birds',          emoji: '🦜', color: '#DCCBF7', accent: '#A98BE8', type: 'picture',  items: BIRDS },
    { id: 'fruits',     title: 'Fruits',         emoji: '🍎', color: '#FFD9C0', accent: '#FFA878', type: 'picture',  items: FRUITS },
    { id: 'vegetables', title: 'Vegetables',     emoji: '🥕', color: '#C8F0B8', accent: '#82D36A', type: 'picture',  items: VEGETABLES },
    { id: 'vehicles',   title: 'Vehicles',       emoji: '🚗', color: '#BDE0FE', accent: '#6FB8F7', type: 'picture',  items: VEHICLES },
    { id: 'shapes',     title: 'Shapes',         emoji: '🔷', color: '#FFC8DD', accent: '#FF8FB8', type: 'shapes',   items: SHAPES },
    { id: 'body',       title: 'Body Parts',     emoji: '🖐️', color: '#FFF1A8', accent: '#FFD84D', type: 'picture',  items: BODY },
    { id: 'family',     title: 'Family Members', emoji: '👨‍👩‍👧', color: '#DCCBF7', accent: '#A98BE8', type: 'picture',  items: FAMILY },
    { id: 'rhymes',     title: 'Nursery Rhymes', emoji: '🎵', color: '#BFF1D6', accent: '#5FD3A0', type: 'rhymes',   items: null },
  ];
  const catById = (id) => CATEGORIES.find((c) => c.id === id);

  /* --- Nursery rhymes (traditional, public domain). Add your own lines freely. --- */
  const RHYMES = [
    { id: 'twinkle', title: 'Twinkle Twinkle Little Star', emoji: '⭐', color: '#FFF1A8', lines: [
      'Twinkle, twinkle, little star,', 'How I wonder what you are!', 'Up above the world so high,',
      'Like a diamond in the sky.', 'Twinkle, twinkle, little star,', 'How I wonder what you are!'] },
    { id: 'baa', title: 'Baa Baa Black Sheep', emoji: '🐑', color: '#DCCBF7', lines: [
      'Baa, baa, black sheep, have you any wool?', 'Yes sir, yes sir, three bags full!',
      'One for the master, one for the dame,', 'And one for the little boy who lives down the lane.'] },
    { id: 'humpty', title: 'Humpty Dumpty', emoji: '🥚', color: '#FFD9C0', lines: [
      'Humpty Dumpty sat on a wall,', 'Humpty Dumpty had a great fall.',
      "All the king's horses and all the king's men,", "Couldn't put Humpty together again."] },
    { id: 'bus', title: 'The Wheels on the Bus', emoji: '🚌', color: '#BDE0FE', lines: [
      'The wheels on the bus go round and round,', 'Round and round, round and round.',
      'The wheels on the bus go round and round,', 'All through the town!'] },
    { id: 'spider', title: 'Itsy Bitsy Spider', emoji: '🕷️', color: '#FFC8DD', lines: [
      'The itsy bitsy spider climbed up the water spout.', 'Down came the rain and washed the spider out.',
      'Out came the sun and dried up all the rain,', 'And the itsy bitsy spider climbed up the spout again.'] },
    { id: 'boat', title: 'Row, Row, Row Your Boat', emoji: '⛵', color: '#BFF1D6', lines: [
      'Row, row, row your boat,', 'Gently down the stream.', 'Merrily, merrily, merrily, merrily,', 'Life is but a dream.'] },
    { id: 'macdonald', title: 'Old MacDonald Had a Farm', emoji: '🐮', color: '#C8F0B8', lines: [
      'Old MacDonald had a farm, E-I-E-I-O!', 'And on his farm he had a cow, E-I-E-I-O!',
      'With a moo moo here, and a moo moo there,', 'Here a moo, there a moo, everywhere a moo moo.',
      'Old MacDonald had a farm, E-I-E-I-O!'] },
    { id: 'jack', title: 'Jack and Jill', emoji: '⛰️', color: '#FFF1A8', lines: [
      'Jack and Jill went up the hill', 'To fetch a pail of water.', 'Jack fell down and broke his crown,', 'And Jill came tumbling after.'] },
  ];

  /* --- Objects used by the counting game --- */
  const COUNT_THINGS = [['🍎', 'apples'], ['⭐', 'stars'], ['🎈', 'balloons'], ['🐥', 'chicks'], ['🌸', 'flowers'], ['⚽', 'balls'], ['🍓', 'strawberries'], ['🦋', 'butterflies']];

  /* ===================================================================
     3. SMALL HELPERS
     =================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Tiny DOM builder: el('button', {class:'btn', 'data-act':'x'}, 'Text', childNode) */
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;           // only ever used with our own static markup
      else n.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false) n.append(c.nodeType ? c : document.createTextNode(c)); });
    return n;
  }

  /* ===================================================================
     4. SETTINGS  (small things, saved in localStorage)
     =================================================================== */
  const Settings = (() => {
    const defaults = () => ({ muted: false, volume: 1, rate: 0.85, voiceURI: '', hidden: [], labels: {} });
    let data = defaults();
    try { Object.assign(data, JSON.parse(localStorage.getItem(CONFIG.storageKey) || '{}')); } catch (e) { /* private mode: fine */ }
    const save = () => { try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(data)); } catch (e) { /* ignore */ } };
    return {
      get: (k) => data[k],
      set(k, v) { data[k] = v; save(); },
      reset() { data = defaults(); save(); },
    };
  })();

  const visibleCats = () => {
    const hidden = Settings.get('hidden') || [];
    const list = CATEGORIES.filter((c) => !hidden.includes(c.id));
    return list.length ? list : [CATEGORIES[0]];
  };
  const labelKey = (cat, item) => `${cat.id}/${item.id}`;
  const labelOf = (cat, item) => (Settings.get('labels') || {})[labelKey(cat, item)] || item.name;

  /* ===================================================================
     5. MEDIA STORE  (parent's own pictures and voice recordings)
     Saved in IndexedDB on this device only. Nothing is uploaded anywhere.
     Keys look like "animals/lion/image" and "animals/lion/audio".
     =================================================================== */
  const Media = (() => {
    const DB = 'blw-media', STORE = 'files';
    const urls = new Map();           // key -> blob: URL, kept in memory so drawing is instant
    let db = null;

    function open() {
      return new Promise((resolve) => {
        if (!('indexedDB' in window)) return resolve(null);
        try {
          const req = indexedDB.open(DB, 1);
          req.onupgradeneeded = () => req.result.createObjectStore(STORE);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    }
    async function init() {
      db = await open();
      if (!db) return;
      await new Promise((resolve) => {
        try {
          const req = db.transaction(STORE).objectStore(STORE).openCursor();
          req.onsuccess = () => {
            const cur = req.result;
            if (cur) { urls.set(cur.key, URL.createObjectURL(cur.value)); cur.continue(); } else resolve();
          };
          req.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    }
    const url = (key) => urls.get(key) || null;
    function put(key, blob) {
      if (urls.has(key)) URL.revokeObjectURL(urls.get(key));
      urls.set(key, URL.createObjectURL(blob));
      return new Promise((resolve) => {
        if (!db) return resolve(false);                   // works for this visit even without storage
        try {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).put(blob, key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      });
    }
    function remove(key) {
      if (urls.has(key)) { URL.revokeObjectURL(urls.get(key)); urls.delete(key); }
      return new Promise((resolve) => {
        if (!db) return resolve();
        try { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(key); tx.oncomplete = resolve; tx.onerror = resolve; } catch (e) { resolve(); }
      });
    }
    function clear() {
      urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear();
      return new Promise((resolve) => {
        if (!db) return resolve();
        try { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).clear(); tx.oncomplete = resolve; tx.onerror = resolve; } catch (e) { resolve(); }
      });
    }
    return { init, url, put, remove, clear };
  })();

  /** Shrinks an uploaded picture so phones stay fast. Returns a Blob. */
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const src = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, CONFIG.maxImagePx / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(src);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/webp', 0.88);
      };
      img.onerror = () => { URL.revokeObjectURL(src); reject(new Error('bad image')); };
      img.src = src;
    });
  }

  /* ===================================================================
     6. SOUND ENGINE
     Order of preference for every spoken part:
       1. a recording the parent added in the Parents area
       2. an MP3 in assets/audio/...   (see assets/audio/README.txt)
       3. the phone's built-in voice (speechSynthesis)
     Only one sound plays at a time: starting a new one stops the old one.
     Nothing ever plays by itself on page load.
     =================================================================== */

  /** Describes one thing to say. slot: 'name' | 'letter' | 'sound' | 'phrase' | '1','2'… (rhyme lines) */
  function part(text, catId, itemId, slot) {
    const base = `${CONFIG.audioDir}/${catId}/${itemId}${slot === 'name' ? '' : '-' + slot}.${CONFIG.audioExt}`;
    return { text, id: `${catId}/${itemId}`, slot, file: base };
  }
  /** A general sentence ("Wonderful!") – optional MP3 at assets/audio/phrases/<words>.mp3 */
  function phrase(text) {
    return { text, id: null, slot: 'phrase', file: `${CONFIG.audioDir}/phrases/${slug(text)}.${CONFIG.audioExt}` };
  }

  const Sound = (() => {
    const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
    const player = new window.Audio();            // ONE shared element: once unlocked on a phone it stays unlocked
    player.preload = 'auto';
    const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=';

    let token = 0;               // bumps every time sound is stopped/started; old sequences notice and quit
    let cancelCurrent = null;    // resolves whatever is currently playing
    let lastReplay = null;
    let voices = [];
    let autoVoice = null;
    let unlocked = false;
    let liveUtterance = null;    // keep a reference – some browsers garbage-collect speaking utterances
    // What we know about each MP3: 'yes' (exists), 'no' (missing) or 'checking'.
    // IMPORTANT for iPhone: Safari only lets speech start directly inside a tap. So we never
    // "try a file and fall back after it fails" (that fails later, outside the tap). We find out
    // which files exist ahead of time (prime) and speak immediately when we are not sure.
    const fileState = new Map();
    const onFileProtocol = location.protocol === 'file:';   // can't check files there; try-first is fine on a computer
    function checkFile(url) {
      if (fileState.has(url) || onFileProtocol || !window.fetch) return;
      fileState.set(url, 'checking');
      fetch(url, { method: 'HEAD' })
        .then((r) => fileState.set(url, r.ok && !/text\/html/i.test(r.headers.get('content-type') || '') ? 'yes' : 'no'))
        .catch(() => fileState.set(url, 'no'));
    }
    /** Look ahead: find out which MP3 files exist for these parts so the next tap can use them. */
    function prime(parts) { if (CONFIG.useAudioFiles) parts.forEach((p) => p.file && checkFile(p.file)); }

    /* ---- voices ---- */
    function loadVoices() {
      if (!synth) return;
      voices = synth.getVoices() || [];
      const english = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
      const prefs = [/google uk english female/i, /samantha/i, /jenny|aria|zira/i, /karen|moira|tessa|serena|fiona|veena/i, /google us english/i, /female/i];
      autoVoice = null;
      for (const re of prefs) { const v = english.find((x) => re.test(x.name)); if (v) { autoVoice = v; break; } }
      if (!autoVoice) autoVoice = english.find((v) => /^en-(US|GB|IN)/i.test(v.lang)) || english[0] || null;
    }
    if (synth) {
      loadVoices();
      if (synth.addEventListener) synth.addEventListener('voiceschanged', () => { loadVoices(); document.dispatchEvent(new CustomEvent('voiceschanged-app')); });
    }
    function pickVoice() {
      if (!voices.length) loadVoices();
      const chosen = Settings.get('voiceURI');
      if (chosen) { const v = voices.find((x) => x.voiceURI === chosen); if (v) return v; }
      return autoVoice;
    }
    const englishVoices = () => voices.filter((v) => /^en([-_]|$)/i.test(v.lang));

    /* ---- stopping ---- */
    function stop() {
      token++;
      const c = cancelCurrent; cancelCurrent = null;
      if (c) c();
      if (synth && (synth.speaking || synth.pending)) synth.cancel();
      try { player.pause(); } catch (e) { /* ignore */ }
      document.body.classList.remove('speaking');
    }

    /* ---- waiting that can be cancelled ---- */
    function wait(ms) {
      return new Promise((resolve) => {
        const t = setTimeout(() => { cancelCurrent = null; resolve(); }, ms);
        cancelCurrent = () => { clearTimeout(t); resolve(); };
      });
    }

    /* ---- one audio file ---- */
    function playFile(url) {
      return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (ok, err) => {
          if (settled) return; settled = true;
          player.removeEventListener('ended', onEnd); player.removeEventListener('error', onErr);
          cancelCurrent = null;
          ok ? resolve() : reject(err);
        };
        const onEnd = () => finish(true);
        const onErr = () => finish(false, { missing: true });
        player.addEventListener('ended', onEnd);
        player.addEventListener('error', onErr);
        cancelCurrent = () => finish(true);
        player.src = url;
        player.volume = Settings.get('volume');
        const p = player.play();
        if (p && p.catch) p.catch((e) => finish(false, { missing: e && e.name !== 'NotAllowedError' && e.name !== 'AbortError' }));
      });
    }

    /* ---- one spoken sentence ---- */
    function speakText(text) {
      return new Promise((resolve) => {
        if (!synth) return resolve();
        const u = new SpeechSynthesisUtterance(text);
        const v = pickVoice();
        if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-US'; }
        u.rate = Settings.get('rate');
        u.pitch = 1.12;                                   // a little brighter and friendlier
        u.volume = Settings.get('volume');
        let done = false;
        const started = performance.now();
        // If a device has no working voice, "end" fires instantly. Keep a natural pace anyway
        // so counting and rhymes don't rush past (roughly 45 ms per letter, slower at low speed).
        const minMs = Math.min(3500, (text.length * 45) / Math.max(0.5, Settings.get('rate')));
        const finish = () => { if (done) return; done = true; clearTimeout(safety); clearTimeout(pace); cancelCurrent = null; liveUtterance = null; resolve(); };
        let pace = null;
        const natural = () => {
          if (done) return;
          const spare = minMs - (performance.now() - started);
          if (spare > 60) { pace = setTimeout(finish, spare); cancelCurrent = finish; } else finish();
        };
        const safety = setTimeout(finish, 3000 + text.length * 200);   // some phones never fire "end"
        u.onend = natural; u.onerror = natural;
        cancelCurrent = finish;
        liveUtterance = u;
        try { if (synth.paused) synth.resume(); synth.speak(u); } catch (e) { finish(); }
      });
    }

    async function playPart(p, tok) {
      if (p.id && p.slot === 'name') {                     // 1. parent's own recording
        const custom = Media.url(`${p.id}/audio`);
        if (custom) { try { await playFile(custom); return; } catch (e) { /* fall through */ } }
      }
      if (tok !== token) return;
      if (CONFIG.useAudioFiles && p.file) {                // 2. mp3 file (only if we know it exists)
        let st = fileState.get(p.file);
        if (st === undefined) {
          if (onFileProtocol) st = 'try'; else { checkFile(p.file); st = 'no'; }
        }
        if (st === 'yes' || st === 'try') {
          try { await playFile(p.file); return; } catch (e) { if (e && e.missing) fileState.set(p.file, 'no'); }
        }
      }
      if (tok !== token) return;
      await speakText(p.text);                              // 3. built-in voice
    }

    /** Play a list of parts one after another. opts.onPart(i) fires as each part starts. */
    async function play(parts, opts) {
      opts = opts || {};
      stop();
      const tok = token;
      lastReplay = opts.replay || (() => play(parts, opts));
      document.body.classList.add('speaking');
      for (let i = 0; i < parts.length; i++) {
        if (tok !== token) return;
        if (opts.onPart) opts.onPart(i);
        if (Settings.get('muted')) await wait(CONFIG.mutedStepMs);
        else await playPart(parts[i], tok);
      }
      if (tok === token) document.body.classList.remove('speaking');
    }

    function repeat() {
      if (lastReplay) { lastReplay(); return true; }
      return false;
    }
    function setMuted(m) { Settings.set('muted', !!m); if (m) stop(); }

    /** Phones only allow audio after a touch. The first touch "unlocks" both audio paths. */
    function unlock() {
      if (unlocked) return; unlocked = true;
      try { player.src = SILENT_WAV; const p = player.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
      if (synth) { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) { /* ignore */ } }
    }

    return { play, stop, repeat, setMuted, unlock, prime, englishVoices, hasSpeech: !!synth, isMuted: () => !!Settings.get('muted') };
  })();

  /* ===================================================================
     7. PICTURES
     Each picture is drawn as an emoji at first. If a real image exists
     at assets/images/<category>/<item>.png it quietly replaces the emoji.
     A picture the parent uploaded always wins.
     =================================================================== */
  const imageProbe = new Map();
  function probeImage(src) {
    if (!imageProbe.has(src)) {
      imageProbe.set(src, new Promise((resolve) => {
        const i = new Image(); i.onload = () => resolve(true); i.onerror = () => resolve(false); i.src = src;
      }));
    }
    return imageProbe.get(src);
  }
  const imgEl = (src) => el('img', { src, alt: '', draggable: 'false', decoding: 'async' });
  const imagePath = (cat, item) => `${CONFIG.imageDir}/${cat.id}/${item.id}.${CONFIG.imageExt}`;

  /** Returns a <span class="art"> for an item. extraClass: 'small' | 'tiny' | '' */
  function artNode(cat, item, extraClass) {
    const wrap = el('span', { class: `art ${extraClass || ''}`, 'aria-hidden': 'true' });
    const custom = Media.url(`${cat.id}/${item.id}/image`);
    if (custom) { wrap.append(imgEl(custom)); return wrap; }
    wrap.textContent = item.emoji;
    if (CONFIG.useImageFiles) {
      const src = imagePath(cat, item);
      probeImage(src).then((ok) => { if (ok) { wrap.textContent = ''; wrap.append(imgEl(src)); } });
    }
    return wrap;
  }

  const SHAPE_FACE = (y) => `<g fill="#4A3F6B"><circle cx="40" cy="${y - 4}" r="3.4"/><circle cx="60" cy="${y - 4}" r="3.4"/></g>` +
    `<path d="M43 ${y + 4} Q50 ${y + 11} 57 ${y + 4}" fill="none" stroke="#4A3F6B" stroke-width="2.6" stroke-linecap="round"/>` +
    `<g fill="#fff" opacity=".6"><ellipse cx="33" cy="${y + 3}" rx="4" ry="2.6"/><ellipse cx="67" cy="${y + 3}" rx="4" ry="2.6"/></g>`;
  const shapeSVG = (s) => `<svg viewBox="0 0 100 100" role="img" aria-label="${s.name}"><g fill="${s.fill}" stroke="rgba(74,63,107,.35)" stroke-width="3" stroke-linejoin="round">${s.markup}</g>${SHAPE_FACE(s.faceY)}</svg>`;

  /* ===================================================================
     8. EFFECTS
     =================================================================== */
  function sparkle(x, y, n) {
    if (reducedMotion()) return;
    const fx = $('#fx');
    if (fx.childElementCount > 70) return;
    const icons = ['✨', '⭐', '💖', '🌟'];
    for (let i = 0; i < (n || 6); i++) {
      const a = (Math.PI * 2 * i) / (n || 6) + rand(-.3, .3);
      const d = rand(40, 90);
      const s = el('span', { class: 'spark' }, pick(icons));
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      s.addEventListener('animationend', () => s.remove());
      fx.append(s);
    }
  }

  function confetti(count) {
    if (reducedMotion()) return;
    const fx = $('#fx');
    const colors = ['#FF8FB8', '#6FB8F7', '#FFD84D', '#5FD3A0', '#A98BE8', '#FF9F43'];
    for (let i = 0; i < (count || 30); i++) {
      const c = el('i', { class: 'confetti' });
      c.style.setProperty('--x', rand(2, 98) + 'vw');
      c.style.setProperty('--dx', rand(-18, 18) + 'vw');
      c.style.setProperty('--rot', rand(360, 1000) + 'deg');
      c.style.setProperty('--dur', rand(1.5, 2.6) + 's');
      c.style.setProperty('--del', rand(0, .35) + 's');
      c.style.setProperty('--bg', pick(colors));
      c.addEventListener('animationend', () => c.remove());
      fx.append(c);
    }
  }

  let praiseTimer = null;
  function showPraise(text) {
    const p = $('#praise');
    p.replaceChildren();
    p.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true"><use href="#mascot"/></svg>');
    p.append(el('span', null, text));
    p.classList.add('show');
    clearTimeout(praiseTimer);
    praiseTimer = setTimeout(() => p.classList.remove('show'), 2100);
  }
  /** A small celebration: confetti + banner + a spoken cheer. */
  function celebrate(extraParts) {
    const text = pick(PRAISE);
    confetti(28);
    showPraise(text);
    Sound.play([...(extraParts || []), phrase(text)]);
  }

  function popElement(node) { node.classList.remove('pop'); void node.offsetWidth; node.classList.add('pop'); }

  /* ===================================================================
     9. ROUTER + NAVIGATION
     Screens are named home, learn/animals, games, rhymes, parents. The name is also
     mirrored in the address bar (#/learn/animals) so the phone's Back button works.
     =================================================================== */
  const state = {
    view: 'home',
    cat: 'alphabet',        // last category opened in Learn
    idx: {},                // current item index per category
    run: 0,                 // bumps to cancel counting loops
    speakOnOpen: false,
    game: null,
    rhyme: null,
    gateOk: false,
    mgr: { cat: 'alphabet', item: 'a' },
    rec: { active: false, mr: null },
  };

  const VIEWS = ['home', 'learn', 'games', 'rhymes', 'parents'];

  let currentPath = 'home';

  /** Go to a screen. We route from our own path (always works) and mirror it into the
      address bar hash so the phone's Back button also works. */
  function go(path) {
    currentPath = path;
    try { location.hash = '#/' + path; } catch (e) { /* some frames block this: fine */ }
    route(path);
  }

  function route(path) {
    const parts = String(path || 'home').split('/');
    let view = VIEWS.includes(parts[0]) ? parts[0] : 'home';
    state.run++;
    Sound.stop();
    leaveGame();
    state.view = view;

    VIEWS.forEach((v) => { $('#view-' + v).hidden = v !== view; });
    $$('.nav-btn').forEach((b) => b.setAttribute('aria-current', b.dataset.nav === view ? 'page' : 'false'));
    window.scrollTo(0, 0);

    if (view === 'home') renderHome();
    if (view === 'learn') {
      const wanted = catById(parts[1]);
      const ok = wanted && wanted.items && visibleCats().includes(wanted) ? wanted : null;
      const fallback = visibleCats().find((c) => c.items && c.id === state.cat) || visibleCats().find((c) => c.items) || CATEGORIES[0];
      renderLearn(ok || fallback);
    }
    if (view === 'games') renderGamesMenu();
    if (view === 'rhymes') renderRhymes(parts[1]);
    if (view === 'parents') renderParents();
    state.speakOnOpen = false;
  }

  /* ===================================================================
     10. HOME SCREEN
     =================================================================== */
  function renderHome() {
    const grid = $('#home-grid');
    grid.replaceChildren();
    visibleCats().forEach((cat, i) => {
      grid.append(
        el('article', { class: 'cat-card', role: 'listitem', style: `--c:${cat.color};--a:${cat.accent};--d:${i * 55}ms` },
          el('button', { class: 'cat-open', type: 'button', 'data-act': 'open-cat', 'data-cat': cat.id, 'aria-label': `Open ${cat.title}` },
            el('span', { class: 'cat-art', 'aria-hidden': 'true' }, cat.emoji),
            el('span', { class: 'cat-title' }, cat.title)),
          el('button', { class: 'mini-speaker', type: 'button', 'data-act': 'hear-cat', 'data-cat': cat.id, 'aria-label': `Hear: ${cat.title}` }, '🔊'))
      );
    });
  }

  /* ===================================================================
     11. LEARN VIEWER
     One viewer handles every category: a big "stage" card, previous /
     speaker / next buttons, and a grid to jump to any item.
     =================================================================== */

  /** What to say for an item. slot: 'all' | 'name' | 'letter' | 'sound' */
  function partsFor(cat, item, slot) {
    const label = labelOf(cat, item);
    const P = (text, s) => part(text, cat.id, item.id, s);
    switch (cat.type) {
      case 'alphabet':
        if (slot === 'letter') return [P(item.sayLetter, 'letter')];
        if (slot === 'name') return [P(label, 'name')];
        return [P(item.sayLetter, 'letter'), P(label, 'name')];
      case 'numbers': {
        const what = item.num === 1 ? item.one : item.many;
        if (slot === 'name') return [P(label, 'name')];
        return [P(label, 'name'), P(`${label} ${what}`, 'phrase')];
      }
      default:
        if (item.sound && slot === 'sound') return [P(item.sound, 'sound')];
        if (slot === 'name' || !item.sound) return [P(label, 'name')];
        return [P(label, 'name'), P(item.sound, 'sound')];
    }
  }

  function currentItem() {
    const cat = catById(state.cat);
    return { cat, item: cat.items[state.idx[cat.id] || 0] };
  }

  function renderLearn(cat) {
    state.cat = cat.id;
    if (state.idx[cat.id] === undefined) state.idx[cat.id] = 0;
    const root = $('#learn-root');
    root.replaceChildren();
    root.style.setProperty('--c', cat.color);

    // category chips (small round buttons, wrap onto more lines instead of scrolling sideways)
    const chips = el('nav', { class: 'chips', 'aria-label': 'Choose a topic' });
    visibleCats().filter((c) => c.items).forEach((c) => {
      chips.append(el('button', {
        class: 'chip', type: 'button', 'data-act': 'chip', 'data-cat': c.id, 'aria-label': c.title, title: c.title,
        'aria-current': c.id === cat.id ? 'true' : 'false', style: `--chip:${c.color}`,
      }, c.emoji));
    });

    const stageHost = el('div', { id: 'stage-host' });
    const controls = el('div', { class: 'controls' },
      el('button', { class: 'btn btn-round', type: 'button', 'data-act': 'prev', 'aria-label': 'Previous' }, '◀'),
      el('button', { class: 'btn btn-round btn-speak', type: 'button', 'data-act': 'say', 'data-slot': 'all', 'aria-label': 'Hear it' }, '🔊'),
      el('button', { class: 'btn btn-round', type: 'button', 'data-act': 'next', 'aria-label': 'Next' }, '▶'));

    const thumbs = el('div', { class: 'thumbs', id: 'thumbs', role: 'group', 'aria-label': `Pick one: ${cat.title}` });
    cat.items.forEach((item, i) => thumbs.append(buildThumb(cat, item, i)));

    root.append(
      el('h2', { class: 'view-title' }, el('span', { class: 'ico', 'aria-hidden': 'true' }, cat.emoji), cat.title),
      chips,
      el('div', { class: 'learn-layout' },
        el('div', { class: 'stage-wrap', id: 'stage-wrap' }, stageHost, controls),
        thumbs));

    cat.items.forEach((it) => Sound.prime(partsFor(cat, it, 'all')));
    showItem(state.idx[cat.id], false);
    if (state.speakOnOpen) Sound.play([phrase(cat.title)]);
  }

  function buildThumb(cat, item, i) {
    const label = labelOf(cat, item);
    let face;
    switch (cat.type) {
      case 'alphabet': face = el('span', { class: 'face letters' }, item.letter, el('small', null, item.lower)); break;
      case 'numbers': face = el('span', { class: 'face' }, String(item.num)); break;
      case 'colours': face = el('span', { class: 'face' }, el('span', { class: 'sw-mini', style: `--sw:${item.hex}` })); break;
      case 'shapes': face = el('span', { class: 'face' }, el('span', { class: 'shape-mini', html: shapeSVG(item) })); break;
      default: face = el('span', { class: 'face' }, artNode(cat, item, 'tiny'));
    }
    const showLabel = cat.type !== 'numbers';
    return el('button', {
      class: 'thumb', type: 'button', 'data-act': 'pick', 'data-i': i, 'aria-label': `Hear ${cat.type === 'alphabet' ? item.letter + ' for ' : ''}${label}`,
      style: `--tb:${cat.color}33`,
    }, face, showLabel ? el('span', { class: 't-label' }, cat.type === 'alphabet' ? label : label) : null, el('span', { class: 't-spk', 'aria-hidden': 'true' }, '🔊'));
  }

  /** Shows item number i. If speak is true the item is also said aloud. */
  function showItem(i, speak) {
    const cat = catById(state.cat);
    const n = cat.items.length;
    i = ((i % n) + n) % n;
    state.idx[cat.id] = i;
    state.run++;
    const item = cat.items[i];
    const host = $('#stage-host');
    host.replaceChildren(buildStage(cat, item, i));
    $$('#thumbs .thumb').forEach((t, k) => t.classList.toggle('active', k === i));

    // If the picture grid is further down the page, bring the big card back into view.
    const wrap = $('#stage-wrap');
    if (speak && wrap) {
      const r = wrap.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight - 70) wrap.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    if (speak) Sound.play(partsFor(cat, item, 'all'));
  }

  /** Builds the big card for one item. Every child with data-act is a working button. */
  function buildStage(cat, item, i) {
    const label = labelOf(cat, item);
    const root = el('div', { class: `stage stage-${cat.type}`, style: `--c:${cat.color}` });
    root.append(el('span', { class: 'stage-counter', 'aria-hidden': 'true' }, `${i + 1} / ${cat.items.length}`));

    if (cat.type === 'alphabet') {
      root.append(
        el('div', { class: 'alpha-row' },
          el('button', { class: 'tap big-letter', type: 'button', 'data-act': 'say', 'data-slot': 'letter', 'aria-label': `Letter ${item.letter}. Tap to hear it.` },
            el('span', { class: 'up' }, item.letter), el('span', { class: 'low' }, item.lower)),
          el('button', { class: 'tap', type: 'button', 'data-act': 'say', 'data-slot': 'name', 'aria-label': `${label}. Tap to hear the word.` }, artNode(cat, item, 'small'))),
        el('button', { class: 'tap stage-word', type: 'button', 'data-act': 'say', 'data-slot': 'name', 'aria-label': `${item.letter} for ${label}` },
          el('span', { class: 'hl' }, label.charAt(0)), label.slice(1)));

    } else if (cat.type === 'numbers') {
      const what = item.num === 1 ? item.one : item.many;
      const size = item.num <= 3 ? 70 : item.num <= 6 ? 58 : item.num <= 10 ? 48 : item.num <= 15 ? 40 : 36;
      const objs = el('div', { class: 'objs', id: 'objs', 'aria-label': `${label} ${what}`, style: `--obj:min(${size}px, 12vw)` });
      for (let k = 0; k < item.num; k++) objs.append(el('span', { class: 'obj', 'aria-hidden': 'true' }, item.emoji));
      root.append(
        el('button', { class: 'tap big-number', type: 'button', 'data-act': 'say', 'data-slot': 'name', 'aria-label': `${item.num}. Tap to hear it.` }, String(item.num)),
        el('div', { class: 'stage-name' }, label),
        objs,
        el('div', { class: 'stage-sub' }, `${label} ${what}`),
        el('button', { class: 'btn btn-mint', type: 'button', 'data-act': 'count' }, el('span', { 'aria-hidden': 'true' }, '👆'), 'Count with me!'));

    } else if (cat.type === 'colours') {
      const dark = ['black', 'brown', 'purple', 'blue', 'red', 'green'].includes(item.id);
      root.classList.toggle('is-white', item.id === 'white');
      root.style.background = item.hex;
      root.style.color = dark ? '#fff' : '#4A3F6B';
      root.style.borderColor = item.id === 'white' ? '#E6DDF3' : '#fff';
      root.append(
        el('button', { class: 'tap swatch-big', type: 'button', style: `--sw:${item.hex}`, 'data-act': 'say', 'data-slot': 'name', 'aria-label': `${label}. Tap to hear it.` }),
        el('div', { class: 'stage-name' }, label),
        buildExamples(item.examples, `Things that are ${label.toLowerCase()}`));

    } else if (cat.type === 'shapes') {
      root.append(
        el('button', { class: 'tap shape-big', type: 'button', 'data-act': 'say', 'data-slot': 'name', 'aria-label': `${label}. Tap to hear it.`, html: shapeSVG(item) }),
        el('div', { class: 'stage-name' }, label),
        buildExamples(item.examples, `Things that look like a ${label.toLowerCase()}`));

    } else { // picture categories
      root.append(
        el('button', { class: 'tap', type: 'button', 'data-act': 'say', 'data-slot': item.sound ? 'sound' : 'name', 'aria-label': `${label}. Tap to hear.` }, artNode(cat, item)),
        el('button', { class: 'tap stage-name', type: 'button', 'data-act': 'say', 'data-slot': 'name', 'aria-label': `Hear the word ${label}` }, label),
        item.sound ? el('button', { class: 'tap sound-bubble', type: 'button', 'data-act': 'say', 'data-slot': 'sound', 'aria-label': `Hear the sound: ${item.sound}` }, '🔊 ' + item.sound) : null);
    }
    return root;
  }

  function buildExamples(examples, ariaLabel) {
    return el('div', { class: 'examples', role: 'group', 'aria-label': ariaLabel },
      examples.map(([emoji, name]) => el('button', { class: 'tap example', type: 'button', 'data-act': 'say-word', 'data-word': name, 'aria-label': name },
        el('span', { class: 'e-emoji', 'aria-hidden': 'true' }, emoji), el('span', { class: 'e-name' }, name))));
  }

  /** "Count with me!": the objects appear one at a time as each number is said. */
  async function countAloud() {
    const { cat, item } = currentItem();
    const objs = $$('#objs .obj');
    if (!objs.length) return;
    const run = ++state.run;
    objs.forEach((o) => { o.classList.add('hidden'); o.classList.remove('shown'); });
    const replay = () => countAloud();
    await new Promise((r) => setTimeout(r, 250));
    for (let k = 0; k < objs.length; k++) {
      if (run !== state.run) return;
      objs[k].classList.remove('hidden'); objs[k].classList.add('shown');
      const word = NUMBER_DATA[k][0];
      const nameOverride = labelOf(cat, NUMBERS[k]);
      await Sound.play([part(nameOverride || word, cat.id, NUMBERS[k].id, 'name')], { replay });
    }
    if (run !== state.run) return;
    const what = item.num === 1 ? item.one : item.many;
    confetti(18);
    await Sound.play([part(`${labelOf(cat, item)} ${what}!`, cat.id, item.id, 'phrase')], { replay });
  }

  /* ===================================================================
     12. GAMES
     Gentle activities. No timers, no scores, no losing.
     A wrong tap just wiggles and the helper says "Try again!"
     =================================================================== */
  const GAMES = [
    { id: 'picture', title: 'Tap the Picture', emoji: '👆', color: '#BDE0FE' },
    { id: 'colour', title: 'Find the Colour', emoji: '🎨', color: '#FFC8DD' },
    { id: 'letter', title: 'Match the Letter', emoji: '🔤', color: '#FFF1A8' },
    { id: 'count', title: 'Count the Objects', emoji: '🔢', color: '#BFF1D6' },
    { id: 'animal', title: 'Animal Friends', emoji: '🦁', color: '#DCCBF7' },
  ];

  function leaveGame() {
    if (state.game && state.game.timer) clearTimeout(state.game.timer);
    state.game = null;
    state.rhyme = null;
  }

  function renderGamesMenu() {
    leaveGame();
    const root = $('#games-root');
    root.replaceChildren(
      el('h2', { class: 'view-title' }, el('span', { class: 'ico', 'aria-hidden': 'true' }, '🧩'), 'Let’s Play!'),
      el('div', { class: 'game-menu' }, GAMES.map((g, i) =>
        el('button', { class: 'game-card', type: 'button', 'data-act': 'game-start', 'data-game': g.id, style: `--gc:${g.color};--d:${i * 70}ms` },
          el('span', { class: 'g-ico', 'aria-hidden': 'true' }, g.emoji), g.title))));
  }

  /* Each round builder returns { speak: parts[], text, stage: Node|null, choices: [{node, correct, onCorrect?}] } */
  const ROUNDS = {
    picture() {
      const pool = ['animals', 'fruits', 'vegetables', 'vehicles', 'birds', 'body']
        .map(catById).filter((c) => visibleCats().includes(c));
      const cat = pick(pool.length ? pool : [catById('animals')]);
      const [target, ...others] = shuffle(cat.items);
      const opts = shuffle([target, others[0], others[1]]);
      const name = labelOf(cat, target);
      return {
        text: `Where is the ${name}?`,
        speak: [phrase('Where is the'), part(name, cat.id, target.id, 'name')],
        stage: null,
        choices: opts.map((it) => ({
          correct: it === target,
          node: choiceButton(el('span', { class: 'art-wrap' }, artNode(cat, it)), labelOf(cat, it)),
          onCorrect: [part(labelOf(cat, it), cat.id, it.id, 'name')],
        })),
      };
    },

    colour() {
      const [target, a, b] = shuffle(COLOURS);
      const name = labelOf(catById('colours'), target);
      return {
        text: `Tap the ${name} one!`,
        speak: [phrase('Tap the'), part(name, 'colours', target.id, 'name'), phrase('one')],
        stage: null,
        choices: shuffle([target, a, b]).map((c) => ({
          correct: c === target,
          node: el('button', { class: 'choice', type: 'button', 'data-act': 'game-pick', 'aria-label': c.name }, el('span', { class: 'c-swatch', style: `--sw:${c.hex}` })),
          onCorrect: [part(c.name, 'colours', c.id, 'name')],
        })),
      };
    },

    letter() {
      const cat = catById('alphabet');
      const [target, a, b] = shuffle(ALPHABET);
      const stage = el('div', { class: 'big-letter', 'aria-hidden': 'true' }, el('span', { class: 'up' }, target.letter), el('span', { class: 'low' }, target.lower));
      return {
        text: `Which picture goes with ${target.letter}?`,
        speak: [phrase('Which picture goes with the letter'), part(target.sayLetter, 'alphabet', target.id, 'letter')],
        stage,
        choices: shuffle([target, a, b]).map((it) => ({
          correct: it === target,
          node: choiceButton(el('span', { class: 'art-wrap' }, artNode(cat, it)), labelOf(cat, it)),
          onCorrect: [part(target.sayLetter, 'alphabet', target.id, 'letter'), part(labelOf(cat, target), 'alphabet', target.id, 'name')],
        })),
      };
    },

    count() {
      const n = 1 + Math.floor(Math.random() * 5);
      const [emoji, plural] = pick(COUNT_THINGS);
      const wrong = shuffle([1, 2, 3, 4, 5, 6].filter((x) => x !== n)).slice(0, 2);
      const stage = el('div', { class: 'count-row', 'aria-label': `${n} ${plural}` }, Array.from({ length: n }, () => el('span', { 'aria-hidden': 'true' }, emoji)));
      return {
        text: `How many ${plural}?`,
        speak: [phrase(`How many ${plural} can you see?`)],
        stage,
        choices: shuffle([n, ...wrong]).map((v) => ({
          correct: v === n,
          node: el('button', { class: 'choice', type: 'button', 'data-act': 'game-pick', 'aria-label': String(v) }, el('span', { class: 'c-num' }, String(v))),
          onCorrect: [part(NUMBER_DATA[v - 1][0], 'numbers', String(v), 'name')],
        })),
      };
    },

    animal() {
      const cat = catById('animals');
      const pool = ANIMALS.filter((a) => a.sound);
      const [target, a, b] = shuffle(pool);
      const stage = el('button', { class: 'btn btn-yellow btn-big listen-btn', type: 'button', 'data-act': 'game-hear' }, '🔊 Listen!');
      const sayName = (it) => part(labelOf(cat, it), cat.id, it.id, 'name');
      return {
        text: `Who says "${target.sound.replace(/!$/, '')}"?`,
        speak: [part(target.sound, cat.id, target.id, 'sound'), phrase('Who says that?')],
        stage,
        choices: shuffle([target, a, b]).map((it) => ({
          correct: it === target,
          node: choiceButton(el('span', { class: 'art-wrap' }, artNode(cat, it)), labelOf(cat, it)),
          onCorrect: [sayName(it), part(it.sound, cat.id, it.id, 'sound')],
        })),
      };
    },
  };

  function choiceButton(content, label) {
    return el('button', { class: 'choice', type: 'button', 'data-act': 'game-pick', 'aria-label': label },
      content, el('span', { class: 'c-label' }, label));
  }

  function startGame(id) {
    leaveGame();
    state.game = { id, locked: false, round: null, timer: null };
    nextRound();
  }

  function nextRound() {
    const g = state.game;
    if (!g) return;
    clearTimeout(g.timer);
    g.locked = false;
    g.round = ROUNDS[g.id]();
    Sound.prime(g.round.speak);
    drawRound();
    Sound.play(g.round.speak, { replay: hearPrompt });
  }

  function hearPrompt() {
    if (state.game && state.game.round) Sound.play(state.game.round.speak, { replay: hearPrompt });
  }

  function drawRound() {
    const g = state.game, r = g.round;
    const meta = GAMES.find((x) => x.id === g.id);
    const root = $('#games-root');
    root.replaceChildren(
      el('div', { class: 'game-top' },
        el('button', { class: 'btn btn-small btn-lav', type: 'button', 'data-act': 'game-exit' }, '◀ Games'),
        el('span', { class: 'muted', 'aria-hidden': 'true' }, meta.emoji + ' ' + meta.title)),
      el('div', { class: 'prompt-card' },
        el('button', { class: 'btn btn-round', type: 'button', 'data-act': 'game-hear', 'aria-label': 'Hear the question again' }, '🔊'),
        el('span', { 'aria-live': 'polite' }, r.text)),
      el('div', { class: 'game-stage' }, r.stage || null),
      el('div', { class: 'choices' }, r.choices.map((c, i) => { c.node.dataset.i = i; return c.node; })),
      el('div', { class: 'game-bottom' }, el('button', { class: 'btn btn-mint', type: 'button', 'data-act': 'game-next' }, 'Next ▶')));
  }

  function pickChoice(btn) {
    const g = state.game;
    if (!g || g.locked) return;
    const choice = g.round.choices[Number(btn.dataset.i)];
    if (!choice) return;
    if (choice.correct) {
      g.locked = true;
      btn.classList.add('correct');
      celebrate(choice.onCorrect);
      g.timer = setTimeout(nextRound, 3200);        // gently moves on by itself
    } else {
      btn.classList.remove('wiggle'); void btn.offsetWidth; btn.classList.add('wiggle');
      Sound.play([phrase(pick(TRY_AGAIN)), ...g.round.speak], { replay: hearPrompt });
    }
  }

  /* ===================================================================
     13. NURSERY RHYMES
     Lines are sung/spoken one by one with the current line highlighted.
     To use a real recording, add assets/audio/rhymes/<id>-1.mp3, -2.mp3 …
     (one file per line). Lines without a file fall back to the voice.
     =================================================================== */
  function renderRhymes(id) {
    const root = $('#rhymes-root');
    const rhyme = RHYMES.find((r) => r.id === id);
    if (!rhyme) {
      state.rhyme = null;
      root.replaceChildren(
        el('h2', { class: 'view-title' }, el('span', { class: 'ico', 'aria-hidden': 'true' }, '🎵'), 'Nursery Rhymes'),
        el('div', { class: 'rhyme-grid' }, RHYMES.map((r, i) =>
          el('button', { class: 'rhyme-card', type: 'button', 'data-act': 'rhyme-open', 'data-id': r.id, style: `--rc:${r.color};--d:${i * 60}ms` },
            el('span', { class: 'r-ico', 'aria-hidden': 'true' }, r.emoji), el('span', null, r.title), el('span', { class: 'r-go', 'aria-hidden': 'true' }, '▶')))));
      return;
    }
    state.rhyme = { id: rhyme.id, playing: false };
    Sound.prime(rhyme.lines.map((text, i) => part(text, 'rhymes', rhyme.id, String(i + 1))));
    root.replaceChildren(
      el('div', { class: 'game-top' },
        el('button', { class: 'btn btn-small btn-lav', type: 'button', 'data-act': 'rhyme-back' }, '◀ All rhymes')),
      el('div', { class: 'rhyme-player', style: `--rc:${rhyme.color}` },
        el('div', { class: 'rhyme-head' },
          el('span', { class: 'r-ico', 'aria-hidden': 'true' }, rhyme.emoji),
          el('h2', null, rhyme.title),
          el('div', { class: 'rhyme-ctl' },
            el('button', { class: 'btn btn-big btn-mint', type: 'button', id: 'rhyme-toggle', 'data-act': 'rhyme-toggle' }, '▶ Play'))),
        el('ol', { class: 'lyrics', id: 'lyrics', style: 'list-style:none' }, rhyme.lines.map((l, i) => el('li', { 'data-line': i }, l)))));
  }

  async function toggleRhyme() {
    const s = state.rhyme;
    if (!s) return;
    const rhyme = RHYMES.find((r) => r.id === s.id);
    const btn = $('#rhyme-toggle');
    if (s.playing) { s.playing = false; Sound.stop(); markLine(-1); btn.textContent = '▶ Play'; return; }
    s.playing = true;
    btn.textContent = '⏹ Stop';
    const parts = rhyme.lines.map((text, i) => part(text, 'rhymes', rhyme.id, String(i + 1)));
    await Sound.play(parts, { onPart: markLine, replay: () => { if (state.rhyme && state.rhyme.id === rhyme.id) { state.rhyme.playing = false; toggleRhyme(); } } });
    if (state.rhyme === s && s.playing) {            // finished naturally
      s.playing = false; markLine(-1);
      const b = $('#rhyme-toggle'); if (b) b.textContent = '▶ Play again';
      celebrate();
    }
  }
  function markLine(i) {
    $$('#lyrics li').forEach((li, k) => li.classList.toggle('now', k === i));
    const now = $('#lyrics li.now');
    if (now && now.scrollIntoView) now.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  /* ===================================================================
     14. PARENTS AREA
     A small "grown-up check" keeps a curious toddler out. Then:
     sound settings, which categories are shown, and custom pictures,
     names and voice recordings for any item.
     =================================================================== */
  function renderParents() {
    const root = $('#parents-root');
    root.replaceChildren(el('h2', { class: 'view-title' }, el('span', { class: 'ico', 'aria-hidden': 'true' }, '👨‍👩‍👧'), 'For Grown-ups'));
    if (!state.gateOk) { root.append(buildGate()); return; }
    root.append(buildSoundPanel(), buildCategoryPanel(), el('section', { class: 'panel', id: 'mgr-panel', 'aria-labelledby': 'mgr-h' }), buildDataPanel());
    renderManager();
  }

  /* --- grown-up check --- */
  let gateQ = null;
  function buildGate() {
    gateQ = { a: 3 + Math.floor(Math.random() * 6), b: 2 + Math.floor(Math.random() * 6) };
    return el('section', { class: 'panel gate' },
      el('h3', null, 'Grown-ups only 🔒'),
      el('p', null, 'Please solve this to open the parent area:'),
      el('div', { class: 'q' }, `${gateQ.a} + ${gateQ.b} = ?`),
      el('div', { class: 'field', style: 'justify-items:center' },
        el('label', { class: 'sr-only', for: 'gate-input' }, 'Your answer'),
        el('input', { type: 'number', inputmode: 'numeric', id: 'gate-input', autocomplete: 'off', 'data-bind': 'gate' })),
      el('button', { class: 'btn btn-lav', type: 'button', 'data-act': 'gate-submit' }, 'Open'),
      el('p', { class: 'status err', id: 'gate-msg', role: 'status' }));
  }

  /* --- sound settings --- */
  function buildSoundPanel() {
    const voiceSel = el('select', { id: 'voice-select', 'data-bind': 'voice' });
    fillVoiceOptions(voiceSel);
    return el('section', { class: 'panel', 'aria-labelledby': 'snd-h' },
      el('h3', { id: 'snd-h' }, '🔊 Sound'),
      el('label', { class: 'switch' },
        el('input', { type: 'checkbox', role: 'switch', 'data-bind': 'sound-on', checked: Sound.isMuted() ? null : true }),
        el('span', { class: 'track' }, el('span', { class: 'knob' })), el('span', null, 'Sound is on')),
      el('div', { class: 'field' }, el('label', { for: 'vol' }, 'Volume'),
        el('input', { type: 'range', id: 'vol', min: '0.1', max: '1', step: '0.05', value: String(Settings.get('volume')), 'data-bind': 'volume' })),
      el('div', { class: 'field' }, el('label', { for: 'rate' }, 'Speaking speed (slower is clearer for babies)'),
        el('input', { type: 'range', id: 'rate', min: '0.5', max: '1.2', step: '0.05', value: String(Settings.get('rate')), 'data-bind': 'rate' })),
      el('div', { class: 'field' }, el('label', { for: 'voice-select' }, 'Voice'), voiceSel),
      Sound.hasSpeech ? null : el('p', { class: 'status err' }, 'This browser cannot speak words. Add MP3 files, or try Chrome, Safari or Edge.'),
      el('button', { class: 'btn btn-yellow', type: 'button', 'data-act': 'test-voice' }, '▶ Test voice'));
  }
  function fillVoiceOptions(sel) {
    sel.replaceChildren(el('option', { value: '' }, 'Automatic (best English voice)'));
    Sound.englishVoices().forEach((v) => sel.append(el('option', { value: v.voiceURI }, `${v.name} (${v.lang})`)));
    sel.value = Settings.get('voiceURI') || '';
  }

  /* --- which categories are available --- */
  function buildCategoryPanel() {
    const hidden = Settings.get('hidden') || [];
    const on = CATEGORIES.length - hidden.length;
    return el('section', { class: 'panel', 'aria-labelledby': 'cat-h' },
      el('h3', { id: 'cat-h' }, '🗂️ Learning categories'),
      el('p', { class: 'hint', id: 'cat-summary' }, `${on} of ${CATEGORIES.length} categories are showing on the Home screen.`),
      el('div', { class: 'cat-switches' }, CATEGORIES.map((c) =>
        el('label', { class: 'switch' },
          el('input', { type: 'checkbox', role: 'switch', 'data-bind': 'cat-visible', 'data-cat': c.id, checked: hidden.includes(c.id) ? null : true }),
          el('span', { class: 'track' }, el('span', { class: 'knob' })),
          el('span', null, `${c.emoji} ${c.title}`),
          el('span', { class: 'count' }, c.items ? `${c.items.length}` : `${RHYMES.length}`)))));
  }

  /* --- manage content: rename, picture, recording --- */
  function mgrCat() { return catById(state.mgr.cat) && catById(state.mgr.cat).items ? catById(state.mgr.cat) : CATEGORIES[0]; }
  function mgrItem() { const c = mgrCat(); return c.items.find((i) => i.id === state.mgr.item) || c.items[0]; }

  function renderManager() {
    const panel = $('#mgr-panel');
    if (!panel) return;
    const cat = mgrCat(), item = mgrItem();
    state.mgr.cat = cat.id; state.mgr.item = item.id;
    const key = `${cat.id}/${item.id}`;
    const hasImg = !!Media.url(key + '/image'), hasAud = !!Media.url(key + '/audio');
    const picturesUsed = ['alphabet', 'picture'].includes(cat.type);
    const catSel = el('select', { id: 'mgr-cat', 'data-bind': 'mgr-cat' }, CATEGORIES.filter((c) => c.items).map((c) => el('option', { value: c.id }, `${c.emoji} ${c.title}`)));
    catSel.value = cat.id;
    const itemSel = el('select', { id: 'mgr-item', 'data-bind': 'mgr-item' }, cat.items.map((it) => el('option', { value: it.id }, (it.letter ? it.letter + ' – ' : '') + labelOf(cat, it))));
    itemSel.value = item.id;

    panel.replaceChildren(
      el('h3', { id: 'mgr-h' }, '🖼️ Manage learning content'),
      el('p', { class: 'hint' }, 'Rename a word, add your own picture, or record your own voice. Everything stays on this device.'),
      el('div', { class: 'field' }, el('label', { for: 'mgr-cat' }, 'Category'), catSel),
      el('div', { class: 'field' }, el('label', { for: 'mgr-item' }, 'Item'), itemSel),
      el('div', { class: 'mgr-preview' }, picturesUsed ? artNode(cat, item, 'small') : el('span', { style: 'font-size:48px' }, cat.emoji), el('strong', null, labelOf(cat, item))),
      el('div', { class: 'field' }, el('label', { for: 'mgr-label' }, 'Word shown and spoken'),
        el('input', { type: 'text', id: 'mgr-label', maxlength: '30', value: labelOf(cat, item), 'data-bind': 'mgr-label' })),
      el('div', { class: 'row' },
        el('button', { class: 'btn btn-small btn-mint', type: 'button', 'data-act': 'mgr-save-label' }, '💾 Save word'),
        el('button', { class: 'btn btn-small btn-lav', type: 'button', 'data-act': 'mgr-reset-item' }, '↩ Reset this item')),

      el('h3', { style: 'margin-top:16px' }, '📷 Picture'),
      picturesUsed ? el('div', { class: 'row' },
        el('label', { class: 'btn btn-small btn-pink', for: 'mgr-image' }, hasImg ? '📷 Change picture' : '📷 Choose picture'),
        el('input', { type: 'file', accept: 'image/*', id: 'mgr-image', class: 'sr-only', 'data-bind': 'mgr-image' }),
        hasImg ? el('button', { class: 'btn btn-small btn-lav', type: 'button', 'data-act': 'mgr-del-image' }, '🗑 Remove') : null)
        : el('p', { class: 'hint' }, 'This category draws its own picture (numbers, colours and shapes), so only the word and audio can be changed.'),

      el('h3', { style: 'margin-top:16px' }, '🎙️ Audio for the word'),
      el('div', { class: 'row' },
        el('label', { class: 'btn btn-small btn-yellow', for: 'mgr-audio' }, hasAud ? '🎵 Change audio file' : '🎵 Choose audio file'),
        el('input', { type: 'file', accept: 'audio/*', id: 'mgr-audio', class: 'sr-only', 'data-bind': 'mgr-audio' }),
        el('button', { class: 'btn btn-small btn-mint', type: 'button', 'data-act': 'mgr-record' }, state.rec.active ? '⏹ Stop recording' : '🔴 Record my voice')),
      el('div', { class: 'row', style: 'margin-top:10px' },
        el('button', { class: 'btn btn-small', type: 'button', 'data-act': 'mgr-play' }, '▶ Hear it'),
        hasAud ? el('button', { class: 'btn btn-small btn-lav', type: 'button', 'data-act': 'mgr-del-audio' }, '🗑 Remove audio') : null),
      el('p', { class: 'status', id: 'mgr-status', role: 'status' }),

      el('p', { class: 'hint', style: 'margin-top:10px' }, 'Prefer files? Put these in your project folder and refresh (no coding needed):'),
      el('div', { class: 'path-list' },
        el('div', null, `🖼 ${imagePath(cat, item)}`),
        el('div', null, `🔊 ${CONFIG.audioDir}/${cat.id}/${item.id}.${CONFIG.audioExt}`),
        cat.type === 'alphabet' ? el('div', null, `🔊 ${CONFIG.audioDir}/${cat.id}/${item.id}-letter.${CONFIG.audioExt}  (letter name)`) : null,
        item.sound ? el('div', null, `🔊 ${CONFIG.audioDir}/${cat.id}/${item.id}-sound.${CONFIG.audioExt}  (animal sound)`) : null));
  }

  function buildDataPanel() {
    return el('section', { class: 'panel', 'aria-labelledby': 'dat-h' },
      el('h3', { id: 'dat-h' }, '⚙️ More'),
      el('div', { class: 'row' },
        el('button', { class: 'btn btn-small btn-lav', type: 'button', 'data-act': 'lock' }, '🔒 Lock parent area'),
        el('button', { class: 'btn btn-small btn-pink', type: 'button', 'data-act': 'reset-all' }, '🧹 Reset everything')),
      el('p', { class: 'hint', style: 'margin-top:10px' }, 'Reset removes saved settings, renamed words, pictures and recordings from this device.'));
  }

  function mgrStatus(msg, isErr) {
    const s = $('#mgr-status');
    if (s) { s.textContent = msg; s.classList.toggle('err', !!isErr); }
  }

  async function saveFile(kind, file) {
    const cat = mgrCat(), item = mgrItem();
    const key = `${cat.id}/${item.id}/${kind}`;
    try {
      if (kind === 'image') {
        if (!file.type.startsWith('image/')) throw new Error('Please choose a picture file.');
        const blob = await shrinkImage(file);
        await Media.put(key, blob);
      } else {
        if (file.size > 8 * 1024 * 1024) throw new Error('That audio file is too big (max 8 MB).');
        await Media.put(key, file);
      }
      renderManager();
      mgrStatus(kind === 'image' ? 'Picture saved ✔' : 'Audio saved ✔');
    } catch (e) {
      mgrStatus(e.message || 'Sorry, that file could not be used.', true);
    }
  }

  async function toggleRecording() {
    if (state.rec.active) { try { state.rec.mr.stop(); } catch (e) { /* ignore */ } return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { mgrStatus('Recording is not supported here. Please choose an audio file instead.', true); return; }
    const cat = mgrCat(), item = mgrItem();
    const key = `${cat.id}/${item.id}/audio`;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearTimeout(state.rec.timer);
        state.rec.active = false;
        if (chunks.length) await Media.put(key, new Blob(chunks, { type: mr.mimeType || 'audio/webm' }));
        renderManager();
        mgrStatus(chunks.length ? 'Recording saved ✔ Tap “Hear it” to listen.' : 'Nothing was recorded.', !chunks.length);
      };
      mr.start();
      state.rec = { active: true, mr, timer: setTimeout(() => { try { mr.stop(); } catch (e) { /* ignore */ } }, 8000) };
      renderManager();
      mgrStatus('Recording… say the word clearly (it stops by itself after 8 seconds).');
    } catch (e) {
      mgrStatus('The microphone could not be used. Please allow microphone access.', true);
    }
  }

  /* ===================================================================
     ACTIONS – every button in the app is wired up here via data-act
     =================================================================== */
  const ACTIONS = {
    /* navigation */
    go: (t) => go(t.dataset.to === 'learn' ? 'learn/' + state.cat : t.dataset.to),
    'open-cat': (t) => {
      const cat = catById(t.dataset.cat);
      state.speakOnOpen = true;
      go(cat.type === 'rhymes' ? 'rhymes' : 'learn/' + cat.id);
    },
    'hear-cat': (t) => Sound.play([phrase(catById(t.dataset.cat).title)]),
    chip: (t) => { state.speakOnOpen = true; go('learn/' + t.dataset.cat); },

    /* global sound buttons */
    mute: () => {
      Sound.setMuted(!Sound.isMuted());
      syncMuteButton();
      if (!Sound.isMuted()) showPraise('Sound on! 🔊');
    },
    repeat: () => { if (!Sound.repeat()) showPraise('Tap a picture first!'); },

    /* learn viewer */
    prev: () => showItem((state.idx[state.cat] || 0) - 1, true),
    next: () => showItem((state.idx[state.cat] || 0) + 1, true),
    pick: (t) => showItem(Number(t.dataset.i), true),
    say: (t) => {
      const { cat, item } = currentItem();
      const slot = t.dataset.slot || 'all';
      Sound.play(partsFor(cat, item, slot));
      const art = t.querySelector('.art, svg, .up');
      if (art) popElement(t);
    },
    'say-word': (t) => Sound.play([phrase(t.dataset.word)]),
    count: () => countAloud(),

    /* games */
    'game-start': (t) => startGame(t.dataset.game),
    'game-pick': (t) => pickChoice(t),
    'game-hear': () => hearPrompt(),
    'game-next': () => nextRound(),
    'game-exit': () => renderGamesMenu(),

    /* rhymes */
    'rhyme-open': (t) => go('rhymes/' + t.dataset.id),
    'rhyme-back': () => go('rhymes'),
    'rhyme-toggle': () => toggleRhyme(),

    /* parents */
    'gate-submit': () => submitGate(),
    lock: () => { state.gateOk = false; renderParents(); },
    'test-voice': () => Sound.play([phrase('Hello! Let’s learn and have fun!')]),
    'mgr-save-label': () => {
      const cat = mgrCat(), item = mgrItem();
      const v = ($('#mgr-label').value || '').trim();
      const labels = Object.assign({}, Settings.get('labels'));
      if (!v || v === item.name) delete labels[labelKey(cat, item)]; else labels[labelKey(cat, item)] = v;
      Settings.set('labels', labels);
      renderManager(); mgrStatus('Word saved ✔');
    },
    'mgr-reset-item': async () => {
      const cat = mgrCat(), item = mgrItem();
      const labels = Object.assign({}, Settings.get('labels')); delete labels[labelKey(cat, item)]; Settings.set('labels', labels);
      await Media.remove(`${cat.id}/${item.id}/image`); await Media.remove(`${cat.id}/${item.id}/audio`);
      renderManager(); mgrStatus('This item is back to normal ✔');
    },
    'mgr-del-image': async () => { await Media.remove(`${mgrCat().id}/${mgrItem().id}/image`); renderManager(); mgrStatus('Picture removed ✔'); },
    'mgr-del-audio': async () => { await Media.remove(`${mgrCat().id}/${mgrItem().id}/audio`); renderManager(); mgrStatus('Audio removed ✔'); },
    'mgr-play': () => { const c = mgrCat(), i = mgrItem(); Sound.play(partsFor(c, i, 'name')); },
    'mgr-record': () => toggleRecording(),
    'reset-all': async () => {
      if (!window.confirm('Remove all saved settings, renamed words, pictures and recordings from this device?')) return;
      Settings.reset(); await Media.clear();
      state.gateOk = false; state.idx = {};
      syncMuteButton(); renderParents(); showPraise('All reset ✔');
    },
  };

  function submitGate() {
    const v = Number(($('#gate-input') || {}).value);
    const msg = $('#gate-msg');
    if (gateQ && v === gateQ.a + gateQ.b) { state.gateOk = true; renderParents(); return; }
    if (msg) msg.textContent = 'Not quite – this area is for grown-ups. Please try again.';
    const input = $('#gate-input'); if (input) { input.value = ''; input.focus(); }
  }

  /* form controls (switches, sliders, selects, file pickers) */
  function onChange(e) {
    const t = e.target;
    const bind = t.dataset && t.dataset.bind;
    if (!bind) return;
    switch (bind) {
      case 'sound-on':
        Sound.setMuted(!t.checked); syncMuteButton(); break;
      case 'volume':
        Settings.set('volume', Number(t.value)); break;
      case 'rate':
        Settings.set('rate', Number(t.value)); break;
      case 'voice':
        Settings.set('voiceURI', t.value); Sound.play([phrase('Hello, little star!')]); break;
      case 'cat-visible': {
        let hidden = (Settings.get('hidden') || []).filter((id) => id !== t.dataset.cat);
        if (!t.checked) hidden.push(t.dataset.cat);
        if (hidden.length >= CATEGORIES.length) { t.checked = true; hidden = hidden.filter((id) => id !== t.dataset.cat); }
        Settings.set('hidden', hidden);
        const s = $('#cat-summary');
        if (s) s.textContent = `${CATEGORIES.length - hidden.length} of ${CATEGORIES.length} categories are showing on the Home screen.`;
        break;
      }
      case 'mgr-cat': {
        state.mgr.cat = t.value; state.mgr.item = catById(t.value).items[0].id; renderManager(); break;
      }
      case 'mgr-item':
        state.mgr.item = t.value; renderManager(); break;
      case 'mgr-image':
        if (t.files && t.files[0]) saveFile('image', t.files[0]); break;
      case 'mgr-audio':
        if (t.files && t.files[0]) saveFile('audio', t.files[0]); break;
      default: break;
    }
  }

  function syncMuteButton() {
    const m = Sound.isMuted();
    const b = $('#btn-mute');
    b.setAttribute('aria-pressed', String(m));
    b.setAttribute('aria-label', m ? 'Sound is off. Tap to turn it on.' : 'Sound is on. Tap to mute.');
    b.textContent = m ? '🔇' : '🔊';
  }

  /* ===================================================================
     15. START-UP
     =================================================================== */
  function makeBubbles() {
    const box = $('#bubbles');
    const colors = ['#FFC8DD', '#BDE0FE', '#DCCBF7', '#BFF1D6', '#FFF1A8'];
    const n = window.innerWidth < 600 ? 9 : 14;
    for (let i = 0; i < n; i++) {
      const b = el('span', { class: 'bubble' });
      b.style.setProperty('--s', Math.round(rand(18, 56)) + 'px');
      b.style.setProperty('--t', Math.round(rand(14, 28)) + 's');
      b.style.setProperty('--d', '-' + Math.round(rand(0, 24)) + 's');
      b.style.setProperty('--sw', Math.round(rand(-40, 40)) + 'px');
      b.style.setProperty('--bc', pick(colors));
      b.style.left = Math.round(rand(0, 96)) + '%';
      box.append(b);
    }
  }

  function init() {
    makeBubbles();
    syncMuteButton();

    /* Stop accidental double taps: a second click on the same button within a moment is ignored. */
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('button');
      if (!b) return;
      const now = performance.now();
      if (b._lastTap && now - b._lastTap < CONFIG.tapLockMs) { e.stopPropagation(); e.preventDefault(); return; }
      b._lastTap = now;
    }, true);

    /* The first touch unlocks audio on phones. */
    ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => document.addEventListener(ev, () => Sound.unlock(), { once: true, passive: true }));

    /* One click handler for the whole app. */
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act]');
      if (!t || t.disabled) return;
      const fn = ACTIONS[t.dataset.act];
      if (!fn) return;
      if (t.tagName === 'BUTTON' && !t.classList.contains('chip')) {
        const r = t.getBoundingClientRect();
        sparkle(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, 5);
      }
      if (t.matches('.thumb, .chip, .choice, .game-card, .rhyme-card, .cat-open, .tap')) popElement(t);
      fn(t, e);
    });

    document.addEventListener('change', onChange);
    document.addEventListener('input', (e) => {
      const b = e.target.dataset && e.target.dataset.bind;
      if (b === 'volume') Settings.set('volume', Number(e.target.value));
      if (b === 'rate') Settings.set('rate', Number(e.target.value));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.id === 'gate-input') submitGate();
      if (state.view !== 'learn' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') ACTIONS.next();
      if (e.key === 'ArrowLeft') ACTIONS.prev();
    });
    document.addEventListener('voiceschanged-app', () => { const s = $('#voice-select'); if (s) fillVoiceOptions(s); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.stop(); });
    window.addEventListener('hashchange', () => {            // Back / Forward buttons
      const p = location.hash.replace(/^#\/?/, '');
      if (p && VIEWS.includes(p.split('/')[0]) && p !== currentPath) { currentPath = p; route(p); }
    });
    window.addEventListener('pagehide', () => Sound.stop());

    // Load saved pictures/recordings first (quick), then show the first screen. No sound is played here.
    Promise.race([Media.init(), new Promise((r) => setTimeout(r, 1500))]).then(() => {
      const p = location.hash.replace(/^#\/?/, '');
      currentPath = p && VIEWS.includes(p.split('/')[0]) ? p : 'home';
      route(currentPath);
    });
  }

  init();
})();
