'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { wpRest } from '../../lib/wp/api';
import { getWpConfig } from '../../lib/wp/config';

interface BookingItem {
	id: number;
	type: string;
	title: string;
	orderCode: string;
	startDate: string;
	endDate: string;
	totalPrice: string;
	status: string;
}

interface PlateItem {
	id: number;
	number: string;
}

interface AuthMeData {
	loggedIn: boolean;
	id?: number;
	firstName?: string;
	lastName?: string;
	displayName?: string;
	email?: string;
	phone?: string;
	bookings?: BookingItem[];
	plates?: PlateItem[];
}

export function LoginFormIsland() {
	const router = useRouter();
	const config = getWpConfig();
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const [errorMsg, setErrorMsg] = useState('');

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setErrorMsg('');
		setLoading(true);
		try {
			await wpRest(`${config.customRestUrl}auth/login`, {
				method: 'POST',
				body: JSON.stringify({ username: username.trim(), password, remember: true }),
			});
			router.push('/profile');
		} catch (err) {
			setErrorMsg(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
			setLoading(false);
		}
	};

	return (
		<form id="okp-login-form" className="okp-login__form flex flex-col gap-4" onSubmit={handleSubmit}>
			{errorMsg && (
				<div id="okp-login-error" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
					{errorMsg}
				</div>
			)}
			<div id="okp-login-field-user" className="okp-login__field flex flex-col gap-1.5">
				<label id="okp-login-label-user" className="okp-login__label text-xs font-medium text-foreground" htmlFor="okp-login-user">
					อีเมลหรือชื่อผู้ใช้
				</label>
				<input
					id="okp-login-user"
					className="okp-login__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
					type="text"
					placeholder="name@example.com"
					value={username}
					onChange={(e) => setUsername(e.target.value)}
					required
				/>
			</div>
			<div id="okp-login-field-pass" className="okp-login__field flex flex-col gap-1.5">
				<label id="okp-login-label-pass" className="okp-login__label text-xs font-medium text-foreground" htmlFor="okp-login-pass">
					รหัสผ่าน
				</label>
				<input
					id="okp-login-pass"
					className="okp-login__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
					type="password"
					placeholder="••••••••"
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					required
				/>
			</div>
			<button
				id="okp-login-submit"
				className="okp-login__submit mt-2 inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-6 text-xs font-medium text-primary-foreground transition hover:brightness-95 disabled:opacity-60"
				type="submit"
				disabled={loading}
			>
				{loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
			</button>
			<div id="okp-login-links" className="okp-login__links flex items-center justify-between gap-4 pt-2 text-xs">
				<a id="okp-login-forgot-link" className="okp-login__link text-muted-foreground no-underline hover:text-[var(--primary-text)]" href="/forgot-password">
					ลืมรหัสผ่าน
				</a>
				<a id="okp-login-register-link" className="okp-login__link font-medium text-[var(--primary-text)] no-underline hover:underline" href="/register">
					สมัครสมาชิก
				</a>
			</div>
		</form>
	);
}

export function RegisterFormIsland() {
	const router = useRouter();
	const config = getWpConfig();
	const [fullname, setFullname] = useState('');
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const [errorMsg, setErrorMsg] = useState('');

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setErrorMsg('');
		setLoading(true);
		const parts = fullname.trim().split(/\s+/);
		const firstName = parts[0] || '';
		const lastName = parts.slice(1).join(' ');
		try {
			await wpRest(`${config.customRestUrl}auth/register`, {
				method: 'POST',
				body: JSON.stringify({ firstName, lastName, email: email.trim(), password }),
			});
			router.push('/profile');
		} catch (err) {
			setErrorMsg(err instanceof Error ? err.message : 'สมัครสมาชิกไม่สำเร็จ');
			setLoading(false);
		}
	};

	return (
		<form id="okp-register-form" className="okp-register__form flex flex-col gap-4" onSubmit={handleSubmit}>
			{errorMsg && (
				<div id="okp-register-error" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
					{errorMsg}
				</div>
			)}
			<div id="okp-register-field-name" className="okp-register__field flex flex-col gap-1.5">
				<label id="okp-register-label-name" className="okp-register__label text-xs font-medium text-foreground" htmlFor="okp-reg-name">
					ชื่อ - นามสกุล
				</label>
				<input
					id="okp-reg-name"
					className="okp-register__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
					type="text"
					placeholder="ระบุชื่อ-นามสกุล"
					value={fullname}
					onChange={(e) => setFullname(e.target.value)}
					required
				/>
			</div>
			<div id="okp-register-field-email" className="okp-register__field flex flex-col gap-1.5">
				<label id="okp-register-label-email" className="okp-register__label text-xs font-medium text-foreground" htmlFor="okp-reg-email">
					อีเมล
				</label>
				<input
					id="okp-reg-email"
					className="okp-register__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
					type="email"
					placeholder="name@example.com"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					required
				/>
			</div>
			<div id="okp-register-field-pass" className="okp-register__field flex flex-col gap-1.5">
				<label id="okp-register-label-pass" className="okp-register__label text-xs font-medium text-foreground" htmlFor="okp-reg-pass">
					รหัสผ่าน
				</label>
				<input
					id="okp-reg-pass"
					className="okp-register__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
					type="password"
					placeholder="อย่างน้อย 6 ตัวอักษร"
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					required
				/>
			</div>
			<button
				id="okp-register-submit"
				className="okp-register__submit mt-2 inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-6 text-xs font-medium text-primary-foreground transition hover:brightness-95 disabled:opacity-60"
				type="submit"
				disabled={loading}
			>
				{loading ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก'}
			</button>
			<div id="okp-register-links" className="okp-register__links flex items-center justify-center gap-2 pt-2 text-xs text-muted-foreground">
				<span>มีบัญชีอยู่แล้ว?</span>
				<a id="okp-register-login-link" className="okp-register__link font-medium text-[var(--primary-text)] no-underline hover:underline" href="/login">
					เข้าสู่ระบบ
				</a>
			</div>
		</form>
	);
}

export function ForgotPasswordFormIsland() {
	const config = getWpConfig();
	const [email, setEmail] = useState('');
	const [loading, setLoading] = useState(false);
	const [statusMsg, setStatusMsg] = useState('');
	const [errorMsg, setErrorMsg] = useState('');

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setErrorMsg('');
		setStatusMsg('');
		setLoading(true);
		try {
			await wpRest(`${config.customRestUrl}auth/forgot-password`, {
				method: 'POST',
				body: JSON.stringify({ userLogin: email.trim() }),
			});
			setStatusMsg('ส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมลของคุณแล้ว');
		} catch (err) {
			setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถส่งคำขอได้');
		} finally {
			setLoading(false);
		}
	};

	return (
		<form id="okp-forgot-form" className="okp-forgot__form flex flex-col gap-4" onSubmit={handleSubmit}>
			{errorMsg && (
				<div id="okp-forgot-error" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
					{errorMsg}
				</div>
			)}
			{statusMsg && (
				<div id="okp-forgot-success" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-800" role="status">
					{statusMsg}
				</div>
			)}
			<div id="okp-forgot-field-email" className="okp-forgot__field flex flex-col gap-1.5">
				<label id="okp-forgot-label-email" className="okp-forgot__label text-xs font-medium text-foreground" htmlFor="okp-forgot-email">
					อีเมล
				</label>
				<input
					id="okp-forgot-email"
					className="okp-forgot__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
					type="email"
					placeholder="name@example.com"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					required
				/>
			</div>
			<button
				id="okp-forgot-submit"
				className="okp-forgot__submit mt-2 inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-6 text-xs font-medium text-primary-foreground transition hover:brightness-95 disabled:opacity-60"
				type="submit"
				disabled={loading}
			>
				{loading ? 'กำลังส่งคำขอ...' : 'ส่งลิงก์รีเซ็ตรหัสผ่าน'}
			</button>
			<div id="okp-forgot-links" className="okp-forgot__links pt-2 text-center text-xs">
				<a id="okp-forgot-login-link" className="okp-forgot__link font-medium text-[var(--primary-text)] no-underline hover:underline" href="/login">
					← กลับไปหน้าเข้าสู่ระบบ
				</a>
			</div>
		</form>
	);
}

