"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { BookId, Sportsbook } from "@/data/types";

const Sportsbooks = createContext<readonly Sportsbook[]>([]);

/** Hands the league's sportsbooks to every book badge below it. A shell loads them once. */
export function SportsbooksProvider({ books, children }: { books: readonly Sportsbook[]; children: ReactNode }) {
  return <Sportsbooks.Provider value={books}>{children}</Sportsbooks.Provider>;
}

/** The book behind a code, or null when there is no code or no provider knows it. */
export function useSportsbook(id: BookId | null): Sportsbook | null {
  const books = useContext(Sportsbooks);
  return id ? (books.find((book) => book.id === id) ?? null) : null;
}
