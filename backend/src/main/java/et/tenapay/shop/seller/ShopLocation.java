package et.tenapay.shop.seller;

/**
 * Where buyers see a shop on the map, and how far it is. Privacy: an exact pin only when the seller allows it; other
 * shops are rounded to about 150 m, and "just me" sellers (often selling from home) to about 500 m. A shop without
 * its own pin shows its area's point, which is public anyway.
 */
public final class ShopLocation {

	private ShopLocation() {
	}

	public record Point(double lat, double lng) {
	}

	/** The point buyers may see, or null when the shop has no location yet. */
	public static Point shown(Shop s) {
		if (s == null || s.getLat() == null || s.getLng() == null) {
			return null;
		}
		if (!s.isLocationPinned() || s.isLocationExact()) {
			return new Point(s.getLat(), s.getLng());
		}
		double step = s.getKind() == ShopKind.INDIVIDUAL ? 0.005 : 0.0015;
		return new Point(round(s.getLat(), step), round(s.getLng(), step));
	}

	private static double round(double v, double step) {
		return Math.round(v / step) * step;
	}

	/** Kilometres between two points (haversine). */
	public static double km(double lat1, double lng1, double lat2, double lng2) {
		double dLat = Math.toRadians(lat2 - lat1);
		double dLng = Math.toRadians(lng2 - lng1);
		double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
				+ Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
		return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	}

	/** Inside Ethiopia (a loose box): pins elsewhere are refused. */
	public static boolean inEthiopia(double lat, double lng) {
		return lat >= 3 && lat <= 15 && lng >= 33 && lng <= 48;
	}
}
