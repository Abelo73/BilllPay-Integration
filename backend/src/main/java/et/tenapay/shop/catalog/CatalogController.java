package et.tenapay.shop.catalog;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.seller.ShopOrigin;
import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.common.PageDto;
import et.tenapay.shop.media.MediaProperties;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CatalogController {

	private final ProductRepository products;
	private final CategoryRepository categories;
	private final ProductImageRepository images;
	private final MediaProperties media;
	private final et.tenapay.shop.seller.ShopRepository shops;
	private final SpecsService specs;

	public record ImageDto(String url, String thumbUrl) {
	}

	/** Who sells a product; null on the product = Sodo Gebeya itself. */
	public record SellerDto(String name, String slug, String kind, String area, boolean verified, boolean pro,
			String origin, String originCity) {

		static SellerDto of(et.tenapay.shop.seller.Shop s) {
			return s == null ? null
					: new SellerDto(s.getName(), s.getSlug(), s.getKind().name(), s.getArea(), s.getVerifiedAt() != null, s.pro(),
							s.getOrigin().name(), s.getOriginCity());
		}
	}

	/**
	 * {@code images} is filled on the product page only; lists use {@code imageUrl}. {@code listedAt}: when it went up
	 * (shown as "2h ago" on the home page).
	 */
	public record ProductDto(Long id, String name, String slug, String description, BigDecimal price,
			String currency, int available, boolean lowStock, String imageUrl, boolean featured, String categorySlug,
			String categoryName, List<ImageDto> images, SellerDto seller, String condition, boolean negotiable,
			String area, List<SpecsService.SpecLine> specs, boolean boosted, java.time.Instant listedAt, Double lat, Double lng,
			/** rent: "Per month", "Per year", ... shown after the price; null = a plain price */
			String pricePer, boolean askPrice) {

		public static ProductDto from(Product p, List<ImageDto> images) {
			return new ProductDto(p.getId(), p.getName(), p.getSlug(), p.getDescription(), p.getPrice(),
					p.getCurrency(), Math.max(0, p.available()), p.lowStock(), p.getImageUrl(), p.isFeatured(),
					p.getCategory().getSlug(), p.getCategory().getName(), images, SellerDto.of(p.getShop()),
					p.getCondition() == null ? null : p.getCondition().name(), p.isNegotiable(), p.effectiveArea(), List.of(), p.boosted(),
					p.getCreatedAt(), point(p, true), point(p, false), pricePerOf(p.getSpecs()), askPriceOf(p.getSpecs()));
		}

		/** The product page also shows the details table (brand, RAM, storage, ...). */
		public ProductDto withSpecs(List<SpecsService.SpecLine> lines) {
			return new ProductDto(id, name, slug, description, price, currency, available, lowStock, imageUrl, featured,
					categorySlug, categoryName, images, seller, condition, negotiable, area, lines, boosted, listedAt, lat, lng, pricePer, askPrice);
		}

		private static final java.util.regex.Pattern PRICE_PER = java.util.regex.Pattern
				.compile("\"" + VehiclePropertySpecsSeed.PRICE_PER + "\"\\s*:\\s*\"([^\"]{1,30})\"");

		/** The rent period from the details, read straight from the stored JSON (lists don't load the details). */
		/** A shop item made from a channel post with no price: shown as "Ask for price". */
		public static boolean askPriceOf(String specsJson) {
			// Postgres writes jsonb with a space after the colon, so allow any spacing
			return specsJson != null && java.util.regex.Pattern.compile("\"askPrice\"\\s*:\\s*true").matcher(specsJson).find();
		}

		public static String pricePerOf(String specsJson) {
			if (specsJson == null || !specsJson.contains(VehiclePropertySpecsSeed.PRICE_PER)) {
				return null;
			}
			var m = PRICE_PER.matcher(specsJson);
			return m.find() ? m.group(1) : null;
		}

		/** Where buyers see the seller on the map (rounded for privacy, see ShopLocation); null = no location. */
		private static Double point(Product p, boolean lat) {
			var pt = et.tenapay.shop.seller.ShopLocation.shown(p.getShop());
			return pt == null ? null : lat ? pt.lat() : pt.lng();
		}

		public static ProductDto from(Product p) {
			return from(p, List.of());
		}
	}

	/** {@code parentId}: the main category this one sits under; null = a main category. */
	/**
	 * {@code listingCount}: listings the store shows in it; a main category's includes its sub-categories'. Only in
	 * the /api/categories list (null elsewhere).
	 */
	public record CategoryDto(Long id, String name, String slug, Long parentId, Long listingCount) {
	}

	/** A category's detail fields (for the listing form) and filters with counts (for the shop page). */
	public record CategoryFields(CategoryDto category, List<SpecsService.FieldView> fields, List<SpecsService.Facet> facets) {
	}

	/** Shop filters come as {@code spec.<key>=<value>}, e.g. spec.brand=Samsung&spec.ram=8 GB. */
	@GetMapping("/products")
	public PageDto<ProductDto> list(@RequestParam(required = false) String category,
			@RequestParam(required = false) String q,
			@RequestParam(required = false) String shop,
			@RequestParam(defaultValue = "newest") String sort,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "12") int size,
			@RequestParam(required = false) BigDecimal minPrice,
			@RequestParam(required = false) BigDecimal maxPrice,
			@RequestParam(required = false) String area,
			@RequestParam(required = false) String near,
			@RequestParam(required = false) String condition,
			@RequestParam(required = false) Double lat,
			@RequestParam(required = false) Double lng,
			@RequestParam(required = false) Double radiusKm,
			@RequestParam Map<String, String> params) {
		Sort order = switch (sort) {
			case "price_asc" -> Sort.by("price").ascending();
			case "price_desc" -> Sort.by("price").descending();
			case "name" -> Sort.by("name").ascending();
			default -> Sort.by("id").descending();
		};
		String query = (q == null || q.isBlank()) ? null : q.trim();
		String cat = (category == null || category.isBlank()) ? null : category;
		Long shopId = null;
		if (shop != null && !shop.isBlank()) {
			// one seller's products (their shop page); an unknown or unapproved shop has none
			shopId = shops.findBySlug(shop).filter(s -> s.getStatus().selling()).map(et.tenapay.shop.seller.Shop::getId)
					.orElse(-1L);
		}
		Map<String, String> wanted = new HashMap<>();
		params.forEach((k, v) -> {
			if (k.startsWith("spec.") && v != null && !v.isBlank()) {
				wanted.put(k.substring(5), v.trim());
			}
		});
		String specFilter = cat == null || wanted.isEmpty() ? null
				: categories.findBySlug(cat).map(c -> specs.filterJson(c.getId(), wanted)).orElse(null);
		// "near me": the phone sends a rough point (about 1 km); it is used for this answer only and never saved
		boolean located = lat != null && lng != null && et.tenapay.shop.seller.ShopLocation.inEthiopia(lat, lng);
		boolean geo = located && radiusKm != null && radiusKm > 0;
		boolean nearest = located && "nearest".equals(sort);
		double kx = located ? Math.cos(Math.toRadians(lat)) : 1;
		double r = geo ? radiusKm / 111.32 : 0;
		return PageDto.of(products.search(cat, query, shopId, specFilter, minPrice, maxPrice, 0L, blank(area), blank(near), condition(condition),
				geo, nearest, located ? lat : 0, located ? lng : 0, kx * kx, r * r, PageRequest.of(page, Math.min(size, 48), order))
				.map(ProductDto::from));
	}

	@GetMapping("/categories/{slug}/fields")
	public CategoryFields fields(@PathVariable String slug, @RequestParam(defaultValue = "false") boolean facets) {
		Category c = categories.findBySlug(slug).filter(Category::isActive).orElseThrow(() -> ApiException.notFound("Category"));
		return new CategoryFields(dto(c), specs.views(c.getId(), false), facets ? specs.facets(c) : List.of());
	}

	@GetMapping("/categories/id/{id}/fields")
	public CategoryFields fieldsById(@PathVariable Long id) {
		Category c = categories.findById(id).orElseThrow(() -> ApiException.notFound("Category"));
		return new CategoryFields(dto(c), specs.views(c.getId(), false), List.of());
	}

	/** "NEW", "LIKE_NEW" or "USED"; anything else means no condition filter. */
	private static ItemCondition condition(String s) {
		if (s == null || s.isBlank()) {
			return null;
		}
		try {
			return ItemCondition.valueOf(s.trim().toUpperCase(java.util.Locale.ROOT));
		} catch (IllegalArgumentException unknown) {
			return null;
		}
	}

	private static String blank(String s) {
		return s == null || s.isBlank() ? null : s.trim();
	}

	static CategoryDto dto(Category c) {
		return new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getParentId(), null);
	}

	/** M16: listings boosted right now, for the home page. */
	/**
	 * Latest products from selling shops that ship from one place (home page promotion: ADDIS_ABABA, OTHER_ETHIOPIA,
	 * ABROAD, SODO). Newest first, at most {@code size}.
	 */
	@GetMapping("/products/from/{origin}")
	public List<ProductDto> fromOrigin(@PathVariable String origin, @RequestParam(defaultValue = "8") int size) {
		ShopOrigin o;
		try {
			o = ShopOrigin.parse(origin);
		} catch (IllegalArgumentException e) {
			throw new ApiException(org.springframework.http.HttpStatus.BAD_REQUEST, "ORIGIN_UNKNOWN", "Unknown origin: " + origin);
		}
		int limit = Math.max(1, Math.min(size, 24));
		List<ProductDto> found = new java.util.ArrayList<>();
		for (et.tenapay.shop.seller.Shop shop : shops.findAll()) {
			if (shop.getOrigin() == o && shop.getStatus().selling()) {
				products.search(null, null, shop.getId(), PageRequest.of(0, limit, Sort.by("id").descending()))
						.forEach(p -> found.add(ProductDto.from(p)));
			}
		}
		return found.stream().sorted(java.util.Comparator.comparing(ProductDto::id).reversed()).limit(limit).toList();
	}

	@GetMapping("/products/boosted")
	public List<ProductDto> boosted() {
		return products.findBoostedVisible(PageRequest.of(0, 12)).stream().map(ProductDto::from).toList();
	}

	@GetMapping("/products/featured")
	public List<ProductDto> featured() {
		return products.findFeaturedVisible().stream().map(ProductDto::from).toList();
	}

	@GetMapping("/products/{slug}")
	public ProductDto get(@PathVariable String slug) {
		Product p = products.findVisibleBySlug(slug).orElseThrow(() -> ApiException.notFound("Product"));
		List<ImageDto> gallery = images.findByProductIdOrderByPositionAsc(p.getId()).stream()
				.map(i -> new ImageDto(media.urlFor(i.getLargeKey()), media.urlFor(i.getThumbKey())))
				.toList();
		if (gallery.isEmpty() && p.getImageUrl() != null) {
			gallery = List.of(new ImageDto(p.getImageUrl(), p.getImageUrl())); // seeded photo from /products
		}
		return ProductDto.from(p, gallery).withSpecs(specs.lines(p.getCategory().getId(), p.getSpecs()));
	}

	@GetMapping("/categories")
	public List<CategoryDto> categories() {
		List<Category> shown = categories.findByActiveTrueOrderBySortOrderAscIdAsc();
		java.util.Map<Long, Long> own = new java.util.HashMap<>();
		for (Object[] row : categories.visibleCounts()) {
			own.put((Long) row[0], ((Number) row[1]).longValue());
		}
		// a main category counts its own listings and its shown sub-categories'
		java.util.Map<Long, Long> total = new java.util.HashMap<>();
		for (Category c : shown) {
			long n = own.getOrDefault(c.getId(), 0L);
			total.merge(c.getId(), n, Long::sum);
			if (c.getParentId() != null) {
				total.merge(c.getParentId(), n, Long::sum);
			}
		}
		return shown.stream()
				.map(c -> new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getParentId(), total.getOrDefault(c.getId(), 0L)))
				.toList();
	}
}
