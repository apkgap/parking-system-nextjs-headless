import { GraphQLClient } from 'graphql-request';

const endpoint =
	process.env.WP_GRAPHQL_URL ||
	process.env.NEXT_PUBLIC_WP_GRAPHQL_URL ||
	'http://parking-system.local/graphql';

export const graphqlClient = new GraphQLClient(endpoint);

export async function wpGraphQL<TData, TVariables extends Record<string, unknown> = Record<string, unknown>>(
	query: string,
	variables?: TVariables
): Promise<TData> {
	return graphqlClient.request<TData>(query, variables);
}
