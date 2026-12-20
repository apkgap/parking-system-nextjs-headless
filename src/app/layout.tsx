import type { Metadata } from 'next';
import Link from 'next/link';
import MobileNavSheet from '@/components/MobileNavSheet';
import ThemeToggleButton from '@/components/ThemeToggleButton';
import './globals.css';

export const metadata: Metadata = {
	title: 'OK Parking — ที่จอดรถใกล้สนามบิน และรถพร้อมคนขับ',
	description: 'บริการรับฝากรถสนามบินสุวรรณภูมิและดอนเมือง พร้อมบริการรถรับ-ส่ง',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html id="okp-html" className="okp-html scroll-smooth" lang="th" data-theme="light" suppressHydrationWarning>
			<head>
				<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
				<link rel="preconnect" href="https://fonts.googleapis.com" />
				<link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
				<link
					href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap"
					rel="stylesheet"
				/>
			</head>
			<body id="okp-app" className="okp-app min-h-screen bg-background font-sans text-xs font-normal text-foreground antialiased">
				<header id="okp-header" className="okp-header sticky top-0 z-40 border-b border-border bg-card">
					<div id="okp-header-inner" className="okp-header__inner mx-auto box-content flex min-h-[65px] max-w-[1200px] items-center justify-between gap-4 px-4 py-2.5 md:px-6 lg:px-8">
						<div id="okp-header-left" className="okp-header__left flex items-center gap-8">
							<Link id="okp-brand-link" className="okp-brand inline-flex items-center gap-2 no-underline" href="/">
								<span id="okp-brand-badge" className="okp-brand__badge inline-flex h-[38px] w-[35.5px] items-center justify-center rounded-[12px] bg-[#cf102d] font-mono text-xs font-bold text-white">
									OK
								</span>
								<span id="okp-brand-text" className="okp-brand__text font-mono text-xs font-bold tracking-[0.01em] text-foreground">
									PARKING
								</span>
							</Link>

							<nav id="okp-nav" className="okp-nav hidden items-center gap-7 text-xs font-medium md:flex" aria-label="Main navigation">
								<Link id="okp-nav-carpark" className="okp-nav__link text-foreground no-underline transition-colors hover:text-[var(--primary-text)]" href="/carpark">
									จองที่จอดรถ
								</Link>
								<Link id="okp-nav-carrent" className="okp-nav__link text-foreground no-underline transition-colors hover:text-[var(--primary-text)]" href="/carrent">
									เช่ารถพร้อมคนขับ
								</Link>
							</nav>
						</div>

						<div id="okp-header-right" className="okp-header__right hidden items-center gap-4 md:flex">
							<ThemeToggleButton />
							<Link id="okp-login-link" className="okp-header__login text-xs font-medium text-foreground no-underline transition-colors hover:text-[var(--primary-text)]" href="/login">
								เข้าสู่ระบบ
							</Link>
							<Link
								id="okp-register-btn"
								className="okp-header__register inline-flex h-[46px] items-center justify-center rounded-full bg-foreground px-[22px] text-xs font-medium text-background no-underline transition-opacity hover:opacity-90"
								href="/register"
							>
								สมัครสมาชิก
							</Link>
						</div>

						<MobileNavSheet />
					</div>
				</header>

				<main id="okp-main" className="okp-main">
					{children}
				</main>

				<footer id="okp-footer" className="okp-footer mt-[72px] border-t border-[#333333] bg-[#17171b] pt-12 pb-7 text-[#cccccc]">
					<div id="okp-footer-inner" className="okp-footer__inner mx-auto box-content max-w-[1200px] px-4 md:px-6 lg:px-8">
						<div id="okp-footer-top" className="okp-footer__top grid grid-cols-1 items-start gap-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
							<div id="okp-footer-brand-col" className="okp-footer__brand-col">
								<Link id="okp-footer-brand-link" className="okp-brand inline-flex items-center gap-2 no-underline" href="/">
									<span id="okp-footer-brand-badge" className="okp-brand__badge inline-flex h-[38px] w-[35.5px] items-center justify-center rounded-[12px] bg-[#cf102d] font-mono text-xs font-bold text-white">
										OK
									</span>
									<span id="okp-footer-brand-text" className="okp-brand__text font-mono text-xs font-bold tracking-[0.01em] text-white">
										PARKING
									</span>
								</Link>
								<p id="okp-footer-tagline" className="okp-footer__tagline mt-3.5 mb-0 text-xs font-normal text-[#cccccc]">
									ที่จอดรถและรถรับส่งสนามบิน
								</p>
							</div>

							<div id="okp-footer-services-col" className="okp-footer__col">
								<h3 id="okp-footer-services-title" className="okp-footer__heading mt-0 mb-3 text-xs font-medium text-white">บริการ</h3>
								<ul id="okp-footer-services-list" className="okp-footer__list m-0 flex list-none flex-col gap-2.5 p-0 text-xs font-normal">
									<li id="okp-footer-srv-1" className="okp-footer__item">
										<Link id="okp-footer-link-carpark" className="okp-footer__link text-[#cccccc] no-underline transition-colors hover:text-white" href="/carpark">จองที่จอดรถ</Link>
									</li>
									<li id="okp-footer-srv-2" className="okp-footer__item">
										<Link id="okp-footer-link-carrent" className="okp-footer__link text-[#cccccc] no-underline transition-colors hover:text-white" href="/carrent">เช่ารถพร้อมคนขับ</Link>
									</li>
									<li id="okp-footer-srv-3" className="okp-footer__item">
										<Link id="okp-footer-link-guide" className="okp-footer__link text-[#cccccc] no-underline transition-colors hover:text-white" href="/#how-to-book">วิธีจองที่จอดรถ</Link>
									</li>
								</ul>
							</div>

							<div id="okp-footer-account-col" className="okp-footer__col">
								<h3 id="okp-footer-account-title" className="okp-footer__heading mt-0 mb-3 text-xs font-medium text-white">บัญชีสมาชิก</h3>
								<ul id="okp-footer-account-list" className="okp-footer__list m-0 flex list-none flex-col gap-2.5 p-0 text-xs font-normal">
									<li id="okp-footer-acc-1" className="okp-footer__item">
										<Link id="okp-footer-link-profile" className="okp-footer__link text-[#cccccc] no-underline transition-colors hover:text-white" href="/profile">บัญชีของฉัน</Link>
									</li>
									<li id="okp-footer-acc-2" className="okp-footer__item">
										<Link id="okp-footer-link-login" className="okp-footer__link text-[#cccccc] no-underline transition-colors hover:text-white" href="/login">เข้าสู่ระบบ</Link>
									</li>
									<li id="okp-footer-acc-3" className="okp-footer__item">
										<Link id="okp-footer-link-register" className="okp-footer__link text-[#cccccc] no-underline transition-colors hover:text-white" href="/register">สมัครสมาชิก</Link>
									</li>
								</ul>
							</div>

							<div id="okp-footer-top-wrap" className="okp-footer__top-wrap">
								<a
									id="okp-back-to-top"
									className="okp-footer__top-btn inline-flex size-[44px] items-center justify-center border border-[#666666] font-mono text-lg font-medium text-white no-underline transition-colors hover:border-white"
									href="#okp-app"
									aria-label="กลับขึ้นด้านบน"
								>
									↑
								</a>
							</div>
						</div>

						<div id="okp-footer-bottom" className="okp-footer__bottom mt-11 flex items-center justify-between gap-4 border-t border-[#414141] pt-5 font-mono text-xs font-medium text-[#cccccc]">
							<span id="okp-footer-copyright" className="okp-footer__copyright">© OK Parking</span>
							<span id="okp-footer-ds" className="okp-footer__ds">Design System</span>
						</div>
					</div>
				</footer>
			</body>
		</html>
	);
}
