import { getWpConfig } from './config';

function appendNested(body: URLSearchParams, prefix: string, value: unknown): void {
	if (value === null || value === undefined) {
		return;
	}
	if (Array.isArray(value)) {
		value.forEach((item, index) => appendNested(body, `${prefix}[${index}]`, item));
	} else if (typeof value === 'object') {
		Object.entries(value as Record<string, unknown>).forEach(([k, v]) =>
			appendNested(body, `${prefix}[${k}]`, v)
		);
	} else {
		body.append(prefix, String(value));
	}
}

export async function wpRest<T = unknown>(
	urlOrPath: string,
	options: RequestInit = {}
): Promise<T> {
	const { restUrl, nonces } = getWpConfig();
	const targetUrl = /^https?:\/\//i.test(urlOrPath)
		? urlOrPath
		: `${restUrl}${urlOrPath.replace(/^\/+/, '')}`;

	const headers: Record<string, string> = {
		'Content-Type': 'application/json',
		...(nonces.rest ? { 'X-WP-Nonce': nonces.rest } : {}),
		...((options.headers as Record<string, string>) || {}),
	};

	const response = await fetch(targetUrl, {
		credentials: 'include',
		...options,
		headers,
	});

	const data = await response.json().catch(() => ({}));
	if (!response.ok) {
		throw new Error((data as { message?: string })?.message || `HTTP ${response.status}`);
	}
	return data as T;
}

export async function wpAjax<T = unknown>(
	action: string,
	payload: Record<string, unknown> = {}
): Promise<T> {
	const { ajaxUrl } = getWpConfig();
	const body = new URLSearchParams();
	body.append('action', action);

	Object.entries(payload).forEach(([key, value]) => {
		if (typeof value === 'object' && value !== null) {
			appendNested(body, key, value);
		} else if (value !== undefined && value !== null) {
			body.append(key, String(value));
		}
	});

	const response = await fetch(ajaxUrl, {
		method: 'POST',
		credentials: 'include',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
		},
		body: body.toString(),
	});

	const json = await response.json();
	if (!response.ok || json.success === false) {
		const msg =
			typeof json.data === 'string'
				? json.data
				: json.data?.message || 'Request failed';
		throw new Error(msg);
	}
	return json.data as T;
}
