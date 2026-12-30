// Only offline tooling and tests need every picture at once.
import {noah as preview} from "./noahArt.ts";
import {collections as books} from "./colorBook.ts";
export * from "./colorBook.ts";

async function load(book) {
  const pictures=await Promise.all(book.pictures.map(card=>card.load()));
  return {...book,pictures,cover:pictures[book.pictures.indexOf(book.cover)]};
}

export const collections=await Promise.all(books.map(load));
export const noah=await load(preview);
