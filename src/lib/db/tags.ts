// Links an item to each named tag, creating the user's tag when it doesn't exist yet.
export function toTagLinks(userId: string, tags: string[]) {
  return tags.map((name) => ({
    tag: {
      connectOrCreate: {
        where: { userId_name: { userId, name } },
        create: { userId, name },
      },
    },
  }));
}

// Flattens an item's tag links (as selected with `tags: { select: { tag: { select: { name } } } }`).
export function toTagNames(tags: { tag: { name: string } }[]): string[] {
  return tags.map(({ tag }) => tag.name);
}
