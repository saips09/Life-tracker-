import { LIBRARY } from '../../data/foodLibrary';
import { matchFood, parseItem, parseMeal, parseQuantity, rescale, slotForHour, splitItems } from '../foodParser';

const names = (s: string) => parseMeal(s).map((i) => i.name);

describe('Lift Log AI offline parser', () => {
  it('ships a library of about 300 foods with sane values', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(290);
    const seen = new Set<string>();
    for (const f of LIBRARY) {
      expect(seen.has(f.name.toLowerCase())).toBe(false);
      seen.add(f.name.toLowerCase());
      expect(f.amount).toBeGreaterThan(0);
      expect(f.kcal).toBeGreaterThanOrEqual(0);
      expect([f.protein, f.carbs, f.fat].every((n) => n >= 0)).toBe(true);
    }
  });

  it('splits a sentence into items, keeping names like "mac and cheese"', () => {
    expect(splitItems('2 eggs, a cup of rice and a Starbucks grande latte')).toEqual(['2 eggs', 'a cup of rice', 'a starbucks grande latte']);
    expect(names('mac and cheese and a coke')).toEqual(['Mac and cheese', 'Coke']);
    expect(names('greek yogurt with berries')).toEqual(['Greek yogurt with berries']);
    expect(names('4 idli with sambar')).toEqual(['Idli', 'Sambar']);
  });

  it('parses numbers, number words and fractions', () => {
    expect(parseQuantity('two rotis').qty).toBe(2);
    expect(parseQuantity('half a cup of dal')).toMatchObject({ qty: 0.5, unit: 'cup' });
    expect(parseQuantity('1 1/2 cups oatmeal')).toMatchObject({ qty: 1.5, unit: 'cup' });
    expect(parseQuantity('a dozen wings').qty).toBe(12);
    expect(parseQuantity('200g chicken')).toMatchObject({ qty: 200, unit: 'g' });
    expect(parseQuantity('protein shake x2').qty).toBe(2);
    expect(parseQuantity('0.5 kg rice')).toMatchObject({ qty: 500, unit: 'g' });
  });

  it('"2 eggs, a cup of rice and a Starbucks grande latte"', () => {
    const [eggs, rice, latte] = parseMeal('2 eggs, a cup of rice and a Starbucks grande latte');
    expect(eggs).toMatchObject({ name: 'Egg', qty: 2, unit: 'piece', kcal: 144 });
    expect(rice).toMatchObject({ name: 'White rice', qty: 1, unit: 'cup', kcal: 205 });
    expect(latte).toMatchObject({ name: 'Starbucks latte', unit: 'grande', kcal: 190, protein: 13 });
  });

  it('"8 nuggets" counts pieces', () => {
    const [n] = parseMeal('8 nuggets');
    expect(n).toMatchObject({ name: 'Chicken nuggets', qty: 8, unit: 'piece', kcal: 360 });
  });

  it('scales Starbucks sizes and fast-food sizes', () => {
    const tall = parseItem('tall latte');
    const venti = parseItem('a venti latte');
    expect(tall.kcal).toBeLessThan(190);
    expect(venti.kcal).toBeGreaterThan(190);
    expect(parseItem('large fries').kcal).toBeGreaterThan(parseItem('small fries').kcal);
    expect(parseItem('a footlong subway').kcal).toBe(800);
  });

  it('does not mistake "big mac" for a big serving of something else', () => {
    expect(parseItem('a big mac')).toMatchObject({ name: 'Big Mac', kcal: 590 });
  });

  it('converts grams, ounces, tablespoons, glasses and bowls', () => {
    expect(parseItem('200g chicken breast')).toMatchObject({ name: 'Grilled chicken breast', kcal: 330, protein: 62 });
    expect(parseItem('8 oz steak').kcal).toBe(612);
    expect(parseItem('2 tbsp peanut butter')).toMatchObject({ kcal: 188, unit: 'tbsp' });
    expect(parseItem('a glass of milk').kcal).toBeCloseTo(147, -1);
    expect(parseItem('a bowl of dal').kcal).toBeGreaterThan(parseItem('a cup of dal').kcal);
  });

  it('knows Indian dishes', () => {
    expect(names('two rotis and paneer curry')).toEqual(['Roti', 'Paneer curry']);
    expect(names('chicken curry, jeera rice, masala chai')).toEqual(['Chicken curry', 'Jeera rice', 'Masala chai']);
    expect(names('2 dosa and coconut chutney')).toEqual(['Dosa', 'Coconut chutney']);
    expect(parseItem('3 slices of pepperoni pizza')).toMatchObject({ name: 'Pepperoni pizza', qty: 3, kcal: 930 });
  });

  it('tolerates typos and plurals', () => {
    expect(parseItem('chiken currry').name).toBe('Chicken curry');
    expect(parseItem('strawberrys').name).toBe('Strawberries');
    expect(parseItem('2 bananas').kcal).toBe(210);
  });

  it('prefers recent foods in a close call', () => {
    expect(matchFood('curry')?.food.name).not.toBe('Egg curry');
    expect(matchFood('curry', { recents: ['Egg curry'] })?.food.name).toBe('Egg curry');
    expect(matchFood('latte', { recents: ['Starbucks oat latte'] })?.food.name).toBe('Starbucks latte'); // an exact name still wins
    expect(matchFood('rice', { extra: [{ ...LIBRARY[0], name: "Mom's rice", aliases: ['rice'] }] })?.food.name).toBe("Mom's rice");
  });

  it('returns an unmatched, zeroed item for gibberish instead of guessing', () => {
    const [x] = parseMeal('zzzz qqq');
    expect(x).toMatchObject({ matched: false, kcal: 0, confidence: 0 });
  });

  it('rescales an edited quantity and guesses the slot from the hour', () => {
    const egg = parseItem('2 eggs');
    expect(rescale(egg, 3)).toMatchObject({ qty: 3, kcal: 216 });
    expect([7, 12, 16, 20].map(slotForHour)).toEqual(['Breakfast', 'Lunch', 'Snack', 'Dinner']);
  });
});
