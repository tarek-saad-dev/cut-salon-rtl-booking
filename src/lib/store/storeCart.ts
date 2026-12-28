"use client";
/**
 * The cart lives on the device until checkout (phase 3). It keeps only variant ids and quantities:
 * prices and stock are always read again from the cashier, never trusted from here.
 */
export type CartLine = { variantId: number; qty: number; slug: string };
const KEY = "cut-store-cart-v1";

export function readCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((l): l is CartLine => !!l && Number.isInteger((l as CartLine).variantId) && Number.isInteger((l as CartLine).qty)
      && (l as CartLine).qty > 0 && typeof (l as CartLine).slug === "string").slice(0, 20);
  } catch { return []; }
}

export function writeCart(lines: CartLine[]) {
  window.localStorage.setItem(KEY, JSON.stringify(lines.slice(0, 20)));
  window.dispatchEvent(new Event("cut-store-cart"));
}

export function addToCart(line: CartLine, max: number): CartLine[] {
  const lines = readCart();
  const at = lines.findIndex((l) => l.variantId === line.variantId);
  if (at >= 0) lines[at] = { ...lines[at], qty: Math.min(max, lines[at].qty + line.qty) };
  else lines.push({ ...line, qty: Math.min(max, line.qty) });
  writeCart(lines);
  return lines;
}

export const cartCount = (lines: CartLine[]) => lines.reduce((s, l) => s + l.qty, 0);
