'use client';

interface ParkingLoadingProps {
	message?: string;
	onFallback2D?: () => void;
}

export default function ParkingLoading({
	message = 'กำลังเตรียมผัง 3D...',
	onFallback2D,
}: ParkingLoadingProps) {
	return (
		<div
			id="okp-parking-3d-loading"
			className="flex h-[440px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-border bg-secondary/40 text-center"
			role="status"
			aria-live="polite"
		>
			<div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
			<p className="m-0 text-xs font-medium text-foreground">{message}</p>
			{onFallback2D && (
				<button
					id="okp-parking-3d-fallback-btn"
					className="mt-1 inline-flex h-9 cursor-pointer items-center justify-center rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-secondary"
					type="button"
					onClick={onFallback2D}
				>
					สลับกลับผัง 2D
				</button>
			)}
		</div>
	);
}
