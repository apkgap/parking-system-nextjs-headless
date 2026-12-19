import AuthSplitShell from '@/components/AuthSplitShell';
import { LoginFormIsland } from '@/features/auth/AuthIslands';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
	const meta = await fetchPageMetaBySlugs(['login', 'register', 'forgot-password']);
	const title = meta.authLoginTitle?.trim() || 'เข้าสู่ระบบ';
	const sideNote = meta.authSideNote?.trim() || 'จัดการประวัติการจองและทะเบียนรถของคุณได้สะดวกยิ่งขึ้น';

	return (
		<div id="okp-page-login" className="okp-page okp-page--login" data-figma-page="11-login">
			<AuthSplitShell
				idPrefix="okp-login"
				eyebrow="MEMBER ACCOUNT"
				title={title}
				subtitle="กรอกอีเมลหรือชื่อผู้ใช้และรหัสผ่านเพื่อเข้าสู่ระบบ"
				sideNote={sideNote}
			>
				<LoginFormIsland />
			</AuthSplitShell>
		</div>
	);
}
