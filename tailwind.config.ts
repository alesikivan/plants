import type { Config } from 'tailwindcss'

const config: Config = {
    darkMode: ['class'],
    content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
  	extend: {
  		fontFamily: {
  			// TRIAL: headings use the font loaded in app/layout.tsx (Golos Text), then system sans as fallback.
  			// SF Pro trial was: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', ...]
  			serif: ['var(--font-serif)', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Arial', 'sans-serif'],
  			sans: [
  				'-apple-system',
  				'BlinkMacSystemFont',
  				'SF Pro Display',
  				'SF Pro Text',
  				'Helvetica Neue',
  				'Segoe UI',
  				'Arial',
  				'sans-serif'
  			]
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			// Redesign: solid gray for cards/panels/groups (bg-muted/60 was too faint on the 98% page)
  			surface: {
  				DEFAULT: 'hsl(var(--surface))',
  				hover: 'hsl(var(--surface-hover))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			}
  		},
  		// Redesign: calm landing motion (gated by motion-safe at the call site)
  		keyframes: {
  			'word-in': {
  				from: { opacity: '0', transform: 'translateY(0.35em)', filter: 'blur(4px)' },
  				to: { opacity: '1', transform: 'translateY(0)', filter: 'blur(0)' }
  			},
  			// Page enter: uses the standalone `translate` property and fill-mode `backwards`,
  			// so nothing stays transformed afterwards (a lingering transform would break
  			// position:fixed children like the feed's floating buttons)
  			'page-in': {
  				from: { opacity: '0', translate: '0 4px' },
  				to: { opacity: '1', translate: 'none' }
  			},
  			// Modals: `scale` (not `transform`) so it composes with the -50% centering transform
  			'overlay-in': { from: { opacity: '0' }, to: { opacity: '1' } },
  			'overlay-out': { from: { opacity: '1' }, to: { opacity: '0' } },
  			'dialog-in': {
  				from: { opacity: '0', scale: '0.97' },
  				to: { opacity: '1', scale: '1' }
  			},
  			'dialog-out': {
  				from: { opacity: '1', scale: '1' },
  				to: { opacity: '0', scale: '0.98' }
  			}
  		},
  		animation: {
  			'word-in': 'word-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
  			'page-in': 'page-in 220ms cubic-bezier(0.22, 1, 0.36, 1) backwards',
  			'overlay-in': 'overlay-in 180ms ease-out',
  			'overlay-out': 'overlay-out 140ms ease-in forwards',
  			'dialog-in': 'dialog-in 200ms cubic-bezier(0.22, 1, 0.36, 1)',
  			'dialog-out': 'dialog-out 140ms ease-in forwards'
  		}
  	}
  },
  plugins: [require('tailwindcss-animate')],
}
export default config
