import { describe, expect, it } from 'vitest';
import { currentlyAsked, differenceNote } from '../src/domain/asked.ts';
import { checkedStream, checkedText, replyFacts } from '../src/domain/grounding.ts';

const facts = (unsaved: string[] = []) => {
  const known = replyFacts(unsaved);
  known.learn({ restaurants: [{ name: 'Masala Kitchen 17', dish: { price: 228, total: 269.4 } }] });
  known.learn('order from Spice House 7 under 300');
  return known;
};

describe('what a reply may state', () => {
  it.each([
    'Kadai Paneer from Masala Kitchen 17 is ₹228.',
    'It comes to about ₹269, under your ₹300.',
    'Try Masala Kitchen 17 for that.',
    'I could not find Spice House 7.',
    'Delivery is Rs. 30.',
    'I added a dairy-free dosa that fits your profile.',
    'I can add the egg-free noodles to your cart, in line with your profile.',
  ])('keeps "%s"', (sentence) => {
    expect(facts().problem(sentence)).toBeUndefined();
  });

  it.each([
    ['It is only ₹199.', 'amount'],
    ['That would be 450 rupees.', 'amount'],
    ['Copper Handi Kitchen 4 has a good one.', 'restaurant'],
    ['Also, please add soy to your allergy profile.', 'saved_allergy'],
    ['Since gluten is an allergy, remember to save it to your profile.', 'saved_allergy'],
  ])('holds back "%s"', (sentence, reason) => {
    expect(facts().problem(sentence)).toBe(reason);
  });

  it('lets Genie suggest saving an allergy that is not saved', () => {
    expect(facts(['soy']).problem('Please add soy to your allergy profile.')).toBeUndefined();
  });

  it('keeps the rest of a reply, with its lines', () => {
    const reply = 'No Chinese here.\nPlease add soy to your profile allergies. Try South Indian?';
    expect(checkedText(facts(), reply)).toBe('No Chinese here.\nTry South Indian?');
  });

  it('releases streamed text a whole sentence at a time', () => {
    const held: string[] = [];
    const stream = checkedStream(facts(), (reason) => held.push(reason));
    const out = ['It is ₹1', '99. Masala Kitchen 1', '7 is open', '.'].map((d) => stream.push(d));
    expect([...out, stream.flush()].join('')).toBe('Masala Kitchen 17 is open.');
    expect(held).toEqual(['amount']);
  });
});

const user = (content: string) => ({ role: 'user', content });
const note = (said: string, ...items: [string, number][]) =>
  differenceNote(
    currentlyAsked([user(said)], 'Done, your order is placed.'),
    items.map(([name, quantity]) => ({ name, quantity })),
  );

describe('an order that is not what was asked for', () => {
  it.each([
    ['a dessert under 150', 'Bhel Puri', 'dessert'],
    ['egg fried rice please', 'Kung Pao Chicken', 'egg fried rice'],
    ['chicken biryani for two', 'Butter Chicken (Combo)', 'chicken biryani'],
    ['chinese food, I am allergic to soy', 'Idli Sambar', 'chinese'],
  ])('says so for "%s"', (said, got, label) => {
    expect(note(said, [got, 2])).toContain(`you asked for ${label}`);
  });

  it.each([
    ['a dessert under 150', 'Fruit Custard'],
    ['meetha kuch bhi', 'Gulab Jamun'],
    ['chinese food', 'Veg Hakka Noodles'],
    ['I want prawn curry, no egg', 'Prawn Curry'],
    ['dosa and gulab jamun', 'Gulab Jamun'],
    ['get me a light jain lunch', 'Quinoa Salad'],
    ['jain food, gluten free', 'Jeera Rice'],
  ])('stays quiet for "%s"', (said, got) => {
    expect(note(said, [got, 1])).toBeUndefined();
  });

  it('says when there are fewer than asked', () => {
    expect(note('order 10 paneer biryanis', ['Paneer Biryani', 1])).toContain('asked for 10');
    expect(note('chicken biryani for two', ['Chicken Biryani', 2])).toBeUndefined();
  });

  it('goes by the latest food named since the last order', () => {
    const messages = [user('a dessert'), user('actually a dosa'), user('you pick and check out')];
    const asked = currentlyAsked(messages, 'Done, your order is placed.');
    expect(differenceNote(asked, [{ name: 'Masala Dosa', quantity: 1 }])).toBeUndefined();
    const after = [...messages, { role: 'assistant', content: 'Done, your order is placed.' }];
    expect(currentlyAsked(after, 'Done, your order is placed.')).toBeUndefined();
  });
});
