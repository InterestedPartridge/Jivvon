// Date utility functions for IST (Indian Standard Time) formatting

/**
 * Format a date string to IST date format
 * @param {string|Date} dateString - Date to format
 * @returns {string} Formatted date string (e.g., "05 Feb 2026")
 */
export const formatDateIST = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { 
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

/**
 * Format a date string to IST time format
 * @param {string|Date} dateString - Date to format
 * @param {boolean} showIST - Whether to append "IST" suffix
 * @returns {string} Formatted time string (e.g., "02:30 PM" or "02:30 PM IST")
 */
export const formatTimeIST = (dateString, showIST = false) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const time = date.toLocaleTimeString('en-IN', { 
    timeZone: 'Asia/Kolkata',
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true
  });
  return showIST ? `${time} IST` : time;
};

/**
 * Format a date string to IST datetime format
 * @param {string|Date} dateString - Date to format
 * @returns {string} Formatted datetime string (e.g., "05 Feb 2026 at 02:30 PM IST")
 */
export const formatDateTimeIST = (dateString) => {
  if (!dateString) return '';
  return `${formatDateIST(dateString)} at ${formatTimeIST(dateString, true)}`;
};

/**
 * Get current datetime in IST for form min attribute
 * @returns {string} ISO datetime string for IST now
 */
export const getMinDateTimeIST = () => {
  const now = new Date();
  // Convert to IST by adding 5:30 hours offset
  const istOffset = 5.5 * 60 * 60 * 1000;
  const utcOffset = now.getTimezoneOffset() * 60 * 1000;
  const istTime = new Date(now.getTime() + utcOffset + istOffset);
  return istTime.toISOString().slice(0, 16);
};

/**
 * Get current date in IST for form min attribute (date only)
 * @returns {string} ISO date string for IST today (YYYY-MM-DD)
 */
export const getMinDateIST = () => {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const utcOffset = now.getTimezoneOffset() * 60 * 1000;
  const istTime = new Date(now.getTime() + utcOffset + istOffset);
  return istTime.toISOString().slice(0, 10);
};
