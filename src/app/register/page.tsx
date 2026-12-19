import AuthSplitShell from '@/components/AuthSplitShell';
import { RegisterFormIsland } from '@/features/auth/AuthIslands';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
	const meta = await fetchPageMetaBySlugs(['register', 'login']);
	const title = meta.authRegisterTitle?.trim() || 'สมัครสมาชิก';
	const sideNote = meta.authSideNote?.trim() || 'จัดการประวัติการจองและทะเบียนรถของคุณได้สะดวกยิ่งขึ้น';

	return (
		<div id="okp-page-register" className="okp-page okp-page--register" data-figma-page="12-register">
			<AuthSplitShell
				idPrefix="okp-register"
				eyebrow="NEW MEMBER"
				title={title}
				subtitle="สร้างบัญชีเพื่อบันทึกทะเบียนรถและตรวจสอบรายการจองย้อนหลัง"
				sideNote={sideNote}
			>
				<RegisterFormIsland />
			</AuthSplitShell>
		</div>
	);
}
