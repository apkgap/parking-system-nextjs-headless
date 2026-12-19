'use client';

import { useEffect, useState } from 'react';

export default function ThemeToggleButton() {
	const [theme, setTheme] = useState<'light' | 'dark'>('light');

	useEffect(() => {
		const saved = window.localStorage.getItem('okp-theme');
		const initial = saved === 'dark' ? 'dark' : 'light';
		document.documentElement.setAttribute('data-theme', initial);
		setTheme(initial);
	}, []);

	const toggle = () => {
		const next = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.setAttribute('data-theme', next);
		window.localStorage.setItem('okp-theme', next);
		setTheme(next);
	};

	return (
		<button
			id="okp-theme-toggle"
			className="okp-theme-toggle inline-flex h-[38px] cursor-pointer items-center justify-center rounded-full border-0 bg-secondary px-[18px] font-mono text-xs font-medium text-foreground transition-colors hover:bg-secondary/80"
			type="button"
			onClick={toggle}
		>
			{theme === 'dark' ? 'Light' : 'Dark'}
		</button>
	);
}
