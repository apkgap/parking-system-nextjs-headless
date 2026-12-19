import type { ReactNode } from 'react';

interface AuthSplitShellProps {
	idPrefix: string;
	eyebrow: string;
	title: string;
	subtitle: string;
	sideNote: string;
	children: ReactNode;
}

export default function AuthSplitShell({
	idPrefix,
	eyebrow,
	title,
	subtitle,
	sideNote,
	children,
}: AuthSplitShellProps) {
	return (
		<section
			id={`${idPrefix}-section`}
			className="okp-auth mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8"
		>
			<div
				id={`${idPrefix}-grid`}
				className="okp-auth__grid grid grid-cols-1 items-stretch gap-8 lg:grid-cols-2"
			>
				<div
					id={`${idPrefix}-card`}
					className="okp-auth__card flex flex-col justify-center rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-10"
				>
					<div id={`${idPrefix}-eyebrow`} className="okp-auth__eyebrow font-mono text-xs font-medium text-[var(--primary-text)]">
						{eyebrow}
					</div>
					<h1 id={`${idPrefix}-title`} className="okp-auth__title mt-2 mb-2 text-page-title font-medium text-foreground">
						{title}
					</h1>
					<p id={`${idPrefix}-subtitle`} className="okp-auth__subtitle mt-0 mb-6 text-xs font-normal text-muted-foreground">
						{subtitle}
					</p>
					{children}
				</div>

				<div
					id={`${idPrefix}-visual`}
					className="okp-auth__visual flex flex-col justify-between gap-6 rounded-[var(--radius-card)] border border-border bg-accent p-8 sm:p-10"
				>
					<div className="font-mono text-xs font-medium text-[var(--primary-text)]">OK PARKING MEMBER</div>
					<p className="m-0 text-sm font-medium leading-relaxed text-foreground">{sideNote}</p>
					<img
						id={`${idPrefix}-hero-img`}
						className="okp-auth__img h-56 w-full rounded-2xl object-cover"
						src="/images/home-hero-parking.png"
						alt="OK Parking"
					/>
				</div>
			</div>
		</section>
	);
}
