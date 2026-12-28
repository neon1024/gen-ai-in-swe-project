package com.ubb.genai.eventlifecycle.search.api;

import com.ubb.genai.eventlifecycle.search.application.EventSearchService;
import com.ubb.genai.eventlifecycle.search.domain.EventSearchCriteria;
import com.ubb.genai.eventlifecycle.search.domain.EventSearchResult;
import com.ubb.genai.eventlifecycle.shared.api.LifecycleProblem;
import com.ubb.genai.eventlifecycle.shared.domain.EventCategory;
import com.ubb.genai.eventlifecycle.shared.ports.CurrentUserProvider;
import java.time.Instant;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/discovery")
public class DiscoveryController {

    private final EventSearchService service;
    private final CurrentUserProvider currentUser;

    public DiscoveryController(EventSearchService service, CurrentUserProvider currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping("/events")
    public EventSearchResult search(
            @RequestParam(name = "q", required = false) String keyword,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) UUID organizationId,
            @RequestParam(required = false) EventCategory category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + EventSearchCriteria.DEFAULT_SIZE) int size) {
        EventSearchCriteria criteria;
        try {
            criteria = new EventSearchCriteria(keyword, from, to, organizationId, category, page, size);
        } catch (IllegalArgumentException e) {
            throw LifecycleProblem.badRequest("VALIDATION_FAILED", e.getMessage());
        }
        return service.search(criteria, currentUser.currentUserId());
    }
}
