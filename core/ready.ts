// @ts-nocheck
// Lessons that are ready without a connection.
const READY = {
  Fractions: {
    level: 'primary',
    subject: 'maths',
    steps: [
      {
        type: 'idea',
        title: 'A fraction is a fair share',
        text: 'Cut a chocolate bar into **equal** pieces. A fraction tells you how many of those pieces you have.',
      },
      {
        type: 'shade',
        q: 'This bar has 4 equal pieces. Tap to colour \\(\\frac{3}{4}\\) of it.',
        num: 3,
        den: 4,
        why: 'The bottom number says cut into 4. The top number says take 3.',
      },
      {
        type: 'formula',
        title: 'Two numbers, two jobs',
        tex: '\\frac{3}{4}',
        parts: [
          { tex: '3', means: 'The top: how many pieces you have.' },
          { tex: '4', means: 'The bottom: how many equal pieces make one whole.' },
        ],
      },
      {
        type: 'choice',
        q: 'Which slice of cake is bigger?',
        options: ['\\(\\frac{1}{3}\\) of the cake', '\\(\\frac{1}{8}\\) of the cake', 'They are the same', 'You cannot tell'],
        answer: 0,
        why: 'Sharing between 3 people gives bigger slices than sharing between 8.',
      },
      {
        type: 'idea',
        title: 'More pieces means smaller pieces',
        text: 'The same cake, cut in different ways. Look at the size of one slice.',
        bars: [
          { label: '1/2', value: 50 },
          { label: '1/4', value: 25 },
          { label: '1/8', value: 12.5 },
        ],
      },
      {
        type: 'order',
        q: 'Put these in order, smallest first.',
        items: ['\\(\\frac{1}{8}\\)', '\\(\\frac{1}{4}\\)', '\\(\\frac{1}{2}\\)', '\\(\\frac{3}{4}\\)'],
        why: 'In eighths they are 1, 2, 4 and 6.',
      },
      {
        type: 'shade',
        q: 'Now colour one half of this bar. How many pieces is that?',
        num: 3,
        den: 6,
        why: '3 out of 6 is the same as 1 out of 2. They are equal fractions.',
      },
      {
        type: 'recap',
        points: [
          'The bottom number is how many equal pieces make a whole.',
          'The top number is how many you have.',
          'A bigger bottom number means smaller pieces.',
        ],
        cards: [
          { f: 'What does the bottom of a fraction tell you?', b: 'How many equal pieces make one whole.' },
          {
            f: 'Which is bigger, \\(\\frac{1}{3}\\) or \\(\\frac{1}{8}\\)?',
            b: '\\(\\frac{1}{3}\\). Fewer pieces means bigger pieces.',
          },
          { f: 'What fraction equals \\(\\frac{3}{6}\\)?', b: '\\(\\frac{1}{2}\\)' },
        ],
      },
    ],
  },
  Photosynthesis: {
    level: 'high',
    subject: 'science',
    steps: [
      {
        type: 'idea',
        title: 'A leaf is a sugar factory',
        text: 'Plants do not get their food from soil. They **make** it, out of air, water and light. Almost everything you eat began this way.',
        flow: ['Light hits the chlorophyll', 'Water is split', 'Carbon dioxide joins in', 'Glucose is made'],
      },
      {
        type: 'choice',
        q: 'Where does most of the dry mass of a tree come from?',
        options: ['Carbon dioxide in the air', 'Minerals in the soil', 'Sunlight turning into matter', 'Fertiliser'],
        answer: 0,
        why: 'The carbon in wood comes from carbon dioxide. Soil minerals are only a tiny part, and light gives energy, not mass.',
      },
      {
        type: 'formula',
        title: 'The whole reaction',
        tex: '6CO_2 + 6H_2O \\rightarrow C_6H_{12}O_6 + 6O_2',
        parts: [
          { tex: '6CO_2', means: 'Carbon dioxide, in through the stomata.' },
          { tex: '6H_2O', means: 'Water, up from the roots.' },
          { tex: 'C_6H_{12}O_6', means: 'Glucose: energy to use now or store as starch.' },
          { tex: '6O_2', means: 'Oxygen, released into the air.' },
        ],
      },
      {
        type: 'match',
        q: 'Match each part to its job.',
        pairs: [
          ['Chloroplast', 'Where it all happens'],
          ['Chlorophyll', 'Absorbs light'],
          ['Stomata', 'Let gases in and out'],
          ['Xylem', 'Carries water up'],
        ],
      },
      {
        type: 'graph',
        title: 'More light helps, until it doesn’t',
        text: 'Drag the carbon dioxide slider. The curve goes flat where light stops being the thing in short supply.',
        expr: 'c*x/(x+20)',
        x: [0, 100],
        xlabel: 'Light intensity',
        ylabel: 'Rate',
        params: [{ name: 'c', label: 'Carbon dioxide supply', min: 20, max: 100, value: 50 }],
      },
      {
        type: 'choice',
        q: 'The rate has levelled off in bright light. What would raise it?',
        options: ['More light', 'More carbon dioxide', 'Less water', 'A darker room'],
        answer: 1,
        why: 'Light is no longer the limiting factor. Something else is, such as carbon dioxide or temperature.',
      },
      { type: 'teach', q: 'A friend says “plants eat soil”. How would you put them right?' },
      {
        type: 'recap',
        points: [
          'Light energy turns carbon dioxide and water into glucose and oxygen.',
          'It happens in chloroplasts, using chlorophyll.',
          'The factor in shortest supply limits the rate.',
        ],
        cards: [
          { f: 'Word equation for photosynthesis?', b: 'Carbon dioxide + water → glucose + oxygen, using light energy.' },
          { f: 'What is a limiting factor?', b: 'The factor in shortest supply, which holds back the rate.' },
          { f: 'What does chlorophyll do?', b: 'Absorbs light energy for photosynthesis.' },
        ],
      },
    ],
  },
  Depreciation: {
    level: 'diploma',
    subject: 'business',
    steps: [
      {
        type: 'idea',
        title: 'A van loses value while it earns',
        text: 'A business buys a van for 12 000 and uses it for five years. Charging the full cost to year one would make that year look terrible and the next four look too good. **Depreciation** spreads the cost over the years that benefit.',
      },
      {
        type: 'formula',
        title: 'Straight-line method',
        tex: '\\text{Annual depreciation} = \\frac{\\text{Cost} - \\text{Residual value}}{\\text{Useful life}}',
        parts: [
          { tex: '\\text{Cost}', means: 'What you paid, including getting it ready to use.' },
          { tex: '\\text{Residual value}', means: 'What you expect to sell it for at the end.' },
          { tex: '\\text{Useful life}', means: 'How many years you expect to use it.' },
        ],
      },
      {
        type: 'number',
        q: 'The van costs 12 000, will sell for 2 000 and lasts 5 years. What is the depreciation each year?',
        answer: 2000,
        why: '\\(\\frac{12\\,000-2\\,000}{5}=2\\,000\\) each year.',
      },
      {
        type: 'graph',
        title: 'Watch the book value fall',
        text: 'Change the useful life and the residual value. What happens to the slope?',
        expr: 'max(r,12000-(12000-r)/n*x)',
        x: [0, 10],
        xlabel: 'Years',
        ylabel: 'Book value',
        params: [
          { name: 'n', label: 'Useful life in years', min: 2, max: 10, value: 5, step: 1 },
          { name: 'r', label: 'Residual value', min: 0, max: 6000, value: 2000, step: 500 },
        ],
      },
      {
        type: 'choice',
        q: 'A business lengthens the useful life it uses for its vans. This year’s profit will…',
        options: [
          'Rise, because the yearly charge is smaller',
          'Fall, because the vans are older',
          'Stay the same',
          'Rise, because it received cash',
        ],
        answer: 0,
        why: 'A longer life means less expense each year. No cash moves, which is why auditors look closely at this estimate.',
      },
      {
        type: 'order',
        q: 'Put the steps in order.',
        items: [
          'Find the cost of the asset',
          'Subtract the residual value',
          'Divide by the useful life',
          'Record the yearly expense',
        ],
        why: 'Cost minus residual value is the depreciable amount. Then share it across the years.',
      },
      {
        type: 'choice',
        q: 'Which of these does depreciation involve?',
        options: [
          'Paying cash every year',
          'Allocating a cost over time',
          'Finding the market price each year',
          'Saving money for a new van',
        ],
        answer: 1,
        why: 'It allocates cost already paid. It is not cash, a valuation or a savings fund.',
      },
      {
        type: 'recap',
        points: [
          'Depreciation spreads an asset’s cost over its useful life.',
          'Straight line: cost minus residual value, divided by years.',
          'It lowers profit but moves no cash.',
        ],
        cards: [
          {
            f: 'Straight-line depreciation formula?',
            b: '\\[\\text{Annual depreciation} = \\frac{\\text{Cost} - \\text{Residual value}}{\\text{Useful life}}\\]',
          },
          { f: 'Does depreciation use cash?', b: 'No. It is a non-cash expense that spreads a cost already paid.' },
          { f: 'What is book value?', b: 'Cost minus all depreciation so far.' },
        ],
      },
    ],
  },
  'What a derivative means': {
    level: 'uni',
    subject: 'maths',
    steps: [
      {
        type: 'idea',
        title: 'Speed at one instant',
        text: 'A car covers 100 km in 2 hours. Its average speed is 50 km/h, but the speedometer never asks for an average. It reads the speed **right now**. The derivative is that reading, for any function.',
      },
      {
        type: 'graph',
        title: 'Squeeze the gap',
        text: 'The curve shows the average slope of \\(x^2\\) between \\(x\\) and \\(x+h\\). Shrink \\(h\\) and watch it settle on \\(2x\\).',
        expr: '((x+h)^2-x^2)/h',
        x: [-3, 3],
        xlabel: 'x',
        ylabel: 'Slope',
        params: [{ name: 'h', label: 'Gap h', min: 0.01, max: 3, value: 3, step: 0.01 }],
      },
      {
        type: 'formula',
        title: 'The definition says exactly that',
        tex: "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}",
        parts: [
          { tex: 'f(x+h) - f(x)', means: 'Rise: how much the function changed.' },
          { tex: 'h', means: 'Run: how far you moved.' },
          { tex: '\\lim_{h \\to 0}', means: 'Shrink the step and see what the slope approaches.' },
        ],
      },
      {
        type: 'order',
        q: 'Differentiate \\(x^2\\) from first principles. Order the working.',
        items: ['\\(\\frac{(x+h)^2 - x^2}{h}\\)', '\\(\\frac{2xh + h^2}{h}\\)', '\\(2x + h\\)', '\\(2x\\)'],
        why: 'Expand, cancel \\(h\\), then let \\(h\\) go to 0.',
      },
      {
        type: 'choice',
        q: 'Why can’t you simply set \\(h=0\\) at the start?',
        options: [
          'You would get \\(\\frac{0}{0}\\), which is undefined',
          'The answer would be negative',
          '\\(h\\) must be a whole number',
          'You can, it is just slower',
        ],
        answer: 0,
        why: 'The limit asks what the ratio approaches, without ever dividing by zero.',
      },
      {
        type: 'number',
        q: 'What is the slope of \\(x^2\\) at \\(x=3\\)?',
        answer: 6,
        why: 'The derivative is \\(2x\\), so \\(2 \\times 3 = 6\\).',
      },
      { type: 'teach', q: 'Explain a derivative to a 12-year-old, with no symbols.' },
      {
        type: 'recap',
        points: [
          'A derivative is the slope at a single point.',
          'It is the limit of average slopes as the gap shrinks.',
          'Simplify first, then let h go to 0.',
        ],
        cards: [
          { f: 'Limit definition of the derivative?', b: "\\[f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}\\]" },
          { f: "What does \\(f'(a)\\) mean on a graph?", b: 'The slope of the tangent line at \\(x=a\\).' },
          { f: 'Derivative of \\(x^2\\)?', b: '\\(2x\\)' },
        ],
      },
    ],
  },
};
const FIRST = { primary: 'Fractions', high: 'Photosynthesis', diploma: 'Depreciation', uni: 'What a derivative means' };
export { READY, FIRST };
