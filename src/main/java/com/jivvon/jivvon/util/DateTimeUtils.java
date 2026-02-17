package com.jivvon.jivvon.util;

import java.time.*;
import java.time.format.DateTimeFormatter;

public class DateTimeUtils {
    
    // IST timezone (India Standard Time - UTC+5:30)
    public static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
    
    /**
     * Get current time in IST
     */
    public static LocalDateTime nowIST() {
        return ZonedDateTime.now(IST_ZONE).toLocalDateTime();
    }
    
    /**
     * Convert LocalDate to LocalDateTime at start of day in IST
     */
    public static LocalDateTime toISTDateTime(LocalDate date) {
        if (date == null) return null;
        return date.atStartOfDay(IST_ZONE).toLocalDateTime();
    }
    
    /**
     * Convert LocalDateTime from any zone to IST
     */
    public static LocalDateTime toIST(LocalDateTime dateTime) {
        if (dateTime == null) return null;
        // Assume system default if no zone info
        return dateTime.atZone(ZoneId.systemDefault())
                       .withZoneSameInstant(IST_ZONE)
                       .toLocalDateTime();
    }
    
    /**
     * Format LocalDateTime in IST timezone to standard format
     */
    public static String formatIST(LocalDateTime dateTime) {
        if (dateTime == null) return null;
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");
        return dateTime.format(formatter);
    }
    
    /**
     * Parse string to LocalDateTime assuming IST timezone
     */
    public static LocalDateTime parseIST(String dateTimeStr) {
        if (dateTimeStr == null || dateTimeStr.isEmpty()) return null;
        try {
            // Try parsing as ISO date-time
            return LocalDateTime.parse(dateTimeStr);
        } catch (Exception e) {
            try {
                // Try parsing as date only
                LocalDate date = LocalDate.parse(dateTimeStr);
                return toISTDateTime(date);
            } catch (Exception ex) {
                return null;
            }
        }
    }
}
