package et.tenapay.shop.catalog;

import static et.tenapay.shop.catalog.CategorySpecsSeed.dependent;
import static et.tenapay.shop.catalog.CategorySpecsSeed.multi;
import static et.tenapay.shop.catalog.CategorySpecsSeed.number;
import static et.tenapay.shop.catalog.CategorySpecsSeed.select;
import static et.tenapay.shop.catalog.CategorySpecsSeed.text;
import static et.tenapay.shop.catalog.CategorySpecsSeed.yesNo;

import java.time.Instant;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import et.tenapay.shop.catalog.CategorySpecsSeed.F;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Details for cars, motorbikes, Bajaj, trucks, houses, land and shops for rent: what buyers in Sodo ask first (Libre,
 * plate code, customs paid, own electricity meter, months of rent in advance, title deed). Added once
 * (app_settings "seed.vehicle_property_specs"), and only to a category that has no fields yet, so nothing an admin
 * set up in Admin → Categories is touched. The categories are found by name (they were added through the admin
 * page, so their addresses can differ) and made when missing.
 */
@Slf4j
@Component
@Order(21)
@RequiredArgsConstructor
public class VehiclePropertySpecsSeed implements ApplicationRunner {

	static final String DONE_KEY = "seed.vehicle_property_specs";

	/** The rent is per month, year, ...: shown after the price ("ETB 8,000 / month"). */
	public static final String PRICE_PER = "price_per";

	private final CategoryRepository categories;
	private final CategoryFieldRepository fields;
	private final SpecsService specs;
	private final JdbcTemplate jdbc;
	private final TransactionTemplate tx;

	@Override
	public void run(ApplicationArguments args) {
		Integer done = jdbc.queryForObject("select count(*) from app_settings where key = ?", Integer.class, DONE_KEY);
		if (done != null && done > 0) {
			return;
		}
		tx.executeWithoutResult(s -> {
			seed();
			jdbc.update("insert into app_settings (key, value, updated_at, updated_by) values (?, ?, ?, ?)", DONE_KEY, "v1",
					java.sql.Timestamp.from(Instant.now()), "system");
		});
		log.info("Added detail fields for vehicles and property (cars, motorbikes, Bajaj, houses, land, ...)");
	}

	// ---------- the data ----------

	static final String[] YEARS = IntStream.iterate(Year.now().getValue(), y -> y >= 1985, y -> y - 1)
			.mapToObj(String::valueOf).toArray(String[]::new);

	static final String[] PLATE = { "Code 1 (taxi / public transport)", "Code 2 (private)", "Code 3 (business / commercial)",
			"Code 4 (NGO)", "Code 5 (government)", "Not registered yet" };

	static final String[] PAPERS = { "Libre (ownership book)", "Bolo (annual inspection) valid", "Insurance valid",
			"Customs duty paid", "Ready to transfer the name" };

	static final String[] CAR_BRANDS = { "Toyota", "Suzuki", "Hyundai", "Kia", "Nissan", "Isuzu", "Mitsubishi", "Volkswagen",
			"BYD", "Geely", "Chery", "Lifan", "Changan", "Dongfeng", "JAC", "Ford", "Honda", "Mazda", "Mercedes-Benz", "BMW",
			"Peugeot", "Renault" };

