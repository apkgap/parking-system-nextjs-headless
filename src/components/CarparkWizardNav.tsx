import Link from 'next/link';

interface CarparkWizardNavProps {
	activeStep: 1 | 2 | 3 | 4;
}

const STEPS = [
	{ step: 1 as const, label: 'วันเวลาและรถ', href: '/carpark' },
	{ step: 2 as const, label: 'เลือกช่องจอด', href: '/carpark/spaces' },
	{ step: 3 as const, label: 'ข้อมูลผู้จอง', href: '/carpark/customer' },
	{ step: 4 as const, label: 'ตรวจสอบและยืนยัน', href: '/carpark/review' },
];

export default function CarparkWizardNav({ activeStep }: CarparkWizardNavProps) {
	return (
		<nav
			id="okp-carpark-wizard-nav"
			className="okp-carpark__wizard mb-7 grid grid-cols-2 gap-3 sm:grid-cols-4"
			aria-label="ขั้นตอนการจองที่จอดรถ"
		>
			{STEPS.map((item) => {
				const isCurrent = item.step === activeStep;
				const isDone = item.step < activeStep;
				const pillClass = isCurrent
					? 'border-primary bg-accent text-accent-foreground'
					: isDone
						? 'border-[#86efac] bg-[#dcfce7] text-[#14532d] hover:border-primary'
						: 'cursor-not-allowed border-border bg-card text-muted-foreground opacity-60';
				const numClass = isCurrent
					? 'bg-primary text-primary-foreground'
					: isDone
						? 'bg-[#15803d] text-white'
						: 'bg-secondary text-muted-foreground';

				const inner = (
					<>
						<span
							id={`okp-wizard-num-${item.step}`}
							className={`okp-carpark__wizard-num inline-flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${numClass}`}
						>
							{isDone ? '✓' : item.step}
						</span>
						<span id={`okp-wizard-label-${item.step}`} className="okp-carpark__wizard-label truncate">
							{item.label}
						</span>
					</>
				);

				if (isDone) {
					return (
						<Link
							id={`okp-wizard-step-${item.step}`}
							key={item.step}
							className={`okp-carpark__wizard-step flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-medium no-underline transition ${pillClass}`}
							href={item.href}
						>
							{inner}
						</Link>
					);
				}

				if (isCurrent) {
					return (
						<div
							id={`okp-wizard-step-${item.step}`}
							key={item.step}
							className={`okp-carpark__wizard-step flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-medium ${pillClass}`}
							aria-current="step"
						>
							{inner}
						</div>
					);
				}

				return (
					<button
						id={`okp-wizard-step-${item.step}`}
						key={item.step}
						className={`okp-carpark__wizard-step flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-xs font-medium ${pillClass}`}
						type="button"
						disabled
						aria-disabled="true"
						title="กรุณาดำเนินการขั้นตอนก่อนหน้าให้ครบถ้วน"
					>
						{inner}
					</button>
				);
			})}
		</nav>
	);
}
