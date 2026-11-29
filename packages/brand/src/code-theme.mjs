// A Shiki theme in the brand's colours: warm ink for most tokens and a
// pale marigold for strings, so code sits quietly next to the one accent
// on each view. Code panels stay dark in the light theme too.
/** @type {import('shiki').ThemeRegistration} */
export const codeTheme = {
  name: 'parsec',
  type: 'dark',
  colors: {
    'editor.background': '#1d2024',
    'editor.foreground': '#ebe8e1',
  },
  tokenColors: [
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#7c786f' } },
    {
      scope: ['keyword', 'storage', 'storage.type', 'keyword.operator.logical', 'keyword.control'],
      settings: { foreground: '#c9c3b6' },
    },
    { scope: ['string', 'string.quoted', 'punctuation.definition.string'], settings: { foreground: '#f3d79a' } },
    { scope: ['constant.numeric', 'constant.language'], settings: { foreground: '#dcd7cc' } },
    {
      scope: ['entity.name.function', 'support.function', 'meta.function-call.generic', 'entity.name.type', 'entity.name.class', 'support.type'],
      settings: { foreground: '#ffffff' },
    },
    { scope: ['variable.parameter', 'meta.function-call.arguments variable.parameter'], settings: { foreground: '#dcd7cc' } },
    { scope: ['entity.name.function.decorator', 'meta.decorator', 'punctuation.definition.decorator'], settings: { foreground: '#a8a397' } },
    { scope: ['keyword.operator', 'punctuation'], settings: { foreground: '#a8a397' } },
    { scope: ['variable.language', 'support.variable'], settings: { foreground: '#dcd7cc' } },
    { scope: ['string.regexp'], settings: { foreground: '#f3d79a' } },
    { scope: ['meta.attribute', 'entity.other.attribute-name'], settings: { foreground: '#dcd7cc' } },
  ],
};
