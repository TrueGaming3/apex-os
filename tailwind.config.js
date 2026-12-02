/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#050507',
        signal: '#0A84FF',
        vital: '#30D158',
        ember: '#FF9F0A',
        flare: '#FF453A',
        label2: 'rgba(235,235,245,0.62)',
        label3: 'rgba(235,235,245,0.34)',
        pill: 'rgba(255,255,255,0.06)',
        hair: 'rgba(255,255,255,0.10)',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        round: ['ui-rounded', '"SF Pro Rounded"', '"Nunito Variable"', '-apple-system', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        large: ['34px', { lineHeight: '41px', letterSpacing: '0.01em', fontWeight: '700' }],
        title: ['22px', { lineHeight: '28px', fontWeight: '700' }],
        headline: ['17px', { lineHeight: '22px', fontWeight: '600' }],
        body: ['17px', { lineHeight: '22px' }],
        sub: ['15px', { lineHeight: '20px' }],
        foot: ['13px', { lineHeight: '18px' }],
        cap: ['12px', { lineHeight: '16px' }],
      },
      borderRadius: { card: '24px', squircle: '16px' },
    },
  },
  plugins: [],
};