interface ProfileDashboardProps {
	emptyBookings: string;
	emptyPlates: string;
}

export function ProfileDashboardIsland({ emptyBookings, emptyPlates }: ProfileDashboardProps) {
	const router = useRouter();
	const config = getWpConfig();
	const [loading, setLoading] = useState(true);
	const [user, setUser] = useState<AuthMeData | null>(null);
	const [firstName, setFirstName] = useState('');
	const [lastName, setLastName] = useState('');
	const [phone, setPhone] = useState('');
	const [saving, setSaving] = useState(false);
	const [saveMsg, setSaveMsg] = useState('');

	useEffect(() => {
		wpRest<{ data?: AuthMeData }>(`${config.customRestUrl}auth/me`)
			.then((res) => {
				const d = res?.data;
				setUser(d || { loggedIn: false });
				if (d?.loggedIn) {
					setFirstName(d.firstName || '');
					setLastName(d.lastName || '');
					setPhone(d.phone || '');
				}
			})
			.catch(() => setUser({ loggedIn: false }))
			.finally(() => setLoading(false));
	}, [config.customRestUrl]);

	const handleSaveProfile = async (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true);
		setSaveMsg('');
		try {
			await wpRest(`${config.customRestUrl}auth/profile`, {
				method: 'POST',
				body: JSON.stringify({ firstName, lastName, phone }),
			});
			setSaveMsg('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
		} catch (err) {
			setSaveMsg(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
		} finally {
			setSaving(false);
		}
	};

	const handleLogout = async () => {
		await wpRest(`${config.customRestUrl}auth/logout`, { method: 'POST' }).catch(() => {});
		router.push('/login');
	};

	if (loading) {
		return <p className="text-xs text-muted-foreground">กำลังโหลดข้อมูลบัญชี...</p>;
	}

	if (!user?.loggedIn) {
		return (
			<div id="okp-profile-guest" className="okp-profile__card flex flex-col items-center gap-4 rounded-[var(--radius-card)] border border-border bg-card p-10 text-center">
				<p className="m-0 text-sm font-medium text-foreground">กรุณาเข้าสู่ระบบเพื่อดูข้อมูลส่วนตัวและประวัติการจอง</p>
				<a id="okp-profile-goto-login" className="inline-flex h-[46px] items-center justify-center rounded-full bg-primary px-7 text-xs font-medium text-primary-foreground no-underline" href="/login">
					เข้าสู่ระบบ →
				</a>
			</div>
		);
	}

	const bookings = user.bookings || [];
	const plates = user.plates || [];

	return (
		<div id="okp-profile-grid" className="okp-profile__grid grid grid-cols-1 gap-8 lg:grid-cols-2">
			<form id="okp-profile-info-card" className="okp-profile__card flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8" onSubmit={handleSaveProfile}>
				<div className="flex items-center justify-between gap-2">
					<h2 id="okp-profile-info-title" className="okp-profile__section-title m-0 text-sm font-medium text-foreground">
						ข้อมูลส่วนตัว
					</h2>
					<button
						id="okp-profile-logout"
						className="cursor-pointer border-0 bg-transparent text-xs font-medium text-[var(--primary-text)] hover:underline"
						type="button"
						onClick={handleLogout}
					>
						ออกจากระบบ
					</button>
				</div>
				{saveMsg && <p className="m-0 text-xs text-[var(--primary-text)]">{saveMsg}</p>}
				<div id="okp-profile-fields" className="okp-profile__fields flex flex-col gap-4">
					<div className="okp-profile__field flex flex-col gap-1.5">
						<label className="okp-profile__label text-xs font-medium text-foreground" htmlFor="okp-pf-first">ชื่อ</label>
						<input id="okp-pf-first" className="okp-profile__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
					</div>
					<div className="okp-profile__field flex flex-col gap-1.5">
						<label className="okp-profile__label text-xs font-medium text-foreground" htmlFor="okp-pf-last">นามสกุล</label>
						<input id="okp-pf-last" className="okp-profile__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} />
					</div>
					<div className="okp-profile__field flex flex-col gap-1.5">
						<label className="okp-profile__label text-xs font-medium text-foreground" htmlFor="okp-pf-email">อีเมล</label>
						<input id="okp-pf-email" className="okp-profile__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-muted-foreground" type="email" value={user.email || ''} disabled />
					</div>
					<div className="okp-profile__field flex flex-col gap-1.5">
						<label className="okp-profile__label text-xs font-medium text-foreground" htmlFor="okp-pf-phone">เบอร์โทร</label>
						<input id="okp-pf-phone" className="okp-profile__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
					</div>
				</div>
				<button
					id="okp-profile-save"
					className="mt-2 inline-flex h-[46px] cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-6 text-xs font-medium text-primary-foreground transition hover:brightness-95 disabled:opacity-60"
					type="submit"
					disabled={saving}
				>
					{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลส่วนตัว'}
				</button>
			</form>

			<div id="okp-profile-side" className="okp-profile__side flex flex-col gap-6">
				<div id="okp-profile-bookings-card" className="okp-profile__card flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8">
					<h2 id="okp-profile-bookings-title" className="okp-profile__section-title m-0 text-sm font-medium text-foreground">
						ประวัติการจอง ({bookings.length})
					</h2>
					{bookings.length === 0 ? (
						<div id="okp-profile-bookings-empty" className="okp-profile__empty rounded-xl border border-dashed border-border bg-background p-6 text-center text-xs text-muted-foreground">
							{emptyBookings}
						</div>
					) : (
						<ul id="okp-profile-bookings-list" className="m-0 flex list-none flex-col gap-3 p-0">
							{bookings.map((b) => (
								<li id={`okp-profile-booking-${b.id}`} key={b.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3 text-xs">
									<div>
										<div className="font-semibold text-foreground">#{b.orderCode || b.id}</div>
										<div className="text-muted-foreground">{b.startDate} – {b.endDate}</div>
									</div>
									<span className="rounded-full bg-accent px-3 py-1 font-medium text-accent-foreground">
										{b.status}
									</span>
								</li>
							))}
						</ul>
					)}
				</div>

				<div id="okp-profile-plates-card" className="okp-profile__card flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8">
					<h2 id="okp-profile-plates-title" className="okp-profile__section-title m-0 text-sm font-medium text-foreground">
						ทะเบียนรถที่บันทึกไว้ ({plates.length})
					</h2>
					{plates.length === 0 ? (
						<div id="okp-profile-plates-empty" className="okp-profile__empty rounded-xl border border-dashed border-border bg-background p-6 text-center text-xs text-muted-foreground">
							{emptyPlates}
						</div>
					) : (
						<div id="okp-profile-plates-list" className="flex flex-wrap gap-2">
							{plates.map((p) => (
								<span id={`okp-profile-plate-${p.id}`} key={p.id} className="rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground">
									{p.number}
								</span>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
