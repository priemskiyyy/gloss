/** What the header `cookie` holds under a name. */
export const readCookie = (cookies: string, name: string) => {
  for (const cookie of cookies.split("; ")) {
    if (cookie.startsWith(`${name}=`)) {
      return cookie.slice(name.length + 1);
    }
  }

  return null;
};
