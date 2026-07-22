/** Tiny, allocation-free type guards shared across the library. @internal */
import type { JsonArray, JsonObject, JsonValue } from '../types.js';

export function isObject(v: unknown): v is JsonObject {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function isArray(v: unknown): v is JsonArray {
  return Array.isArray(v);
}

export function isContainer(v: unknown): v is JsonObject | JsonArray {
  return typeof v === 'object' && v !== null;
}

/** Keys that must never be assigned through the prototype chain. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Assign a key as an own data property, defusing prototype pollution. */
export function safeAssign(target: JsonObject, key: string, value: JsonValue): void {
  if (UNSAFE_KEYS.has(key)) {
    Object.defineProperty(target, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  } else {
    target[key] = value;
  }
}

export function typeOf(v: JsonValue): 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null' {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  const t = typeof v;
  if (t === 'bigint') return 'number';
  return t as 'object' | 'string' | 'number' | 'boolean';
}
