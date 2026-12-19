import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
	'inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap',
	{
		variants: {
			variant: {
				default: 'bg-accent text-accent-foreground',
				dark: 'bg-[#101010] text-white',
				secondary: 'bg-secondary text-secondary-foreground',
				outline: 'border border-border text-foreground',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	}
);

export interface BadgeProps
	extends React.HTMLAttributes<HTMLSpanElement>,
		VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
	return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
