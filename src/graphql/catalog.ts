import { gql } from 'graphql-request';
import { wpGraphQL } from '../lib/graphql/client';

export interface VehicleTypeNode {
	databaseId: number;
	title: string;
	maxSeats: number | null;
	pricingRate: number | null;
}

export interface CarLocationNode {
	databaseId: number;
	title: string;
	slug: string;
}

export interface RentalPackageNode {
	databaseId: number;
	title: string;
	price: number | null;
	origin: string | null;
	destination: string | null;
	carType: string | null;
}

export interface OkpPageMeta {
	homeTabParking?: string | null;
	homeTabCarrent?: string | null;
	homeHeroTitle?: string | null;
	homeHeroTitleAccent?: string | null;
	homeHeroSubtitle?: string | null;
	homeCtaPrimaryText?: string | null;
	homeCtaPrimaryUrl?: string | null;
	homeCtaSecondary?: string | null;
	homeAirportCode?: string | null;
	homeAirportName?: string | null;
	homeStepsTitle?: string | null;
	homeStep1Title?: string | null;
	homeStep1Desc?: string | null;
	homeStep2Title?: string | null;
	homeStep2Desc?: string | null;
	homeStep3Title?: string | null;
	homeStep3Desc?: string | null;
	homeStep4Title?: string | null;
	homeStep4Desc?: string | null;
	homeShuttleEyebrow?: string | null;
	homeShuttleTitle?: string | null;
	homeShuttleDesc?: string | null;
	homeShuttleCtaText?: string | null;
	homeShuttleCtaUrl?: string | null;
	carparkTitle?: string | null;
	carparkSubtitle?: string | null;
	carparkNotice24h?: string | null;
	carparkNoticeFull?: string | null;
	carparkStep2Title?: string | null;
	carparkStep3Title?: string | null;
	carparkStep4Title?: string | null;
	carrentTitle?: string | null;
	carrentSubtitle?: string | null;
	carrentSearchBtn?: string | null;
	carrentEmptyText?: string | null;
	checkoutTitle?: string | null;
	checkoutInstruction?: string | null;
	checkoutSupportNote?: string | null;
	thankTitle?: string | null;
	thankSubtitle?: string | null;
	thankNextNote?: string | null;
	authLoginTitle?: string | null;
	authRegisterTitle?: string | null;
	authForgotTitle?: string | null;
	authSideNote?: string | null;
	profileTitle?: string | null;
	profileEmptyBookings?: string | null;
	profileEmptyPlates?: string | null;
}

export type OkpHomePageMeta = OkpPageMeta;

export interface PageWithMetaNode {
	databaseId: number;
	title: string;
	slug: string;
	isFrontPage: boolean;
	okpPageMeta: OkpPageMeta | null;
}

export interface HomeCatalogData {
	vehicleTypes: { nodes: VehicleTypeNode[] };
	carLocations: { nodes: CarLocationNode[] };
	rentalPackages: { nodes: RentalPackageNode[] };
	parkingSpaces: { nodes: { databaseId: number; title: string }[] };
	pages: { nodes: PageWithMetaNode[] };
}

export const HOME_CATALOG_QUERY = gql`
	query HomeCatalog {
		vehicleTypes(first: 20) {
			nodes {
				databaseId
				title
				maxSeats
				pricingRate
			}
		}
		carLocations(first: 20) {
			nodes {
				databaseId
				title
				slug
			}
		}
		rentalPackages(first: 12) {
			nodes {
				databaseId
				title
				price
				origin
				destination
				carType
			}
		}
		parkingSpaces(first: 100) {
			nodes {
				databaseId
				title
			}
		}
		pages(first: 30) {
			nodes {
				databaseId
				title
				slug
				isFrontPage
				okpPageMeta {
					homeTabParking
					homeTabCarrent
					homeHeroTitle
					homeHeroTitleAccent
					homeHeroSubtitle
					homeCtaPrimaryText
					homeCtaPrimaryUrl
					homeCtaSecondary
					homeAirportCode
					homeAirportName
					homeStepsTitle
					homeStep1Title
					homeStep1Desc
					homeStep2Title
					homeStep2Desc
					homeStep3Title
					homeStep3Desc
					homeStep4Title
					homeStep4Desc
					homeShuttleEyebrow
					homeShuttleTitle
					homeShuttleDesc
					homeShuttleCtaText
					homeShuttleCtaUrl
					carparkTitle
					carparkSubtitle
					carparkNotice24h
					carparkNoticeFull
					carparkStep2Title
					carparkStep3Title
					carparkStep4Title
					carrentTitle
					carrentSubtitle
					carrentSearchBtn
					carrentEmptyText
					checkoutTitle
					checkoutInstruction
					checkoutSupportNote
					thankTitle
					thankSubtitle
					thankNextNote
					authLoginTitle
					authRegisterTitle
					authForgotTitle
					authSideNote
					profileTitle
					profileEmptyBookings
					profileEmptyPlates
				}
			}
		}
	}
`;

export async function fetchPageMetaBySlugs(slugs: string[]): Promise<OkpPageMeta> {
	try {
		const data = await wpGraphQL<{ pages: { nodes: PageWithMetaNode[] } }>(gql`
			query PageMetaLookup {
				pages(first: 30) {
					nodes {
						databaseId
						slug
						isFrontPage
						okpPageMeta {
							carparkTitle
							carparkSubtitle
							carparkNotice24h
							carparkNoticeFull
							carparkStep2Title
							carparkStep3Title
							carparkStep4Title
							carrentTitle
							carrentSubtitle
							carrentSearchBtn
							carrentEmptyText
							checkoutTitle
							checkoutInstruction
							checkoutSupportNote
							thankTitle
							thankSubtitle
							thankNextNote
							authLoginTitle
							authRegisterTitle
							authForgotTitle
							authSideNote
							profileTitle
							profileEmptyBookings
							profileEmptyPlates
						}
					}
				}
			}
		`);
		const normalized = slugs.map((s) => s.toLowerCase());
		const match = (data.pages?.nodes ?? []).find((p) =>
			normalized.includes((p.slug || '').toLowerCase())
		);
		return match?.okpPageMeta ?? {};
	} catch {
		return {};
	}
}
