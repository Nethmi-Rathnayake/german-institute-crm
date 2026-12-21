/**
 * Capitalizes the first letter of each word for display, so that "nethmi perera"
 * reads "Nethmi Perera". The other letters stay as entered, as in "McDonald".
 */
export const capitalizeName = (name: string) =>
  name.replace(/(^|[\s-])(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
