package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.GlobalSearchResponse;
import com.jivvon.jivvon.service.SearchService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;

    /**
     * Global search across all entities.
     * GET /api/v1/search?q=meformin
     */
    @GetMapping
    public GlobalSearchResponse search(
            @RequestParam(name = "q") String query,
            @AuthenticationPrincipal UserDetails userDetails) {
        return searchService.search(query, userDetails.getUsername());
    }
}
