package et.tenapay.shop.traffic;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import java.util.zip.GZIPInputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.maxmind.db.Reader;

/**
 * Country, region and city from an IP address, with the free DB-IP Lite database (CC BY 4.0, "IP Geolocation by
 * DB-IP", https://db-ip.com). The file (about 130 MB) is downloaded into app.traffic.geoip-dir when the app starts and
 * again when it is over a month old; nothing is sent anywhere, the lookup is on this server. With no folder set (tests,
 * the laptop) there is simply no location. City is often only the capital for mobile networks; the country is reliable.
 */
@Component
public class GeoIp {

	private static final Logger log = LoggerFactory.getLogger(GeoIp.class);
	private static final String FILE = "dbip-city-lite.mmdb";

	public record Place(String country, String region, String city) {
	}

	private final String dir;
	private final AtomicReference<Reader> reader = new AtomicReference<>();

	public GeoIp(@Value("${app.traffic.geoip-dir:}") String dir) {
		this.dir = dir;
	}

	public Place lookup(String ip) {
		Reader r = reader.get();
		if (r == null || ip == null) {
			return null;
		}
		try {
			@SuppressWarnings("unchecked")
			Map<String, Object> rec = r.get(InetAddress.getByName(ip), Map.class);
			if (rec == null) {
				return null;
			}
			return new Place(str(rec, "country", "iso_code"), name(firstOf(rec.get("subdivisions"))), name(rec.get("city")));
		} catch (Exception e) {
			return null;
		}
	}

	@EventListener(ApplicationReadyEvent.class)
	public void start() {
		if (dir == null || dir.isBlank()) {
			return;
		}
		Thread.ofVirtual().name("geoip-load").start(this::refresh);
	}

	/** Once a day: download a newer month's file when ours is over 35 days old. */
	@Scheduled(fixedDelayString = "PT24H", initialDelayString = "PT24H")
	public void refresh() {
		if (dir == null || dir.isBlank()) {
			return;
		}
		Path file = Path.of(dir, FILE);
		try {
			Files.createDirectories(file.getParent());
			boolean old = !Files.exists(file)
					|| Files.getLastModifiedTime(file).toInstant().isBefore(Instant.now().minus(Duration.ofDays(35)));
			if (old) {
				download(file);
			}
			if (Files.exists(file) && (reader.get() == null || old)) {
				Reader previous = reader.getAndSet(new Reader(file.toFile()));
				if (previous != null) {
					previous.close();
				}
				log.info("IP location database ready ({} MB)", Files.size(file) / 1_000_000);
			}
		} catch (Exception e) {
			log.warn("IP location database not available: {}", e.toString());
		}
	}

	private void download(Path file) throws IOException, InterruptedException {
		HttpClient http = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NORMAL).connectTimeout(Duration.ofSeconds(20)).build();
		YearMonth now = YearMonth.now(ZoneOffset.UTC);
		for (YearMonth m : List.of(now, now.minusMonths(1))) {
			URI uri = URI.create("https://download.db-ip.com/free/dbip-city-lite-" + m + ".mmdb.gz");
			HttpResponse<InputStream> res = http.send(HttpRequest.newBuilder(uri).timeout(Duration.ofMinutes(10)).build(),
					HttpResponse.BodyHandlers.ofInputStream());
			if (res.statusCode() != 200) {
				res.body().close();
				continue;
			}
			Path tmp = Files.createTempFile(file.getParent(), "dbip", ".part");
			try (InputStream in = new GZIPInputStream(res.body())) {
				Files.copy(in, tmp, StandardCopyOption.REPLACE_EXISTING);
				Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
				log.info("Downloaded IP location database {}", m);
				return;
			} finally {
				Files.deleteIfExists(tmp);
			}
		}
		throw new IOException("no DB-IP Lite file for this or last month");
	}

	private static Object firstOf(Object list) {
		return list instanceof List<?> l && !l.isEmpty() ? l.get(0) : null;
	}

	private static String name(Object node) {
		if (node instanceof Map<?, ?> m && m.get("names") instanceof Map<?, ?> names && names.get("en") instanceof String s) {
			return s.length() > 80 ? s.substring(0, 80) : s;
		}
		return null;
	}

	private static String str(Map<String, Object> rec, String a, String b) {
		return rec.get(a) instanceof Map<?, ?> m && m.get(b) instanceof String s ? s : null;
	}

	/** For the test: load a file directly. */
	void load(File f) throws IOException {
		reader.set(new Reader(f));
	}
}