	static Map<String, List<String>> carModels() {
		Map<String, List<String>> m = new LinkedHashMap<>();
		m.put("Toyota", List.of("Vitz", "Yaris", "Corolla", "Belta", "Probox", "Avanza", "Rush", "RAV4", "Hilux", "Land Cruiser",
				"Land Cruiser Prado", "Hiace", "Fortuner", "Camry", "Starlet"));
		m.put("Suzuki", List.of("Alto", "Celerio", "Swift", "Dzire", "Ertiga", "Vitara", "Jimny"));
		m.put("Hyundai", List.of("Atos", "i10", "i20", "Accent", "Elantra", "Creta", "Tucson", "Santa Fe", "H-1"));
		m.put("Kia", List.of("Picanto", "Rio", "Cerato", "Sportage", "Sorento"));
		m.put("Nissan", List.of("Micra", "Sunny", "X-Trail", "Navara", "Patrol", "Urvan"));
		m.put("Isuzu", List.of("D-Max", "NPR", "NQR", "FSR"));
		m.put("Mitsubishi", List.of("Lancer", "Pajero", "L200", "Outlander"));
		m.put("Volkswagen", List.of("Beetle", "Polo", "Golf", "Passat", "Tiguan", "ID.4", "ID.6"));
		m.put("BYD", List.of("Dolphin", "Atto 3", "Seagull", "Seal", "Song Plus", "Han", "Yuan Plus"));
		m.put("Geely", List.of("Emgrand", "Coolray", "Geometry C", "Panda"));
		m.put("Chery", List.of("QQ", "Tiggo 2", "Tiggo 4", "Tiggo 7", "Arrizo"));
		m.put("Lifan", List.of("320", "520", "620", "X60"));
		m.put("Ford", List.of("Ranger", "Everest", "Focus"));
		m.put("Mercedes-Benz", List.of("C-Class", "E-Class", "Sprinter", "G-Class"));
		return m;
	}

