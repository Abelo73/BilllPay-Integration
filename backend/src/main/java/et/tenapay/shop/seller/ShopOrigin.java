package et.tenapay.shop.seller;

/** Where a shop ships from. Used for origin badges and the promotion sections on the home page. */
public enum ShopOrigin {
	SODO, ADDIS_ABABA, OTHER_ETHIOPIA, ABROAD;

	/** Parses a request value; null or blank means Sodo (the default). Unknown values are rejected by the caller. */
	public static ShopOrigin parse(String value) {
		if (value == null || value.isBlank()) {
			return SODO;
		}
		return ShopOrigin.valueOf(value.trim().toUpperCase(java.util.Locale.ROOT));
	}
}
