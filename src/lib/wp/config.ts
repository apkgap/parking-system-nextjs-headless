export interface WpRuntimeConfig {
	wpBaseUrl: string;
	graphqlUrl: string;
	ajaxUrl: string;
	restUrl: string;
	customRestUrl: string;
	lang: string;
	nonces: {
		rest: string;
		login: string;
		register: string;
		parkingPrice: string;
	};
}

export function getWpConfig(): WpRuntimeConfig {
	const wpBaseUrl = (
		process.env.NEXT_PUBLIC_WP_BASE_URL ||
		process.env.WP_BASE_URL ||
		'http://parking-system.local'
	).replace(/\/+$/, '');
	const graphqlUrl =
		process.env.NEXT_PUBLIC_WP_GRAPHQL_URL ||
		process.env.WP_GRAPHQL_URL ||
		`${wpBaseUrl}/graphql`;

	return {
		wpBaseUrl,
		graphqlUrl,
		ajaxUrl: `${wpBaseUrl}/wp-admin/admin-ajax.php`,
		restUrl: `${wpBaseUrl}/wp-json/`,
		customRestUrl: `${wpBaseUrl}/wp-json/custom/v1/`,
		lang: 'th',
		nonces: {
			rest: '',
			login: '',
			register: '',
			parkingPrice: '',
		},
	};
}