	private void seed() {
		Category vehicles = main("Vehicles");
		Category property = main("Property");

		fieldsOf(sub(vehicles, "Cars"),
				select("brand", "Brand", CAR_BRANDS).req().filter().other(),
				dependent("model", "Model", "brand", carModels()).req().filter().other(),
				select("year", "Year made", YEARS).req().filter().help("The year on the Libre (Gregorian)."),
				number("mileage", "Kilometres driven", "km"),
				select("fuel", "Fuel", "Benzine", "Diesel", "Electric", "Hybrid").req().filter(),
				select("transmission", "Gear", "Automatic", "Manual").req().filter(),
				select("body", "Body type", "Small car (hatchback)", "Sedan", "SUV", "Pickup", "Minibus / van", "Station wagon").filter(),
				number("engine", "Engine size", "cc").help("Not for electric cars."),
				number("battery_range", "Range on full charge", "km").help("Electric cars only."),
				select("plate", "Plate code", PLATE).filter(),
				multi("papers", "Papers", PAPERS).filter().help("Tick only what you can show the buyer."),
				select("owners", "Owners so far", "First owner (me)", "Second owner", "Third or more", "Imported, not yet used here").filter(),
				select("accident", "Accident history", "Never had an accident", "Small repairs only", "Had a big accident").filter(),
				select("seats", "Seats", "2", "4", "5", "7", "8", "12", "14+"),
				select("color", "Color", CategorySpecsSeed.COLORS).other(),
				multi("features", "Features", "Air conditioning", "Power steering", "Electric windows", "Reverse camera", "Touch screen",
						"Bluetooth", "Sunroof", "Alloy wheels", "4x4", "Leather seats", "Spare tyre"),
				yesNo("swap", "Can swap (exchange)").filter());

		fieldsOf(sub(vehicles, "Motorcycles"),
				select("brand", "Brand", "Bajaj", "TVS", "Honda", "Yamaha", "Suzuki", "Haojue", "Lifan", "Dayun", "Hero", "Electric (any)")
						.req().filter().other(),
				text("model", "Model").help("e.g. Boxer 150, Pulsar 180, TVS HLX 125"),
				select("year", "Year made", YEARS).req().filter(),
				number("engine", "Engine size", "cc"),
				number("mileage", "Kilometres driven", "km"),
				select("use", "Used for", "Private", "Delivery", "Taxi (ride)").filter(),
				select("plate", "Plate code", PLATE).filter(),
				multi("papers", "Papers", PAPERS).filter(),
				yesNo("helmet", "Helmet included"));

		fieldsOf(sub(vehicles, "Bajaj (three-wheelers)"),
				select("brand", "Brand", "Bajaj", "TVS", "Piaggio", "Electric (any)").req().filter().other(),
				text("model", "Model").help("e.g. Bajaj RE 4S, TVS King"),
				select("year", "Year made", YEARS).req().filter(),
				select("fuel", "Fuel", "Benzine", "Diesel", "Gas (LPG)", "Electric").req().filter(),
				select("use", "Used for", "Passenger (taxi)", "Cargo", "Private").filter(),
				select("plate", "Plate code", PLATE).filter(),
				multi("papers", "Papers", PAPERS).filter(),
				yesNo("with_route", "Has a work route / association place").help("For taxi Bajaj: the route or association place goes with it."));

		fieldsOf(sub(vehicles, "Trucks"),
				select("brand", "Brand", "Isuzu", "Sino (HOWO)", "FAW", "Mercedes-Benz", "Iveco", "Volvo", "Toyota", "Mitsubishi", "Hino", "Shacman")
						.req().filter().other(),
				text("model", "Model"),
				select("year", "Year made", YEARS).req().filter(),
				select("type", "Type", "Cargo (dry box)", "Dump truck (ገልባጭ)", "Tanker", "Flatbed", "Refrigerated", "Mixer", "Crane").filter(),
				number("load", "Carries", "tons"),
				number("mileage", "Kilometres driven", "km"),
				select("plate", "Plate code", PLATE).filter(),
				multi("papers", "Papers", PAPERS).filter());

		fieldsOf(sub(vehicles, "Bicycles"),
				select("type", "Type", "City bike", "Mountain bike", "Road bike", "Kids' bike", "Electric bike").req().filter(),
				select("wheel", "Wheel size", "12\"", "16\"", "20\"", "24\"", "26\"", "27.5\"", "28\"", "29\"").filter(),
				text("brand", "Brand"),
				yesNo("gears", "Has gears").filter());

		fieldsOf(sub(vehicles, "Spare parts"),
				select("for", "For", "Cars", "Motorcycles", "Bajaj", "Trucks", "Bicycles").req().filter(),
				select("brand", "Fits brand", CAR_BRANDS).filter().other(),
				text("fits", "Fits models").help("e.g. Vitz 2008–2012, Corolla, any Bajaj RE"),
				select("part", "Part", "Engine parts", "Brakes", "Suspension", "Tyres & wheels", "Battery", "Lights", "Body parts",
						"Glass & mirrors", "Filters & oil", "Electrical", "Interior").filter().other(),
				select("original", "Original or copy", "Original (genuine)", "Copy (aftermarket)", "Used (from a car)").filter());

		F rentPer = select(PRICE_PER, "Price is for", "Per month", "Per year", "Per day", "Per week").req()
				.help("The price you typed is the rent for this time.");
		F advance = select("advance", "Rent paid in advance", "1 month", "2 months", "3 months", "6 months", "1 year", "Can talk")
				.filter().help("How many months a new tenant pays before moving in.");
		F water = select("water", "Water", "Tap inside", "Tap in the compound", "Shared tap", "No water").filter();
		F power = select("electricity", "Electricity", "Own meter (prepaid)", "Own meter", "Shared meter", "Included in the rent").filter();

		fieldsOf(sub(property, "Houses for rent"),
				rentPer,
				select("type", "Type", "Room (single room)", "Studio", "Condominium", "Apartment", "Compound house (ጊቢ ውስጥ)",
						"Villa / G+1", "Service quarter").req().filter(),
				select("bedrooms", "Bedrooms", "0 (one room)", "1", "2", "3", "4", "5+").req().filter(),
				select("bathrooms", "Bathroom", "Own bathroom inside", "Own toilet outside", "Shared toilet").req().filter(),
				select("kitchen", "Kitchen", "Own kitchen inside", "Own kitchen outside", "Shared kitchen", "No kitchen").filter(),
				number("size", "Size", "m²"),
				select("floor", "Floor", "Ground", "1st", "2nd", "3rd", "4th", "5th or higher").filter(),
				select("furnished", "Furnished", "Empty", "Some furniture", "Fully furnished").filter(),
				water, power, advance,
				select("tenant", "Who can rent", "Anyone", "Family", "Students", "Single person", "Women only", "Men only").filter(),
				multi("includes", "Has / includes", "Compound for the house only", "Parking", "Gate guard", "Tiled floor", "Ceiling",
						"Wi-Fi", "Water tank", "Close to the main road", "Close to the university").filter(),
				text("available", "Free from").help("e.g. now, 1 Tir, 10 January"));

		fieldsOf(sub(property, "Houses for sale"),
				select("type", "Type", "Condominium", "Compound house", "Villa", "G+1", "G+2 or higher", "Apartment").req().filter(),
				select("bedrooms", "Bedrooms", "1", "2", "3", "4", "5", "6+").req().filter(),
				select("bathrooms", "Bathrooms", "1", "2", "3", "4+").filter(),
				number("size", "House size", "m²"),
				number("land", "Land (plot) size", "m²"),
				multi("papers", "Papers", "Title deed (ካርታ)", "Building permit", "Tax paid up to date", "Condominium fully paid",
						"Ready to transfer the name").filter().help("Tick only what you can show the buyer."),
				select("finish", "Finished", "Fully finished", "Almost finished", "Not finished (shell)").filter(),
				number("built", "Year built", null),
				water, power,
				multi("includes", "Has", "Parking", "Garden", "Service quarter", "Water tank", "Fence", "Close to the main road").filter(),
				yesNo("bank_loan", "Can be bought with a bank loan").filter());

		fieldsOf(sub(property, "Land & plots"),
				select("deal", "Deal", "For sale", "For rent / lease").req().filter(),
				number("size", "Size", "m²").req(),
				select("use", "Land use", "House (residential)", "Business (commercial)", "Mixed", "Farm", "Factory / industry").req().filter(),
				multi("papers", "Papers", "Title deed (ካርታ)", "Lease (ሊዝ) papers", "Site plan", "Tax paid up to date").filter(),
				select("road", "Road", "On the asphalt", "On a gravel road", "Footpath only").filter(),
				multi("near", "Close by", "Water line", "Electricity line", "School", "Market", "Main road").filter(),
				yesNo("fenced", "Fenced").filter());

		fieldsOf(sub(property, "Shops & offices for rent"),
				rentPer,
				select("type", "Type", "Shop", "Office", "Warehouse (store)", "Café / restaurant space", "Hall").req().filter(),
				number("size", "Size", "m²"),
				select("floor", "Floor", "Ground", "1st", "2nd", "3rd or higher").filter(),
				select("street", "Faces the street", "Yes, on the main road", "Yes, on a side road", "No, inside a building").filter(),
				advance, water, power,
				yesNo("toilet", "Has a toilet"),
				yesNo("goodwill", "Goodwill / key money asked").help("Some places ask a one-time payment to take over the place."));
	}

