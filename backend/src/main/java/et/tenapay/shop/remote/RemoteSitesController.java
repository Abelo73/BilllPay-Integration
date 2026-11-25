package et.tenapay.shop.remote;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import et.tenapay.shop.common.ApiException;
import et.tenapay.shop.user.CurrentUser;

/** Show or hide Work from home guides: the public list of choices, and the admin switch (admin only, SecurityConfig). */
@RestController
public class RemoteSitesController {

	private final RemoteSitesService sites;

	public RemoteSitesController(RemoteSitesService sites) {
		this.sites = sites;
	}

	public record Visibility(Map<String, Boolean> overrides, java.util.Set<String> hiddenByDefault) {
	}

	@GetMapping("/api/remote-sites/visibility")
	public Visibility visibility() {
		return new Visibility(sites.overrides(), RemoteSitesService.HIDDEN_BY_DEFAULT);
	}

	public record Change(String slug, boolean visible) {
	}

	@PutMapping("/api/admin/remote-sites/visibility")
	public Visibility change(@RequestBody Change c) {
		if (c.slug() == null || !c.slug().matches("[a-z0-9-]{1,40}")) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_SLUG", "Unknown site.");
		}
		sites.set(c.slug(), c.visible(), CurrentUser.require().email());
		return visibility();
	}
}
