package com.jivvon.jivvon.dto;

import lombok.*;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GlobalSearchResponse {

    private List<PageResult> pages;
    private List<SearchResultItem> medications;
    private List<SearchResultItem> appointments;
    private List<SearchResultItem> labReports;
    private List<SearchResultItem> prescriptions;
    private List<SearchResultItem> vitals;
    private List<SearchResultItem> vaccinations;
    private List<SearchResultItem> documents;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PageResult {
        private String name;
        private String path;
        private String icon;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SearchResultItem {
        private Long id;
        private String title;       // primary display text
        private String subtitle;    // secondary info
        private String category;    // entity type for routing
        private String path;        // frontend route
    }
}
