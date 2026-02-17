import { useSearchParams } from 'react-router-dom';
import { useCallback, useMemo } from 'react';

/**
 * Custom hook to persist state in URL search params.
 * Keeps state across page refreshes.
 *
 * @param {string} key - URL param key
 * @param {*} defaultValue - fallback when param is absent
 * @param {object} opts
 * @param {'string'|'date'|'number'|'json'} opts.type - how to serialize/deserialize
 * @returns {[value, setter]}
 */
export default function useUrlState(key, defaultValue, { type = 'string' } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const value = useMemo(() => {
    const raw = searchParams.get(key);
    if (raw === null || raw === undefined) return defaultValue;

    switch (type) {
      case 'date': {
        const d = new Date(raw);
        return isNaN(d.getTime()) ? defaultValue : d;
      }
      case 'number': {
        const n = Number(raw);
        return isNaN(n) ? defaultValue : n;
      }
      case 'json':
        try { return JSON.parse(raw); } catch { return defaultValue; }
      default:
        return raw;
    }
  }, [searchParams, key, type]); // defaultValue intentionally omitted – stable ref

  const setValue = useCallback(
    (next) => {
      setSearchParams((prev) => {
        const updated = new URLSearchParams(prev);

        // Support functional updates like setState(prev => ...)
        const resolved = typeof next === 'function' ? next(deserialize(prev.get(key), defaultValue, type)) : next;

        if (resolved === null || resolved === undefined || resolved === defaultValue) {
          updated.delete(key);
        } else {
          updated.set(key, serialize(resolved, type));
        }
        return updated;
      }, { replace: true }); // replace so browser back doesn't go through every param change
    },
    [key, defaultValue, type, setSearchParams]
  );

  return [value, setValue];
}

function serialize(val, type) {
  switch (type) {
    case 'date':
      // Store as yyyy-MM-dd
      if (val instanceof Date) {
        const y = val.getFullYear();
        const m = String(val.getMonth() + 1).padStart(2, '0');
        const d = String(val.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      return String(val);
    case 'json':
      return JSON.stringify(val);
    default:
      return String(val);
  }
}

function deserialize(raw, defaultValue, type) {
  if (raw === null || raw === undefined) return defaultValue;
  switch (type) {
    case 'date': {
      const d = new Date(raw);
      return isNaN(d.getTime()) ? defaultValue : d;
    }
    case 'number': {
      const n = Number(raw);
      return isNaN(n) ? defaultValue : n;
    }
    case 'json':
      try { return JSON.parse(raw); } catch { return defaultValue; }
    default:
      return raw;
  }
}