	// ---------- helpers ----------

	private Category main(String name) {
		return categories.findAllByOrderBySortOrderAscIdAsc().stream()
				.filter(c -> c.getParentId() == null && c.getName().equalsIgnoreCase(name)).findFirst()
				.orElseGet(() -> create(name, null));
	}

	private Category sub(Category parent, String name) {
		return categories.findByParentIdOrderBySortOrderAscIdAsc(parent.getId()).stream()
				.filter(c -> c.getName().equalsIgnoreCase(name)).findFirst()
				.orElseGet(() -> create(name, parent.getId()));
	}

	private Category create(String name, Long parentId) {
		Category c = new Category();
		c.setName(name);
		c.setSlug(Slugs.unique(Slugs.slugify(name), "category", s -> categories.findBySlug(s).isPresent()));
		c.setParentId(parentId);
		c.setSortOrder(categories.maxSortOrder() + 1);
		return categories.save(c);
	}

	/** Adds the fields only to a category that has none yet (never touches what admins set up). */
	private void fieldsOf(Category c, F... list) {
		if (!fields.findByCategoryIdOrderByPositionAscIdAsc(c.getId()).isEmpty()) {
			return;
		}
		int pos = 1;
		for (F f : list) {
			CategoryField x = new CategoryField();
			x.setCategoryId(c.getId());
			x.setKey(f.key);
			x.setLabel(f.label);
			x.setType(f.type);
			x.setUnit(f.unit);
			x.setOptions(specs.writeOptions(f.options));
			x.setDependsOn(f.dependsOn);
			x.setAllowOther(f.other);
			x.setRequired(f.required);
			x.setFilterable(f.filter);
			x.setHelp(f.help);
			x.setPosition(pos++);
			fields.save(x);
		}
	}
}
