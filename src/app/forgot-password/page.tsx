import AuthSplitShell from '@/components/AuthSplitShell';
import { ForgotPasswordFormIsland } from '@/features/auth/AuthIslands';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function ForgotPasswordPage() {
	const meta = await fetchPageMetaBySlugs(['forgot-password', 'login']);
	const title = meta.authForgotTitle?.trim() || 'ลืมรหัสผ่าน';
	const sideNote = meta.authSideNote?.trim() || 'จัดการประวัติการจองและทะเบียนรถของคุณได้สะดวกยิ่งขึ้น';

	return (
		<div id="okp-page-forgot-password" className="okp-page okp-page--forgot-password" data-figma-page="13-forgot-password">
			<AuthSplitShell
				idPrefix="okp-forgot"
				eyebrow="RESET PASSWORD"
				title={title}
				subtitle="กรอกอีเมลที่ใช้สมัครสมาชิก เพื่อรับลิงก์ตั้งรหัสผ่านใหม่"
				sideNote={sideNote}
			>
				<ForgotPasswordFormIsland />
			</AuthSplitShell>
		</div>
	);
}
