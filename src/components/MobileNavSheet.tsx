'use client';

import { useEffect, useState } from 'react';
import { Car, LogIn, Menu, Moon, ParkingSquare, Sun, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/components/ui/sheet';

export default function MobileNavSheet() {
	const [open, setOpen] = useState(false);
	const [theme, setTheme] = useState<'light' | 'dark'>('light');

	useEffect(() => {
		const current = document.documentElement.getAttribute('data-theme');
		if (current === 'dark' || current === 'light') {
			setTheme(current);
		}
	}, [open]);

	const toggleTheme = () => {
		const next = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.setAttribute('data-theme', next);
		localStorage.setItem('okp-theme', next);
		setTheme(next);
		const desktopBtn = document.getElementById('okp-theme-toggle');
		if (desktopBtn) {
			desktopBtn.textContent = next === 'dark' ? 'Light' : 'Dark';
		}
	};

	return (
		<div id="okp-mobile-controls" className="okp-header__mobile-controls flex items-center gap-2 md:hidden">
			<Button
				id="okp-mobile-theme-toggle"
				className="okp-theme-toggle okp-theme-toggle--mobile"
				variant="secondary"
				size="sm"
				type="button"
				onClick={toggleTheme}
				aria-label={theme === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
			>
				{theme === 'dark' ? <Sun data-icon="inline-start" /> : <Moon data-icon="inline-start" />}
				<span id="okp-mobile-theme-label" className="okp-theme-toggle__label font-mono text-xs">
					{theme === 'dark' ? 'Light' : 'Dark'}
				</span>
			</Button>

			<Sheet open={open} onOpenChange={setOpen}>
				<SheetTrigger asChild>
					<Button
						id="okp-mobile-menu-btn"
						className="okp-mobile-menu-btn size-11 rounded-xl"
						variant="outline"
						size="icon"
						type="button"
						aria-label="เปิดเมนู"
					>
						<Menu id="okp-mobile-menu-icon" className="okp-mobile-menu-btn__icon" />
					</Button>
				</SheetTrigger>

				<SheetContent
					id="okp-mobile-sheet"
					className="okp-mobile-sheet w-full max-w-none border-l-0 bg-card p-6 sm:max-w-sm sm:border-l"
					side="right"
				>
					<SheetHeader id="okp-mobile-sheet-header" className="okp-mobile-sheet__header p-0 text-left">
						<div id="okp-mobile-sheet-brand" className="okp-mobile-sheet__brand flex items-center gap-2">
							<span id="okp-mobile-sheet-badge" className="okp-brand__badge inline-flex h-[38px] w-[35.5px] items-center justify-center rounded-[12px] bg-[#cf102d] font-mono text-xs font-bold text-white">
								OK
							</span>
							<SheetTitle id="okp-mobile-sheet-title" className="okp-mobile-sheet__title font-mono text-xs font-bold text-foreground">
								PARKING
							</SheetTitle>
						</div>
						<SheetDescription id="okp-mobile-sheet-desc" className="okp-mobile-sheet__desc text-xs text-muted-foreground">
							ที่จอดรถและรถรับส่งสนามบิน
						</SheetDescription>
					</SheetHeader>

					<nav id="okp-mobile-nav" className="okp-mobile-sheet__nav mt-4 flex flex-col gap-2" aria-label="Mobile navigation">
						<SheetClose asChild>
							<a
								id="okp-mobile-nav-carpark"
								className="okp-mobile-sheet__link flex items-center gap-3 rounded-xl px-4 py-3 text-xs font-medium text-foreground no-underline transition-colors hover:bg-secondary"
								href="/carpark"
							>
								<ParkingSquare className="size-5 shrink-0 text-[var(--primary-text)]" />
								<span id="okp-mobile-nav-carpark-text" className="okp-mobile-sheet__link-text">จองที่จอดรถ</span>
							</a>
						</SheetClose>

						<SheetClose asChild>
							<a
								id="okp-mobile-nav-carrent"
								className="okp-mobile-sheet__link flex items-center gap-3 rounded-xl px-4 py-3 text-xs font-medium text-foreground no-underline transition-colors hover:bg-secondary"
								href="/carrent"
							>
								<Car className="size-5 shrink-0 text-[var(--primary-text)]" />
								<span id="okp-mobile-nav-carrent-text" className="okp-mobile-sheet__link-text">เช่ารถพร้อมคนขับ</span>
							</a>
						</SheetClose>
					</nav>

					<SheetFooter id="okp-mobile-sheet-footer" className="okp-mobile-sheet__footer mt-auto flex flex-col gap-3 border-t border-border p-0 pt-5">
						<SheetClose asChild>
							<a
								id="okp-mobile-nav-login"
								className="okp-mobile-sheet__login inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-background px-5 text-xs font-medium text-foreground no-underline transition-colors hover:bg-secondary"
								href="/login"
							>
								<LogIn className="size-4 shrink-0" />
								<span id="okp-mobile-nav-login-text" className="okp-mobile-sheet__login-text">เข้าสู่ระบบ</span>
							</a>
						</SheetClose>
						<SheetClose asChild>
							<a
								id="okp-mobile-nav-register"
								className="okp-mobile-sheet__cta inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-medium text-primary-foreground no-underline transition hover:brightness-95"
								href="/register"
							>
								<UserPlus className="size-4 shrink-0" />
								<span id="okp-mobile-nav-register-text" className="okp-mobile-sheet__cta-text">สมัครสมาชิก</span>
							</a>
						</SheetClose>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		</div>
	);
}
