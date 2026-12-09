(() => {
  'use strict';

  // Common everyday foods & typical portions with standard dietary fiber (grams per serving)
  const COMMON_FIBER_FOODS = [
    // Grains, Cereals & Breads
    { name: 'Oatmeal (1 cup cooked)', fiberG: 4.0, aliases: ['oatmeal', 'rolled oats', 'oats', 'porridge'] },
    { name: 'Steel-cut oats (1 cup cooked)', fiberG: 5.0, aliases: ['steel-cut oats', 'steel cut oats'] },
    { name: 'Overnight oats (1 cup)', fiberG: 6.0, aliases: ['overnight oats'] },
    { name: 'Quinoa (1 cup cooked)', fiberG: 5.2, aliases: ['quinoa'] },
    { name: 'Brown rice (1 cup cooked)', fiberG: 3.5, aliases: ['brown rice'] },
    { name: 'White rice (1 cup cooked)', fiberG: 0.6, aliases: ['white rice', 'rice'] },
    { name: 'Wild rice (1 cup cooked)', fiberG: 3.0, aliases: ['wild rice'] },
    { name: 'Barley (1 cup cooked)', fiberG: 6.0, aliases: ['barley', 'pearl barley'] },
    { name: 'Farro (1 cup cooked)', fiberG: 5.0, aliases: ['farro'] },
    { name: 'Buckwheat (1 cup cooked)', fiberG: 4.5, aliases: ['buckwheat'] },
    { name: 'Bulgur (1 cup cooked)', fiberG: 8.2, aliases: ['bulgur', 'tabbouleh'] },
    { name: 'Whole wheat bread (1 slice)', fiberG: 2.0, aliases: ['whole wheat bread', 'whole grain bread', 'wheat toast', 'whole wheat toast'] },
    { name: 'Sourdough bread (1 slice)', fiberG: 1.2, aliases: ['sourdough', 'sourdough bread', 'sourdough toast'] },
    { name: 'White bread (1 slice)', fiberG: 0.7, aliases: ['white bread', 'toast', 'bread'] },
    { name: 'Rye bread (1 slice)', fiberG: 2.0, aliases: ['rye bread'] },
    { name: 'Avocado toast (1 slice)', fiberG: 6.5, aliases: ['avocado toast'] },
    { name: 'English muffin (whole wheat)', fiberG: 4.4, aliases: ['whole wheat english muffin', 'english muffin'] },
    { name: 'Bagel (1 medium)', fiberG: 2.1, aliases: ['bagel'] },
    { name: 'Whole wheat pasta (1 cup cooked)', fiberG: 6.0, aliases: ['whole wheat pasta'] },
    { name: 'Pasta (1 cup cooked)', fiberG: 2.5, aliases: ['pasta', 'spaghetti', 'noodles'] },
    { name: 'Corn tortilla (2 tortillas)', fiberG: 3.0, aliases: ['corn tortilla', 'corn tortillas'] },
    { name: 'Flour tortilla (1 medium)', fiberG: 1.5, aliases: ['flour tortilla', 'tortilla', 'wrap'] },
    { name: 'Bran flakes cereal (1 cup)', fiberG: 7.0, aliases: ['bran flakes', 'all bran', 'bran cereal'] },
    { name: 'Granola (1/2 cup)', fiberG: 3.5, aliases: ['granola'] },
    { name: 'Popcorn (3 cups air-popped)', fiberG: 3.6, aliases: ['popcorn'] },
    { name: 'Whole grain crackers (6 crackers)', fiberG: 3.0, aliases: ['whole grain crackers', 'crackers'] },

    // Legumes, Beans & Soy
    { name: 'Black beans (1/2 cup cooked)', fiberG: 7.5, aliases: ['black beans', 'black bean'] },
    { name: 'Lentils (1/2 cup cooked)', fiberG: 7.8, aliases: ['lentils', 'lentil', 'lentil soup'] },
    { name: 'Chickpeas (1/2 cup cooked)', fiberG: 6.2, aliases: ['chickpeas', 'chickpea', 'garbanzo beans', 'garbanzo'] },
    { name: 'Kidney beans (1/2 cup cooked)', fiberG: 6.5, aliases: ['kidney beans', 'red beans'] },
    { name: 'Pinto beans (1/2 cup cooked)', fiberG: 7.7, aliases: ['pinto beans', 'beans'] },
    { name: 'Navy beans (1/2 cup cooked)', fiberG: 9.5, aliases: ['navy beans'] },
    { name: 'Refried beans (1/2 cup)', fiberG: 6.0, aliases: ['refried beans'] },
    { name: 'Split peas (1/2 cup cooked)', fiberG: 8.1, aliases: ['split peas', 'split pea soup'] },
    { name: 'Edamame (1/2 cup shelled)', fiberG: 4.0, aliases: ['edamame'] },
    { name: 'Green peas (1/2 cup cooked)', fiberG: 4.4, aliases: ['green peas', 'peas'] },
    { name: 'Hummus (1/4 cup)', fiberG: 3.5, aliases: ['hummus'] },
    { name: 'Tofu (1/2 cup)', fiberG: 1.5, aliases: ['tofu'] },
    { name: 'Tempeh (1/2 cup)', fiberG: 5.5, aliases: ['tempeh'] },

    // Fruits
    { name: 'Apple (1 medium with skin)', fiberG: 4.4, aliases: ['apple', 'apples'] },
    { name: 'Banana (1 medium)', fiberG: 3.1, aliases: ['banana', 'bananas'] },
    { name: 'Raspberries (1 cup)', fiberG: 8.0, aliases: ['raspberries', 'raspberry'] },
    { name: 'Blackberries (1 cup)', fiberG: 7.6, aliases: ['blackberries', 'blackberry'] },
    { name: 'Blueberries (1 cup)', fiberG: 3.6, aliases: ['blueberries', 'blueberry'] },
    { name: 'Strawberries (1 cup)', fiberG: 3.0, aliases: ['strawberries', 'strawberry'] },
    { name: 'Mixed berries (1 cup)', fiberG: 5.0, aliases: ['mixed berries', 'berries'] },
    { name: 'Pear (1 medium)', fiberG: 5.5, aliases: ['pear', 'pears'] },
    { name: 'Avocado (1/2 medium)', fiberG: 5.0, aliases: ['avocado', 'guacamole'] },
    { name: 'Orange (1 medium)', fiberG: 3.1, aliases: ['orange', 'oranges', 'mandarin', 'clementine'] },
    { name: 'Grapefruit (1/2 medium)', fiberG: 2.0, aliases: ['grapefruit'] },
    { name: 'Kiwi (2 medium)', fiberG: 4.2, aliases: ['kiwi', 'kiwis'] },
    { name: 'Mango (1 cup diced)', fiberG: 2.6, aliases: ['mango'] },
    { name: 'Peach (1 medium)', fiberG: 2.2, aliases: ['peach', 'peaches', 'nectarine'] },
    { name: 'Plum (2 small)', fiberG: 1.8, aliases: ['plum', 'plums'] },
    { name: 'Cherries (1 cup)', fiberG: 3.0, aliases: ['cherries'] },
    { name: 'Grapes (1 cup)', fiberG: 1.4, aliases: ['grapes'] },
    { name: 'Pineapple (1 cup)', fiberG: 2.3, aliases: ['pineapple'] },
    { name: 'Watermelon (1 cup)', fiberG: 0.6, aliases: ['watermelon'] },
    { name: 'Figs (2 medium fresh)', fiberG: 2.9, aliases: ['figs', 'fig'] },
    { name: 'Dates (2 Medjool)', fiberG: 3.2, aliases: ['dates', 'date'] },
    { name: 'Prunes (4 dried)', fiberG: 2.7, aliases: ['prunes'] },
    { name: 'Raisins (1/4 cup)', fiberG: 1.6, aliases: ['raisins'] },

    // Vegetables
    { name: 'Broccoli (1 cup cooked)', fiberG: 5.1, aliases: ['broccoli'] },
    { name: 'Brussels sprouts (1 cup cooked)', fiberG: 4.1, aliases: ['brussels sprouts', 'brussel sprouts'] },
    { name: 'Artichoke (1 medium cooked)', fiberG: 6.9, aliases: ['artichoke', 'artichokes'] },
    { name: 'Sweet potato (1 medium baked)', fiberG: 3.8, aliases: ['sweet potato', 'yam'] },
    { name: 'Baked potato with skin (1 medium)', fiberG: 3.6, aliases: ['baked potato', 'potato', 'potatoes'] },
    { name: 'Carrots (1 cup raw/cooked)', fiberG: 3.6, aliases: ['carrots', 'carrot'] },
    { name: 'Spinach (1 cup cooked)', fiberG: 4.3, aliases: ['cooked spinach'] },
    { name: 'Spinach / Salad greens (2 cups raw)', fiberG: 1.6, aliases: ['spinach', 'salad greens', 'mixed greens', 'lettuce', 'arugula', 'caesar salad', 'salad'] },
    { name: 'Kale (1 cup cooked)', fiberG: 4.7, aliases: ['kale'] },
    { name: 'Cauliflower (1 cup cooked)', fiberG: 2.9, aliases: ['cauliflower'] },
    { name: 'Green beans (1 cup cooked)', fiberG: 4.0, aliases: ['green beans', 'string beans'] },
    { name: 'Asparagus (1 cup cooked)', fiberG: 3.6, aliases: ['asparagus'] },
    { name: 'Cabbage (1 cup cooked)', fiberG: 2.8, aliases: ['cabbage', 'coleslaw', 'sauerkraut'] },
    { name: 'Butternut squash (1 cup cooked)', fiberG: 6.6, aliases: ['butternut squash', 'squash'] },
    { name: 'Zucchini (1 cup cooked)', fiberG: 1.8, aliases: ['zucchini'] },
    { name: 'Eggplant (1 cup cooked)', fiberG: 2.5, aliases: ['eggplant'] },
    { name: 'Beets (1 cup cooked)', fiberG: 3.4, aliases: ['beets', 'beet'] },
    { name: 'Okra (1 cup cooked)', fiberG: 4.0, aliases: ['okra'] },
    { name: 'Bell pepper (1 medium)', fiberG: 2.5, aliases: ['bell pepper', 'peppers', 'pepper'] },
    { name: 'Tomato (1 medium)', fiberG: 1.5, aliases: ['tomato', 'tomatoes', 'cherry tomatoes'] },
    { name: 'Cucumber (1 cup sliced)', fiberG: 0.7, aliases: ['cucumber'] },
    { name: 'Celery (2 stalks)', fiberG: 1.6, aliases: ['celery'] },
    { name: 'Mushrooms (1 cup cooked)', fiberG: 1.7, aliases: ['mushrooms', 'mushroom'] },
    { name: 'Onion (1/2 cup chopped)', fiberG: 1.4, aliases: ['onion', 'onions'] },
    { name: 'Corn (1 ear / 1 cup)', fiberG: 3.6, aliases: ['corn', 'sweet corn'] },
    { name: 'Vegetable soup (1 cup)', fiberG: 3.0, aliases: ['vegetable soup', 'minestrone'] },

    // Nuts & Seeds
    { name: 'Chia seeds (1 tbsp)', fiberG: 4.1, aliases: ['chia seeds', 'chia'] },
    { name: 'Flaxseed ground (1 tbsp)', fiberG: 2.0, aliases: ['ground flaxseed', 'flaxseed', 'flax seeds', 'flax'] },
    { name: 'Psyllium husk (1 tbsp)', fiberG: 5.0, aliases: ['psyllium husk', 'psyllium', 'metamucil'] },
    { name: 'Almonds (1 oz / ~23 nuts)', fiberG: 3.5, aliases: ['almonds', 'almond'] },
    { name: 'Almond butter (2 tbsp)', fiberG: 3.3, aliases: ['almond butter'] },
    { name: 'Peanut butter (2 tbsp)', fiberG: 2.6, aliases: ['peanut butter'] },
    { name: 'Peanuts (1 oz)', fiberG: 2.4, aliases: ['peanuts', 'peanut'] },
    { name: 'Walnuts (1 oz)', fiberG: 1.9, aliases: ['walnuts', 'walnut'] },
    { name: 'Pistachios (1 oz)', fiberG: 2.9, aliases: ['pistachios', 'pistachio'] },
    { name: 'Pecans (1 oz)', fiberG: 2.7, aliases: ['pecans', 'pecan'] },
    { name: 'Cashews (1 oz)', fiberG: 0.9, aliases: ['cashews', 'cashew'] },
    { name: 'Pumpkin seeds (1 oz)', fiberG: 1.8, aliases: ['pumpkin seeds', 'pepitas'] },
    { name: 'Sunflower seeds (1 oz)', fiberG: 2.5, aliases: ['sunflower seeds'] },
    { name: 'Hemp seeds (2 tbsp)', fiberG: 1.2, aliases: ['hemp seeds', 'hemp hearts'] },
    { name: 'Tahini / Sesame paste (2 tbsp)', fiberG: 2.8, aliases: ['tahini', 'sesame seeds'] },
    { name: 'Trail mix (1/4 cup)', fiberG: 2.2, aliases: ['trail mix'] },

    // Other Everyday Items & Proteins/Dairy
    { name: 'Dark chocolate 70% (1 oz)', fiberG: 3.1, aliases: ['dark chocolate'] },
    { name: 'Cocoa powder (1 tbsp)', fiberG: 2.0, aliases: ['cocoa powder', 'cacao'] },
    { name: 'Protein bar (1 bar)', fiberG: 5.0, aliases: ['protein bar', 'fiber bar', 'granola bar'] },
    { name: 'Smoothie berry greens (12 oz)', fiberG: 6.0, aliases: ['smoothie', 'green smoothie'] },
    { name: 'Burrito bowl with beans', fiberG: 10.5, aliases: ['burrito bowl'] },
    { name: 'Greek yogurt (3/4 cup)', fiberG: 0.0, aliases: ['greek yogurt', 'yogurt'] },
    { name: 'Eggs (2 large)', fiberG: 0.0, aliases: ['eggs', 'egg', 'omelet', 'scrambled eggs'] },
    { name: 'Chicken breast (4 oz)', fiberG: 0.0, aliases: ['chicken', 'chicken breast'] },
    { name: 'Salmon (4 oz)', fiberG: 0.0, aliases: ['salmon', 'fish'] },
    { name: 'Cheese (1 oz)', fiberG: 0.0, aliases: ['cheese', 'cheddar', 'mozzarella'] },
    { name: 'Turkey sandwich (whole grain)', fiberG: 4.0, aliases: ['turkey sandwich', 'sandwich'] },
  ];

  function normalizeFoodKey(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s'-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function roundFiber(val) {
    return Math.round(val * 10) / 10;
  }

  function roundUnitRate(val) {
    return Math.round(val * 10000) / 10000;
  }

  function parseLeadingFoodQuantity(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw) {
      return { hasLeadingQty: false, quantity: 1, itemName: '' };
    }
    const m = raw.match(/^(?:(\d+(?:\.\d+)?)|(\d+)\s*\/\s*(\d+))\s*(?:[×x]\s+|\s+)(.+?)$/i);
    if (!m) {
      return { hasLeadingQty: false, quantity: 1, itemName: raw.replace(/\s+/g, ' ').trim() };
    }
    let qty = NaN;
    if (m[1] !== undefined) {
      qty = Number(m[1]);
    } else if (m[2] !== undefined && m[3] !== undefined) {
      const num = Number(m[2]);
      const den = Number(m[3]);
      if (den > 0) qty = num / den;
    }
    const rest = String(m[4] || '').replace(/\s+/g, ' ').trim();
    if (!Number.isFinite(qty) || qty <= 0 || qty > 1000 || !rest) {
      return { hasLeadingQty: false, quantity: 1, itemName: raw.replace(/\s+/g, ' ').trim() };
    }
    return {
      hasLeadingQty: true,
      quantity: Math.round(qty * 1000) / 1000,
      itemName: rest,
    };
  }

  function getPersonalEntries(personalDict) {
    if (!personalDict || typeof personalDict !== 'object') return [];
    const list = [];
    Object.keys(personalDict).forEach((key) => {
      const item = personalDict[key];
      if (!item || typeof item !== 'object') return;
      const name = String(item.name || key).trim();
      const rawPerUnit = Number(item.fiberPerUnit ?? item.fiberG);
      if (!name || !Number.isFinite(rawPerUnit) || rawPerUnit < 0) return;
      const fiberPerUnit = roundUnitRate(rawPerUnit);
      list.push({
        key: normalizeFoodKey(name),
        name,
        fiberPerUnit,
        fiberG: roundFiber(fiberPerUnit),
        source: 'personal',
        updatedAt: Number(item.updatedAt) || 0,
      });
    });
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  function estimateFiberFromText(rawText, personalDict) {
    const clean = normalizeFoodKey(rawText);
    if (!clean) {
      return { fiberG: null, fiberPerUnit: null, mode: 'empty', matches: [] };
    }

    const personalList = getPersonalEntries(personalDict);

    // 1. Exact personal memory match always takes top priority
    const exactPersonal = personalList.find((item) => item.key === clean);
    if (exactPersonal) {
      return {
        fiberG: exactPersonal.fiberG,
        fiberPerUnit: exactPersonal.fiberPerUnit,
        mode: 'personal-exact',
        matches: [
          {
            name: exactPersonal.name,
            fiberG: exactPersonal.fiberG,
            fiberPerUnit: exactPersonal.fiberPerUnit,
            source: 'personal',
          },
        ],
      };
    }

    // 2. Exact built-in dictionary name or alias match (default 1 standard serving)
    for (let i = 0; i < COMMON_FIBER_FOODS.length; i += 1) {
      const item = COMMON_FIBER_FOODS[i];
      if (normalizeFoodKey(item.name) === clean) {
        const rate = roundUnitRate(item.fiberG);
        return {
          fiberG: roundFiber(rate),
          fiberPerUnit: rate,
          mode: 'dict-exact',
          matches: [{ name: item.name, fiberG: roundFiber(rate), fiberPerUnit: rate, source: 'dictionary' }],
        };
      }
      for (let j = 0; j < item.aliases.length; j += 1) {
        if (normalizeFoodKey(item.aliases[j]) === clean) {
          const rate = roundUnitRate(item.fiberG);
          return {
            fiberG: roundFiber(rate),
            fiberPerUnit: rate,
            mode: 'dict-exact',
            matches: [{ name: item.name, fiberG: roundFiber(rate), fiberPerUnit: rate, source: 'dictionary' }],
          };
        }
      }
    }

    // 3. Mixed meal keyword scan (personal entries prioritized, longest phrases matched first without double-counting)
    const phraseCandidates = [];
    personalList.forEach((p) => {
      if (p.key.length >= 2) {
        phraseCandidates.push({
          phrase: p.key,
          name: p.name,
          fiberPerUnit: p.fiberPerUnit,
          fiberG: p.fiberG,
          source: 'personal',
          priority: 2,
        });
      }
    });

    COMMON_FIBER_FOODS.forEach((item) => {
      item.aliases.forEach((alias) => {
        const normAlias = normalizeFoodKey(alias);
        if (normAlias.length >= 2) {
          phraseCandidates.push({
            phrase: normAlias,
            name: item.name,
            fiberPerUnit: roundUnitRate(item.fiberG),
            fiberG: roundFiber(item.fiberG),
            source: 'dictionary',
            priority: 1,
          });
        }
      });
    });

    // Sort by phrase word/char length descending, then personal priority descending
    phraseCandidates.sort((a, b) => {
      if (b.phrase.length !== a.phrase.length) return b.phrase.length - a.phrase.length;
      return b.priority - a.priority;
    });

    const consumed = new Array(clean.length).fill(false);
    const matches = [];
    const matchedNames = new Set();

    phraseCandidates.forEach((cand) => {
      const re = new RegExp(`(?:^|\\s)${escapeRegex(cand.phrase)}(?=\\s|$)`, 'g');
      let m;
      while ((m = re.exec(clean)) !== null) {
        const leadingSpace = m[0].startsWith(' ') ? 1 : 0;
        const start = m.index + leadingSpace;
        const end = start + cand.phrase.length;
        let overlaps = false;
        for (let idx = start; idx < end; idx += 1) {
          if (consumed[idx]) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;
        for (let idx = start; idx < end; idx += 1) {
          consumed[idx] = true;
        }
        if (!matchedNames.has(`${cand.source}:${cand.name}`)) {
          matchedNames.add(`${cand.source}:${cand.name}`);
          matches.push({
            name: cand.name,
            fiberPerUnit: cand.fiberPerUnit,
            fiberG: cand.fiberG,
            source: cand.source,
          });
        }
      }
    });

    if (matches.length === 0) {
      return { fiberG: null, fiberPerUnit: null, mode: 'none', matches: [] };
    }

    const totalRate = roundUnitRate(matches.reduce((sum, m) => sum + m.fiberPerUnit, 0));
    return {
      fiberG: roundFiber(totalRate),
      fiberPerUnit: totalRate,
      mode: matches.length > 1 ? 'multi' : 'single',
      matches,
    };
  }

  function getFoodSuggestions(query, personalDict, mealHistory, limit = 8) {
    const parsedQuery = parseLeadingFoodQuantity(query);
    const effectiveQuery = parsedQuery.hasLeadingQty ? parsedQuery.itemName : query;
    const q = normalizeFoodKey(effectiveQuery);
    const results = [];
    const seenKeys = new Set();

    const personalList = getPersonalEntries(personalDict);
    personalList.forEach((item) => {
      if (!q || (item.key.includes(q) && item.key !== q)) {
        if (!seenKeys.has(item.key)) {
          seenKeys.add(item.key);
          results.push({
            name: item.name,
            fiberG: item.fiberG,
            fiberPerUnit: item.fiberPerUnit,
            source: 'personal',
          });
        }
      }
    });

    if (Array.isArray(mealHistory)) {
      mealHistory.forEach((mealName) => {
        const key = normalizeFoodKey(mealName);
        if (!key || seenKeys.has(key)) return;
        if (!q || (key.includes(q) && key !== q)) {
          seenKeys.add(key);
          const est = estimateFiberFromText(mealName, personalDict);
          results.push({
            name: mealName,
            fiberG: est.fiberG,
            fiberPerUnit: est.fiberPerUnit,
            source: 'history',
          });
        }
      });
    }

    COMMON_FIBER_FOODS.forEach((item) => {
      const key = normalizeFoodKey(item.name);
      const aliasHit = item.aliases.some((a) => normalizeFoodKey(a).includes(q));
      if (seenKeys.has(key)) return;
      if (!q || (key.includes(q) || aliasHit)) {
        // Avoid showing exact duplicate of typed query
        if (q && (key === q || item.aliases.some((a) => normalizeFoodKey(a) === q))) {
          return;
        }
        seenKeys.add(key);
        const rate = roundUnitRate(item.fiberG);
        results.push({
          name: item.name,
          fiberG: roundFiber(rate),
          fiberPerUnit: rate,
          source: 'dictionary',
        });
      }
    });

    return results.slice(0, limit);
  }

  const api = {
    COMMON_FIBER_FOODS,
    normalizeFoodKey,
    parseLeadingFoodQuantity,
    roundFiber,
    estimateFiberFromText,
    getFoodSuggestions,
  };

  globalThis.GLYCO_FIBER_DICT = api;
})();
