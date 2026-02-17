package com.jivvon.jivvon.dto;

import lombok.*;

import java.time.LocalDateTime;

/**
 * A request object for logging medication doses.
 * This class uses Lombok annotations to reduce boilerplate code.
 * It provides automatic generation of getters, setters, no-args constructor,
 * all-args constructor, and a builder pattern implementation.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DoseLogRequest {

    /* accepts ISO-8601 format (e.g., "2026-02-06T12:00:00" or "2026-02-06T12:00:00.000Z") */
    private LocalDateTime takenAt; // null = now

    /* which timing slot (e.g. PRE_BREAKFAST, POST_LUNCH) */
    private String timing;

    private String notes;
}