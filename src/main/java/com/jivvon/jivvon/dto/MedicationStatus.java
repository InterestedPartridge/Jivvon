package com.jivvon.jivvon.dto;

/**
 * Filter statuses for listing medications.
 *
 * ACTIVE   – startDate <= today AND (endDate is null OR endDate >= today)
 * PAST     – endDate < today
 * UPCOMING – startDate > today
 * ALL      – no filter, return everything
 */
public enum MedicationStatus {
    ACTIVE,
    PAST,
    UPCOMING,
    ALL
}
