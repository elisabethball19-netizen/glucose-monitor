(() => {
  'use strict';

  const FIBER_UNITS = ['serving', 'cup', 'oz', 'g', 'tbsp', 'piece'];

  const UNIT_SYNONYMS = {
    serving: 'serving',
    servings: 'serving',
    srv: 'serving',
    cup: 'cup',
    cups: 'cup',
    oz: 'oz',
    ounce: 'oz',
    ounces: 'oz',
    g: 'g',
    gram: 'g',
    grams: 'g',
    tbsp: 'tbsp',
    tbsps: 'tbsp',
    tablespoon: 'tbsp',
    tablespoons: 'tbsp',
    piece: 'piece',
    pieces: 'piece',
    pc: 'piece',
    pcs: 'piece',
  };

  function normalizeFiberUnitStrict(raw) {
    const clean = String(raw || '').trim().toLowerCase();
    return UNIT_SYNONYMS[clean] || null;
  }

  function normalizeFiberUnit(raw) {
    return normalizeFiberUnitStrict(raw) || 'serving';
  }

  function formatFiberUnit(qty, unit) {
    const u = normalizeFiberUnit(unit);
    const n = Number(qty);
    const isOne = Number.isFinite(n) && Math.abs(n - 1) < 1e-6;
    if (u === 'serving') return isOne ? 'serving' : 'servings';
    if (u === 'cup') return isOne ? 'cup' : 'cups';
    if (u === 'piece') return isOne ? 'piece' : 'pieces';
    return u;
  }

  // Common everyday foods & typical portions with standard dietary fiber and unit
  const COMMON_FIBER_FOODS = [
    // Grains, Cereals & Breads
    { name: 'Oatmeal (1 cup cooked)', itemName: 'Oatmeal', unit: 'cup', fiberG: 4.0, aliases: ['oatmeal', 'rolled oats', 'oats', 'porridge'] },
    { name: 'Steel-cut oats (1 cup cooked)', itemName: 'Steel-cut oats', unit: 'cup', fiberG: 5.0, aliases: ['steel-cut oats', 'steel cut oats'] },
    { name: 'Overnight oats (1 cup)', itemName: 'Overnight oats', unit: 'cup', fiberG: 6.0, aliases: ['overnight oats'] },
    { name: 'Quinoa (1 cup cooked)', itemName: 'Quinoa', unit: 'cup', fiberG: 5.2, aliases: ['quinoa'] },
    { name: 'Brown rice (1 cup cooked)', itemName: 'Brown rice', unit: 'cup', fiberG: 3.5, aliases: ['brown rice'] },
    { name: 'White rice (1 cup cooked)', itemName: 'White rice', unit: 'cup', fiberG: 0.6, aliases: ['white rice', 'rice'] },
    { name: 'Wild rice (1 cup cooked)', itemName: 'Wild rice', unit: 'cup', fiberG: 3.0, aliases: ['wild rice'] },
    { name: 'Barley (1 cup cooked)', itemName: 'Barley', unit: 'cup', fiberG: 6.0, aliases: ['barley', 'pearl barley'] },
    { name: 'Farro (1 cup cooked)', itemName: 'Farro', unit: 'cup', fiberG: 5.0, aliases: ['farro'] },
    { name: 'Buckwheat (1 cup cooked)', itemName: 'Buckwheat', unit: 'cup', fiberG: 4.5, aliases: ['buckwheat'] },
    { name: 'Bulgur (1 cup cooked)', itemName: 'Bulgur', unit: 'cup', fiberG: 8.2, aliases: ['bulgur', 'tabbouleh'] },
    { name: 'Whole wheat bread (1 slice)', itemName: 'Whole wheat bread', unit: 'piece', fiberG: 2.0, aliases: ['whole wheat bread', 'whole grain bread', 'wheat toast', 'whole wheat toast'] },
    { name: 'Sourdough bread (1 slice)', itemName: 'Sourdough bread', unit: 'piece', fiberG: 1.2, aliases: ['sourdough', 'sourdough bread', 'sourdough toast'] },
    { name: 'White bread (1 slice)', itemName: 'White bread', unit: 'piece', fiberG: 0.7, aliases: ['white bread', 'toast', 'bread'] },
    { name: 'Rye bread (1 slice)', itemName: 'Rye bread', unit: 'piece', fiberG: 2.0, aliases: ['rye bread'] },
    { name: 'Avocado toast (1 slice)', itemName: 'Avocado toast', unit: 'piece', fiberG: 6.5, aliases: ['avocado toast'] },
    { name: 'English muffin (whole wheat)', itemName: 'Whole wheat English muffin', unit: 'piece', fiberG: 4.4, aliases: ['whole wheat english muffin', 'english muffin'] },
    { name: 'Bagel (1 medium)', itemName: 'Bagel', unit: 'piece', fiberG: 2.1, aliases: ['bagel'] },
    { name: 'Whole wheat pasta (1 cup cooked)', itemName: 'Whole wheat pasta', unit: 'cup', fiberG: 6.0, aliases: ['whole wheat pasta'] },
    { name: 'Pasta (1 cup cooked)', itemName: 'Pasta', unit: 'cup', fiberG: 2.5, aliases: ['pasta', 'spaghetti', 'noodles'] },
    { name: 'Corn tortilla (2 tortillas)', unit: 'serving', fiberG: 3.0, unitRates: { serving: 3.0, piece: 1.5 }, aliases: ['corn tortilla', 'corn tortillas'] },
    { name: 'Flour tortilla (1 medium)', itemName: 'Flour tortilla', unit: 'piece', fiberG: 1.5, aliases: ['flour tortilla', 'tortilla', 'wrap'] },
    { name: 'Bran flakes cereal (1 cup)', itemName: 'Bran flakes cereal', unit: 'cup', fiberG: 7.0, aliases: ['bran flakes', 'all bran', 'bran cereal'] },
    { name: 'Granola (1/2 cup)', unit: 'serving', fiberG: 3.5, unitRates: { serving: 3.5, cup: 7.0 }, aliases: ['granola'] },
    { name: 'Popcorn (3 cups air-popped)', unit: 'serving', fiberG: 3.6, unitRates: { serving: 3.6, cup: 1.2 }, aliases: ['popcorn'] },
    { name: 'Whole grain crackers (6 crackers)', unit: 'serving', fiberG: 3.0, unitRates: { serving: 3.0, piece: 0.5 }, aliases: ['whole grain crackers', 'crackers'] },

    // Legumes, Beans & Soy
    { name: 'Black beans (1/2 cup cooked)', unit: 'serving', fiberG: 7.5, unitRates: { serving: 7.5, cup: 15.0 }, aliases: ['black beans', 'black bean'] },
    { name: 'Lentils (1/2 cup cooked)', unit: 'serving', fiberG: 7.8, unitRates: { serving: 7.8, cup: 15.6 }, aliases: ['lentils', 'lentil', 'lentil soup'] },
    { name: 'Chickpeas (1/2 cup cooked)', unit: 'serving', fiberG: 6.2, unitRates: { serving: 6.2, cup: 12.4 }, aliases: ['chickpeas', 'chickpea', 'garbanzo beans', 'garbanzo'] },
    { name: 'Kidney beans (1/2 cup cooked)', unit: 'serving', fiberG: 6.5, unitRates: { serving: 6.5, cup: 13.0 }, aliases: ['kidney beans', 'red beans'] },
    { name: 'Pinto beans (1/2 cup cooked)', unit: 'serving', fiberG: 7.7, unitRates: { serving: 7.7, cup: 15.4 }, aliases: ['pinto beans', 'beans'] },
    { name: 'Navy beans (1/2 cup cooked)', unit: 'serving', fiberG: 9.5, unitRates: { serving: 9.5, cup: 19.0 }, aliases: ['navy beans'] },
    { name: 'Refried beans (1/2 cup)', unit: 'serving', fiberG: 6.0, unitRates: { serving: 6.0, cup: 12.0 }, aliases: ['refried beans'] },
    { name: 'Split peas (1/2 cup cooked)', unit: 'serving', fiberG: 8.1, unitRates: { serving: 8.1, cup: 16.2 }, aliases: ['split peas', 'split pea soup'] },
    { name: 'Edamame (1/2 cup shelled)', unit: 'serving', fiberG: 4.0, unitRates: { serving: 4.0, cup: 8.0 }, aliases: ['edamame'] },
    { name: 'Green peas (1/2 cup cooked)', unit: 'serving', fiberG: 4.4, unitRates: { serving: 4.4, cup: 8.8 }, aliases: ['green peas', 'peas'] },
    { name: 'Hummus (1/4 cup)', unit: 'serving', fiberG: 3.5, unitRates: { serving: 3.5, cup: 14.0, tbsp: 0.875 }, aliases: ['hummus'] },
    { name: 'Tofu (1/2 cup)', unit: 'serving', fiberG: 1.5, unitRates: { serving: 1.5, cup: 3.0 }, aliases: ['tofu'] },
    { name: 'Tempeh (1/2 cup)', unit: 'serving', fiberG: 5.5, unitRates: { serving: 5.5, cup: 11.0 }, aliases: ['tempeh'] },

    // Fruits
    { name: 'Apple (1 medium with skin)', itemName: 'Apple', unit: 'piece', fiberG: 4.4, aliases: ['apple', 'apples'] },
    { name: 'Banana (1 medium)', itemName: 'Banana', unit: 'piece', fiberG: 3.1, aliases: ['banana', 'bananas'] },
    { name: 'Raspberries (1 cup)', itemName: 'Raspberries', unit: 'cup', fiberG: 8.0, aliases: ['raspberries', 'raspberry'] },
    { name: 'Blackberries (1 cup)', itemName: 'Blackberries', unit: 'cup', fiberG: 7.6, aliases: ['blackberries', 'blackberry'] },
    { name: 'Blueberries (1 cup)', itemName: 'Blueberries', unit: 'cup', fiberG: 3.6, aliases: ['blueberries', 'blueberry'] },
    { name: 'Strawberries (1 cup)', itemName: 'Strawberries', unit: 'cup', fiberG: 3.0, aliases: ['strawberries', 'strawberry'] },
    { name: 'Mixed berries (1 cup)', itemName: 'Mixed berries', unit: 'cup', fiberG: 5.0, aliases: ['mixed berries', 'berries'] },
    { name: 'Pear (1 medium)', itemName: 'Pear', unit: 'piece', fiberG: 5.5, aliases: ['pear', 'pears'] },
    { name: 'Avocado (1/2 medium)', unit: 'serving', fiberG: 5.0, unitRates: { serving: 5.0, piece: 10.0 }, aliases: ['avocado', 'guacamole'] },
    { name: 'Orange (1 medium)', itemName: 'Orange', unit: 'piece', fiberG: 3.1, aliases: ['orange', 'oranges', 'mandarin', 'clementine'] },
    { name: 'Grapefruit (1/2 medium)', unit: 'serving', fiberG: 2.0, unitRates: { serving: 2.0, piece: 4.0 }, aliases: ['grapefruit'] },
    { name: 'Kiwi (2 medium)', unit: 'serving', fiberG: 4.2, unitRates: { serving: 4.2, piece: 2.1 }, aliases: ['kiwi', 'kiwis'] },
    { name: 'Mango (1 cup diced)', itemName: 'Mango', unit: 'cup', fiberG: 2.6, aliases: ['mango'] },
    { name: 'Peach (1 medium)', itemName: 'Peach', unit: 'piece', fiberG: 2.2, aliases: ['peach', 'peaches', 'nectarine'] },
    { name: 'Plum (2 small)', unit: 'serving', fiberG: 1.8, unitRates: { serving: 1.8, piece: 0.9 }, aliases: ['plum', 'plums'] },
    { name: 'Cherries (1 cup)', itemName: 'Cherries', unit: 'cup', fiberG: 3.0, aliases: ['cherries'] },
    { name: 'Grapes (1 cup)', itemName: 'Grapes', unit: 'cup', fiberG: 1.4, aliases: ['grapes'] },
    { name: 'Pineapple (1 cup)', itemName: 'Pineapple', unit: 'cup', fiberG: 2.3, aliases: ['pineapple'] },
    { name: 'Watermelon (1 cup)', itemName: 'Watermelon', unit: 'cup', fiberG: 0.6, aliases: ['watermelon'] },
    { name: 'Figs (2 medium fresh)', unit: 'serving', fiberG: 2.9, unitRates: { serving: 2.9, piece: 1.45 }, aliases: ['figs', 'fig'] },
    { name: 'Dates (2 Medjool)', unit: 'serving', fiberG: 3.2, unitRates: { serving: 3.2, piece: 1.6 }, aliases: ['dates', 'date'] },
    { name: 'Prunes (4 dried)', unit: 'serving', fiberG: 2.7, unitRates: { serving: 2.7, piece: 0.675 }, aliases: ['prunes'] },
    { name: 'Raisins (1/4 cup)', unit: 'serving', fiberG: 1.6, unitRates: { serving: 1.6, cup: 6.4 }, aliases: ['raisins'] },

    // Vegetables
    { name: 'Broccoli (1 cup cooked)', itemName: 'Broccoli', unit: 'cup', fiberG: 5.1, aliases: ['broccoli'] },
    { name: 'Brussels sprouts (1 cup cooked)', itemName: 'Brussels sprouts', unit: 'cup', fiberG: 4.1, aliases: ['brussels sprouts', 'brussel sprouts'] },
    { name: 'Artichoke (1 medium cooked)', itemName: 'Artichoke', unit: 'piece', fiberG: 6.9, aliases: ['artichoke', 'artichokes'] },
    { name: 'Sweet potato (1 medium baked)', itemName: 'Sweet potato', unit: 'piece', fiberG: 3.8, aliases: ['sweet potato', 'yam'] },
    { name: 'Baked potato with skin (1 medium)', itemName: 'Baked potato', unit: 'piece', fiberG: 3.6, aliases: ['baked potato', 'potato', 'potatoes'] },
    { name: 'Carrots (1 cup raw/cooked)', itemName: 'Carrots', unit: 'cup', fiberG: 3.6, aliases: ['carrots', 'carrot'] },
    { name: 'Spinach (1 cup cooked)', itemName: 'Cooked spinach', unit: 'cup', fiberG: 4.3, aliases: ['cooked spinach'] },
    { name: 'Spinach / Salad greens (2 cups raw)', unit: 'serving', fiberG: 1.6, unitRates: { serving: 1.6, cup: 0.8 }, aliases: ['spinach', 'salad greens', 'mixed greens', 'lettuce', 'arugula', 'caesar salad', 'salad'] },
    { name: 'Kale (1 cup cooked)', itemName: 'Kale', unit: 'cup', fiberG: 4.7, aliases: ['kale'] },
    { name: 'Cauliflower (1 cup cooked)', itemName: 'Cauliflower', unit: 'cup', fiberG: 2.9, aliases: ['cauliflower'] },
    { name: 'Green beans (1 cup cooked)', itemName: 'Green beans', unit: 'cup', fiberG: 4.0, aliases: ['green beans', 'string beans'] },
    { name: 'Asparagus (1 cup cooked)', itemName: 'Asparagus', unit: 'cup', fiberG: 3.6, aliases: ['asparagus'] },
    { name: 'Cabbage (1 cup cooked)', itemName: 'Cabbage', unit: 'cup', fiberG: 2.8, aliases: ['cabbage', 'coleslaw', 'sauerkraut'] },
    { name: 'Butternut squash (1 cup cooked)', itemName: 'Butternut squash', unit: 'cup', fiberG: 6.6, aliases: ['butternut squash', 'squash'] },
    { name: 'Zucchini (1 cup cooked)', itemName: 'Zucchini', unit: 'cup', fiberG: 1.8, aliases: ['zucchini'] },
    { name: 'Eggplant (1 cup cooked)', itemName: 'Eggplant', unit: 'cup', fiberG: 2.5, aliases: ['eggplant'] },
    { name: 'Beets (1 cup cooked)', itemName: 'Beets', unit: 'cup', fiberG: 3.4, aliases: ['beets', 'beet'] },
    { name: 'Okra (1 cup cooked)', itemName: 'Okra', unit: 'cup', fiberG: 4.0, aliases: ['okra'] },
    { name: 'Bell pepper (1 medium)', itemName: 'Bell pepper', unit: 'piece', fiberG: 2.5, aliases: ['bell pepper', 'peppers', 'pepper'] },
    { name: 'Tomato (1 medium)', itemName: 'Tomato', unit: 'piece', fiberG: 1.5, aliases: ['tomato', 'tomatoes', 'cherry tomatoes'] },
    { name: 'Cucumber (1 cup sliced)', itemName: 'Cucumber', unit: 'cup', fiberG: 0.7, aliases: ['cucumber'] },
    { name: 'Celery (2 stalks)', unit: 'serving', fiberG: 1.6, unitRates: { serving: 1.6, piece: 0.8 }, aliases: ['celery'] },
    { name: 'Mushrooms (1 cup cooked)', itemName: 'Mushrooms', unit: 'cup', fiberG: 1.7, aliases: ['mushrooms', 'mushroom'] },
    { name: 'Onion (1/2 cup chopped)', unit: 'serving', fiberG: 1.4, unitRates: { serving: 1.4, cup: 2.8 }, aliases: ['onion', 'onions'] },
    { name: 'Corn (1 ear / 1 cup)', itemName: 'Corn', unit: 'piece', fiberG: 3.6, unitRates: { piece: 3.6, cup: 3.6 }, aliases: ['corn', 'sweet corn'] },
    { name: 'Vegetable soup (1 cup)', itemName: 'Vegetable soup', unit: 'cup', fiberG: 3.0, aliases: ['vegetable soup', 'minestrone'] },

    // Nuts & Seeds
    { name: 'Chia seeds (1 tbsp)', itemName: 'Chia seeds', unit: 'tbsp', fiberG: 4.1, aliases: ['chia seeds', 'chia'] },
    { name: 'Flaxseed ground (1 tbsp)', itemName: 'Ground flaxseed', unit: 'tbsp', fiberG: 2.0, aliases: ['ground flaxseed', 'flaxseed', 'flax seeds', 'flax'] },
    { name: 'Psyllium husk (1 tbsp)', itemName: 'Psyllium husk', unit: 'tbsp', fiberG: 5.0, aliases: ['psyllium husk', 'psyllium', 'metamucil'] },
    { name: 'Almonds (1 oz / ~23 nuts)', itemName: 'Almonds', unit: 'oz', fiberG: 3.5, aliases: ['almonds', 'almond'] },
    { name: 'Almond butter (2 tbsp)', unit: 'serving', fiberG: 3.3, unitRates: { serving: 3.3, tbsp: 1.65 }, aliases: ['almond butter'] },
    { name: 'Peanut butter (2 tbsp)', unit: 'serving', fiberG: 2.6, unitRates: { serving: 2.6, tbsp: 1.3 }, aliases: ['peanut butter'] },
    { name: 'Peanuts (1 oz)', itemName: 'Peanuts', unit: 'oz', fiberG: 2.4, aliases: ['peanuts', 'peanut'] },
    { name: 'Walnuts (1 oz)', itemName: 'Walnuts', unit: 'oz', fiberG: 1.9, aliases: ['walnuts', 'walnut'] },
    { name: 'Pistachios (1 oz)', itemName: 'Pistachios', unit: 'oz', fiberG: 2.9, aliases: ['pistachios', 'pistachio'] },
    { name: 'Pecans (1 oz)', itemName: 'Pecans', unit: 'oz', fiberG: 2.7, aliases: ['pecans', 'pecan'] },
    { name: 'Cashews (1 oz)', itemName: 'Cashews', unit: 'oz', fiberG: 0.9, aliases: ['cashews', 'cashew'] },
    { name: 'Pumpkin seeds (1 oz)', itemName: 'Pumpkin seeds', unit: 'oz', fiberG: 1.8, aliases: ['pumpkin seeds', 'pepitas'] },
    { name: 'Sunflower seeds (1 oz)', itemName: 'Sunflower seeds', unit: 'oz', fiberG: 2.5, aliases: ['sunflower seeds'] },
    { name: 'Hemp seeds (2 tbsp)', unit: 'serving', fiberG: 1.2, unitRates: { serving: 1.2, tbsp: 0.6 }, aliases: ['hemp seeds', 'hemp hearts'] },
    { name: 'Tahini / Sesame paste (2 tbsp)', unit: 'serving', fiberG: 2.8, unitRates: { serving: 2.8, tbsp: 1.4 }, aliases: ['tahini', 'sesame seeds'] },
    { name: 'Trail mix (1/4 cup)', unit: 'serving', fiberG: 2.2, unitRates: { serving: 2.2, cup: 8.8 }, aliases: ['trail mix'] },

    // Other Everyday Items & Proteins/Dairy
    { name: 'Dark chocolate 70% (1 oz)', itemName: 'Dark chocolate 70%', unit: 'oz', fiberG: 3.1, aliases: ['dark chocolate'] },
    { name: 'Cocoa powder (1 tbsp)', itemName: 'Cocoa powder', unit: 'tbsp', fiberG: 2.0, aliases: ['cocoa powder', 'cacao'] },
    { name: 'Protein bar (1 bar)', itemName: 'Protein bar', unit: 'piece', fiberG: 5.0, aliases: ['protein bar', 'fiber bar', 'granola bar'] },
    { name: 'Smoothie berry greens (12 oz)', unit: 'serving', fiberG: 6.0, unitRates: { serving: 6.0, oz: 0.5 }, aliases: ['smoothie', 'green smoothie'] },
    { name: 'Burrito bowl with beans', unit: 'serving', fiberG: 10.5, aliases: ['burrito bowl'] },
    { name: 'Greek yogurt (3/4 cup)', unit: 'serving', fiberG: 0.0, unitRates: { serving: 0.0, cup: 0.0 }, aliases: ['greek yogurt', 'yogurt'] },
    { name: 'Eggs (2 large)', unit: 'serving', fiberG: 0.0, unitRates: { serving: 0.0, piece: 0.0 }, aliases: ['eggs', 'egg', 'omelet', 'scrambled eggs'] },
    { name: 'Chicken breast (4 oz)', unit: 'serving', fiberG: 0.0, unitRates: { serving: 0.0, oz: 0.0 }, aliases: ['chicken', 'chicken breast'] },
    { name: 'Salmon (4 oz)', unit: 'serving', fiberG: 0.0, unitRates: { serving: 0.0, oz: 0.0 }, aliases: ['salmon', 'fish'] },
    { name: 'Cheese (1 oz)', itemName: 'Cheese', unit: 'oz', fiberG: 0.0, aliases: ['cheese', 'cheddar', 'mozzarella'] },
    { name: 'Turkey sandwich (whole grain)', unit: 'serving', fiberG: 4.0, aliases: ['turkey sandwich', 'sandwich'] },
  ];

  function normalizeFoodKey(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s'-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function makePersonalDictKey(itemName, unit) {
    const k = normalizeFoodKey(itemName);
    if (!k) return '';
    return `${k}::${normalizeFiberUnit(unit)}`;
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

  function parseLeadingQuantityValue(numStr, fracNumStr, fracDenStr) {
    if (numStr !== undefined) {
      return Number(numStr);
    }
    if (fracNumStr !== undefined && fracDenStr !== undefined) {
      const den = Number(fracDenStr);
      if (den > 0) return Number(fracNumStr) / den;
    }
    return NaN;
  }

  function parseLeadingFoodQuantityAndUnit(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw) {
      return { hasLeadingQty: false, quantity: 1, hasLeadingUnit: false, unit: null, itemName: '' };
    }

    // 1. Try leading quantity + unit (e.g. "1.5 cups lentils", "2 oz almonds", "100g oatmeal", "10 pieces raspberries")
    const unitMatch = raw.match(
      /^(?:(\d+(?:\.\d+)?)|(\d+)\s*\/\s*(\d+))\s*(servings?|cups?|ounces?|oz|grams?|g|tablespoons?|tbsps?|tbsp|pieces?|pcs?)\s+(?:of\s+)?(.+?)$/i,
    );
    if (unitMatch) {
      const qty = parseLeadingQuantityValue(unitMatch[1], unitMatch[2], unitMatch[3]);
      const unit = normalizeFiberUnitStrict(unitMatch[4]);
      const rest = String(unitMatch[5] || '').replace(/\s+/g, ' ').trim();
      if (Number.isFinite(qty) && qty > 0 && qty <= 1000 && unit && rest) {
        return {
          hasLeadingQty: true,
          quantity: Math.round(qty * 1000) / 1000,
          hasLeadingUnit: true,
          unit,
          itemName: rest,
        };
      }
    }

    // 2. Fallback to leading quantity without explicit unit (e.g. "10 raspberries", "2 × apple")
    const qtyOnlyMatch = raw.match(/^(?:(\d+(?:\.\d+)?)|(\d+)\s*\/\s*(\d+))\s*(?:[×x]\s+|\s+)(.+?)$/i);
    if (qtyOnlyMatch) {
      const qty = parseLeadingQuantityValue(qtyOnlyMatch[1], qtyOnlyMatch[2], qtyOnlyMatch[3]);
      const rest = String(qtyOnlyMatch[4] || '').replace(/\s+/g, ' ').trim();
      if (Number.isFinite(qty) && qty > 0 && qty <= 1000 && rest) {
        return {
          hasLeadingQty: true,
          quantity: Math.round(qty * 1000) / 1000,
          hasLeadingUnit: false,
          unit: null,
          itemName: rest,
        };
      }
    }

    return {
      hasLeadingQty: false,
      quantity: 1,
      hasLeadingUnit: false,
      unit: null,
      itemName: raw.replace(/\s+/g, ' ').trim(),
    };
  }

  function getPersonalEntries(personalDict) {
    if (!personalDict || typeof personalDict !== 'object') return [];
    const list = [];
    Object.keys(personalDict).forEach((key) => {
      const item = personalDict[key];
      if (!item || typeof item !== 'object') return;
      const keyParts = key.split('::');
      const fallbackName = keyParts[0] || key;
      const fallbackUnit = keyParts[1] || 'serving';
      const name = String(item.name || fallbackName).replace(/\s+/g, ' ').trim();
      const itemKey = normalizeFoodKey(name);
      const unit = normalizeFiberUnit(item.unit || fallbackUnit);
      const rawPerUnit = Number(item.fiberPerUnit ?? item.fiberG);
      if (!itemKey || !Number.isFinite(rawPerUnit) || rawPerUnit < 0) return;
      const fiberPerUnit = roundUnitRate(rawPerUnit);
      list.push({
        key: `${itemKey}::${unit}`,
        itemKey,
        unit,
        name,
        fiberPerUnit,
        fiberG: roundFiber(fiberPerUnit),
        source: 'personal',
        updatedAt: Number(item.updatedAt) || 0,
      });
    });
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  function resolveBuiltinForUnit(item, normUnit) {
    const itemUnit = normalizeFiberUnit(item.unit);
    const matchedItemName = item.itemName || item.name;
    if (!normUnit || normUnit === itemUnit) {
      const rate = roundUnitRate(item.fiberG);
      return {
        matched: true,
        fiberPerUnit: rate,
        matchedUnit: itemUnit,
        matchedItemName,
      };
    }
    if (item.unitRates && typeof item.unitRates[normUnit] === 'number') {
      const rate = roundUnitRate(item.unitRates[normUnit]);
      return {
        matched: true,
        fiberPerUnit: rate,
        matchedUnit: normUnit,
        matchedItemName,
      };
    }
    if (normUnit === 'serving') {
      const rate = roundUnitRate(item.fiberG);
      return {
        matched: true,
        fiberPerUnit: rate,
        matchedUnit: 'serving',
        matchedItemName,
      };
    }
    return {
      matched: false,
      fiberPerUnit: null,
      matchedUnit: null,
      matchedItemName,
    };
  }

  function estimateFiberFromText(rawText, personalDict, requestedUnit) {
    const clean = normalizeFoodKey(rawText);
    if (!clean) {
      return { fiberG: null, fiberPerUnit: null, matchedUnit: null, matchedItemName: null, mode: 'empty', matches: [] };
    }

    const normUnit = requestedUnit ? normalizeFiberUnitStrict(requestedUnit) : null;
    const personalList = getPersonalEntries(personalDict);

    // 1. Exact personal memory match (keyed by itemKey + unit when unit specified, else most recent unit for itemKey)
    const exactPersonal = normUnit
      ? personalList.find((item) => item.itemKey === clean && item.unit === normUnit)
      : personalList.find((item) => item.itemKey === clean);

    if (exactPersonal) {
      return {
        fiberG: exactPersonal.fiberG,
        fiberPerUnit: exactPersonal.fiberPerUnit,
        matchedUnit: exactPersonal.unit,
        matchedItemName: exactPersonal.name,
        mode: 'personal-exact',
        matches: [
          {
            name: exactPersonal.name,
            unit: exactPersonal.unit,
            fiberG: exactPersonal.fiberG,
            fiberPerUnit: exactPersonal.fiberPerUnit,
            source: 'personal',
          },
        ],
      };
    }

    // 2. Exact built-in dictionary name, itemName, or alias match
    for (let i = 0; i < COMMON_FIBER_FOODS.length; i += 1) {
      const item = COMMON_FIBER_FOODS[i];
      const baseKey = item.itemName ? normalizeFoodKey(item.itemName) : '';
      const isExactName =
        normalizeFoodKey(item.name) === clean ||
        (baseKey && baseKey === clean) ||
        item.aliases.some((alias) => normalizeFoodKey(alias) === clean);

      if (isExactName) {
        const res = resolveBuiltinForUnit(item, normUnit);
        if (!res.matched) {
          return {
            fiberG: null,
            fiberPerUnit: null,
            matchedUnit: null,
            matchedItemName: res.matchedItemName,
            mode: 'unit-mismatch',
            matches: [],
          };
        }
        return {
          fiberG: roundFiber(res.fiberPerUnit),
          fiberPerUnit: res.fiberPerUnit,
          matchedUnit: res.matchedUnit,
          matchedItemName: res.matchedItemName,
          mode: 'dict-exact',
          matches: [
            {
              name: item.name,
              unit: res.matchedUnit,
              fiberG: roundFiber(res.fiberPerUnit),
              fiberPerUnit: res.fiberPerUnit,
              source: 'dictionary',
            },
          ],
        };
      }
    }

    // 3. Mixed meal keyword scan (only applies when unit is unspecified or 'serving')
    if (normUnit && normUnit !== 'serving') {
      return { fiberG: null, fiberPerUnit: null, matchedUnit: null, matchedItemName: null, mode: 'none', matches: [] };
    }

    const phraseCandidates = [];
    const seenPersonalItem = new Set();
    // Prefer 'serving' entries first for mixed-meal component matching, then latest
    const sortedForMixed = [...personalList].sort((a, b) => {
      if (a.unit === 'serving' && b.unit !== 'serving') return -1;
      if (b.unit === 'serving' && a.unit !== 'serving') return 1;
      return b.updatedAt - a.updatedAt;
    });
    sortedForMixed.forEach((p) => {
      if (p.itemKey.length >= 2 && !seenPersonalItem.has(p.itemKey)) {
        seenPersonalItem.add(p.itemKey);
        phraseCandidates.push({
          phrase: p.itemKey,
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
      return { fiberG: null, fiberPerUnit: null, matchedUnit: null, matchedItemName: null, mode: 'none', matches: [] };
    }

    const totalRate = roundUnitRate(matches.reduce((sum, m) => sum + m.fiberPerUnit, 0));
    return {
      fiberG: roundFiber(totalRate),
      fiberPerUnit: totalRate,
      matchedUnit: 'serving',
      matchedItemName: null,
      mode: matches.length > 1 ? 'multi' : 'single',
      matches,
    };
  }

  function getFoodSuggestions(query, personalDict, mealHistory, limit = 8) {
    const parsedQuery = parseLeadingFoodQuantityAndUnit(query);
    const effectiveQuery = parsedQuery.hasLeadingQty ? parsedQuery.itemName : query;
    const q = normalizeFoodKey(effectiveQuery);
    const results = [];
    const seenKeys = new Set();

    const personalList = getPersonalEntries(personalDict);
    personalList.forEach((item) => {
      if (!q || item.itemKey.includes(q)) {
        if (!seenKeys.has(item.key)) {
          seenKeys.add(item.key);
          results.push({
            name: item.name,
            itemName: item.name,
            unit: item.unit,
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
        if (!key) return;
        const est = estimateFiberFromText(mealName, personalDict);
        const unit = est.matchedUnit || 'serving';
        const compoundKey = `${key}::${unit}`;
        if (seenKeys.has(compoundKey)) return;
        if (!q || (key.includes(q) && key !== q)) {
          seenKeys.add(compoundKey);
          results.push({
            name: mealName,
            itemName: mealName,
            unit,
            fiberG: est.fiberG,
            fiberPerUnit: est.fiberPerUnit,
            source: 'history',
          });
        }
      });
    }

    COMMON_FIBER_FOODS.forEach((item) => {
      const baseName = item.itemName || item.name;
      const itemUnit = normalizeFiberUnit(item.unit);
      const compoundKey = `${normalizeFoodKey(baseName)}::${itemUnit}`;
      const nameCompoundKey = `${normalizeFoodKey(item.name)}::${itemUnit}`;
      const aliasHit = item.aliases.some((a) => normalizeFoodKey(a).includes(q));
      if (seenKeys.has(compoundKey) || seenKeys.has(nameCompoundKey)) return;
      if (!q || normalizeFoodKey(item.name).includes(q) || aliasHit) {
        if (q && normalizeFoodKey(item.name) === q) {
          return;
        }
        seenKeys.add(compoundKey);
        const rate = roundUnitRate(item.fiberG);
        results.push({
          name: item.name,
          itemName: baseName,
          unit: itemUnit,
          fiberG: roundFiber(rate),
          fiberPerUnit: rate,
          source: 'dictionary',
        });
      }
    });

    return results.slice(0, limit);
  }

  const api = {
    FIBER_UNITS,
    COMMON_FIBER_FOODS,
    normalizeFoodKey,
    makePersonalDictKey,
    normalizeFiberUnit,
    normalizeFiberUnitStrict,
    formatFiberUnit,
    parseLeadingFoodQuantity: parseLeadingFoodQuantityAndUnit,
    parseLeadingFoodQuantityAndUnit,
    roundFiber,
    roundUnitRate,
    estimateFiberFromText,
    getFoodSuggestions,
  };

  globalThis.GLYCO_FIBER_DICT = api;
})();
