# Item CRUD Architecture

> **Historical:** this is the original design, written before item CRUD was built. The finished code differs (for example, `ItemFormDialog`, `ItemList`, `viewers/` and `ITEM_TYPE_CONFIG` were never created, and the drawer loads items from `GET /api/items/[id]`). For how it works now, see `docs/item-types.md` and the code in `src/components/items/`, `src/actions/items.ts` and `src/lib/db/`.

A design for creating, reading, updating and deleting items of all 7 system types, using one dynamic route, one action file and shared components that change their behavior based on the type.

Sources: `context/project-overview.md`, `docs/item-types.md`, `prisma/schema.prisma`, the existing code in `src/` and the Next.js 16 docs in `node_modules/next/dist/docs/`. (`docs/content-types.md` and `src/lib/constants.tsx`, listed in the research prompt, don't exist. `docs/item-types.md` and `src/lib/item-type-icons.ts` cover the same ground.)

## Principles

1. **Actions don't know about types.** `src/actions/items.ts` validates by **content type** (`TEXT`, `FILE`, `URL`), not by item type. Adding a type (or custom types later) shouldn't touch the actions.
2. **Queries live in `src/lib/db/items.ts`** and are called directly from server components, as the dashboard does today. Client components never fetch; they call actions.
3. **One route, `/items/[type]`**, serves every type. The type comes from the URL and is checked against the database.
4. **Type-specific behavior lives in components.** A small config map says which editor and viewer each type uses; the components pick from it.

## File structure

New files are marked ➕; changed files are marked ✏️.

```
src/
├── actions/
│   └── items.ts                  ➕ createItem, updateItem, deleteItem
├── app/
│   └── items/
│       ├── layout.tsx            ➕ auth check + DashboardShell (same as profile/layout.tsx)
│       └── [type]/
│           └── page.tsx          ➕ list for one type; ?item=<id> opens the drawer
├── components/
│   ├── dashboard/
│   │   └── TopBar.tsx            ✏️ "New Item" opens ItemFormDialog
│   └── items/
│       ├── ItemTypeHeader.tsx    ➕ icon, plural name, count, "New <type>" button
│       ├── ItemList.tsx          ➕ list of ItemRow, or EmptyState
│       ├── ItemDrawer.tsx        ➕ client: Sheet showing one item, edit/delete buttons
│       ├── ItemContent.tsx       ➕ picks the viewer for the type
│       ├── viewers/              ➕ CodeView, TextView, MarkdownView, LinkView, FileView
│       ├── ItemFormDialog.tsx    ➕ client: create/edit dialog using useActionState
│       ├── ItemForm.tsx          ➕ client: shared fields + ItemContentFields
│       ├── ItemContentFields.tsx ➕ client: picks the content inputs for the type
│       ├── fields/               ➕ CodeField, TextareaField, MarkdownField, UrlField, FileField
│       └── DeleteItemDialog.tsx  ➕ client: AlertDialog that calls deleteItem
├── lib/
│   ├── db/
│   │   └── items.ts              ✏️ add getItemTypeByName, getItemsByType, getItemDetail
│   ├── item-types.ts             ➕ ITEM_TYPE_CONFIG (contentType, editor, viewer, Pro flag)
│   └── validations/
│       └── items.ts              ➕ Zod schemas (discriminated union on contentType)
├── proxy.ts                      ✏️ add "/items/:path*" to the matcher
└── types/
    └── items.ts                  ✏️ add ItemDetail, ItemFormValues
```

`ItemRow` stays in `components/dashboard/` and is reused by `ItemList`. It can move to `components/items/` later if it grows; that move isn't part of this work.

## Routing: `/items/[type]`

The sidebar already links to `/items/<name>` using the singular type name (`/items/snippet`, `/items/link`).

### `src/app/items/layout.tsx`

The same as `profile/layout.tsx`: `await connection()`, `getCurrentUser()`, redirect to sign-in on `null`, `getSidebarData(user)`, render `DashboardShell`. Add `/items/:path*` to the proxy matcher too.

> A shared route group (e.g. `(app)/` holding `dashboard`, `profile`, `items` and `collections` under one layout) would remove this repeated layout. That's a refactor of existing routes, so ask before doing it.

### `src/app/items/[type]/page.tsx`

In Next.js 16, `params` and `searchParams` are Promises. Use the generated `PageProps` helper, as the layouts already use `LayoutProps`:

```tsx
export default async function ItemsByTypePage({ params, searchParams }: PageProps<"/items/[type]">) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect(SIGN_IN_PATH);

  const { type: typeName } = await params;
  const { item: itemId } = await searchParams;

  const type = await getItemTypeByName(user.id, typeName);
  if (!type) notFound();

  const [items, selected] = await Promise.all([
    getItemsByType(user.id, type.id),
    typeof itemId === "string" ? getItemDetail(user.id, itemId) : null,
  ]);
  // Render ItemTypeHeader, ItemList and, when selected is set, ItemDrawer.
}
```

Request flow:

```
/items/snippet?item=abc
  → proxy: signed in?                     no → /sign-in?callbackUrl=…
  → layout: getCurrentUser(), sidebar data
  → page: getItemTypeByName("snippet")    unknown → notFound() (404)
          getItemsByType(user, type)
          getItemDetail(user, "abc")      not the user's → null (no drawer)
  → render list + drawer
```

Rules:

- **Unknown types return 404.** `getItemTypeByName` matches system types (`isSystem: true`) and, later, the user's own custom types. It never matches another user's custom type.
- **Names are lowercase.** `/items/Snippet` is a 404, which matches how the sidebar builds links.
- **The open item is in the URL (`?item=<id>`).** The page loads it on the server and passes it to `ItemDrawer`, so a client component never fetches data and a drawer link can be shared or bookmarked. Closing the drawer does `router.replace` without the parameter. The drawer screenshot (`context/screenshots/dashboard-ui-drawer.png`) uses this pattern.
- **An item whose type doesn't match the URL** (e.g. `/items/link?item=<snippet id>`) still opens: the drawer shows the item's real type. Linking from the dashboard's `ItemRow` can always use the item's own type.
- **No separate `/items/[type]/[id]` route** for now. The project overview mentions a full-screen editor; if it's needed, it can be added later without changing the actions or queries.

## Queries: `src/lib/db/items.ts`

Add to the existing file, which already has `getPinnedItems`, `getRecentItems`, `getItemStats` and `getSystemItemTypes`. Every query takes `userId` and filters by it.

| Function | Returns | Notes |
| -------- | ------- | ----- |
| `getItemTypeByName(userId, name)` | `DashboardItemType \| null` | `where: { name, OR: [{ isSystem: true }, { userId }] }`. Uses `findFirst`, since the `@@unique([userId, name])` index can't match `NULL` user ids. |
| `getItemsByType(userId, typeId, limit?)` | `DashboardItem[]` | Reuses `DASHBOARD_ITEM_SELECT` and `toDashboardItem`. Order: pinned first, then `createdAt` desc. The `Item(userId, typeId)` index covers the filter. |
| `getItemDetail(userId, id)` | `ItemDetail \| null` | `findFirst({ where: { id, userId } })` so another user's item returns `null`. Selects the content fields (`content`, `language`, `url`, `fileUrl`, `fileName`, `fileSize`), `contentType`, `updatedAt`, tags and collection names. |

`ItemDetail` goes in `src/types/items.ts` and extends `DashboardItem` with those fields.

Paging isn't needed yet (Free users are capped at 50 items). Add a cursor to `getItemsByType` when the Pro limit goes away.

## Mutations: `src/actions/items.ts`

One `"use server"` file with three actions. They follow `src/actions/profile.ts`: get the user from `auth()`, validate with Zod, `try/catch` around Prisma, and return `ActionResult` (`{ success, data, error }`).

| Action | Input | Result |
| ------ | ----- | ------ |
| `createItem(prevState, formData)` | `typeId`, title, description, tags, content fields | `ActionResult<{ id: string; typeName: string }>` |
| `updateItem(prevState, formData)` | `id` + the same fields (type can't change) | `ActionResult<{ id: string }>` |
| `deleteItem(id)` | item id | `ActionResult` |

Steps inside `createItem` (the others are subsets):

1. **Auth.** No user → the "session has ended" error used in `profile.ts`.
2. **Load the type.** Look up `typeId` with the same system-or-owned filter as `getItemTypeByName`. Not found → error.
3. **Content type.** Taken from `ITEM_TYPE_CONFIG[type.name].contentType`, never from the form. (Custom types will need a stored value; see [Open questions](#open-questions).)
4. **Validate.** `ITEM_INPUT_SCHEMA` (below) with the server-chosen `contentType`. Return the first issue's message, as `changePassword` does.
5. **Plan checks.** `FILE` items are rejected until uploads exist (and need Pro for `file`). The Free item limit (50) also goes here when "Free tier limits" is built.
6. **Write.** `prisma.item.create` with `userId`, `typeId`, `contentType`, only the fields for that content type (the others are `null`), and tags via `connectOrCreate` on `Tag(userId, name)`.
7. **Refresh.** Call `refresh()` from `next/cache` so the current page, sidebar counts and dashboard update. Every page uses `connection()` and no data is cached, so there are no tags or paths to invalidate. If `"use cache"` is added later, switch to `updateTag`.

`updateItem` and `deleteItem` find the item with `{ id, userId }` first and return "Item not found" when it's missing, so one user can't change another user's item by guessing ids. `updateItem` replaces the tag list (`deleteMany` + `connectOrCreate` in a transaction). Deleting an item cascades its `ItemCollection` and `ItemTag` rows; tags left with no items stay (cleaning them up is out of scope).

Favorite and pin toggles, `lastUsedAt` updates and collection membership are separate roadmap items. When built, they belong in the same file.

### Validation: `src/lib/validations/items.ts`

One schema, discriminated on content type, so the rules are per content type rather than per item type:

```ts
const ITEM_BASE = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(500).optional(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10),
});

export const ITEM_INPUT_SCHEMA = z.discriminatedUnion("contentType", [
  ITEM_BASE.extend({
    contentType: z.literal("TEXT"),
    content: z.string().min(1, "Content is required"),
    language: z.string().max(40).optional(),
  }),
  ITEM_BASE.extend({
    contentType: z.literal("URL"),
    url: z.url("Enter a valid URL"),
  }),
  ITEM_BASE.extend({
    contentType: z.literal("FILE"),
    fileUrl: z.string(),
    fileName: z.string(),
    fileSize: z.number().int().positive(),
  }),
]);
```

The client form reuses this schema for inline errors, as `RegisterForm` does with the auth schemas. The limits shown are suggestions. Restrict `url` to `http`/`https` so `javascript:` links can't be saved and rendered.

## Where type-specific logic lives

`src/lib/item-types.ts` holds one config map. It is data only; the components decide what to do with it:

```ts
export const ITEM_TYPE_CONFIG = {
  snippet: { contentType: "TEXT", editor: "code",     viewer: "code",     pro: false },
  prompt:  { contentType: "TEXT", editor: "textarea", viewer: "text",     pro: false },
  command: { contentType: "TEXT", editor: "code",     viewer: "code",     pro: false },
  note:    { contentType: "TEXT", editor: "markdown", viewer: "markdown", pro: false },
  file:    { contentType: "FILE", editor: "file",     viewer: "file",     pro: true  },
  image:   { contentType: "FILE", editor: "file",     viewer: "image",    pro: false },
  link:    { contentType: "URL",  editor: "url",      viewer: "link",     pro: false },
} as const satisfies Record<string, ItemTypeConfig>;
```

| Layer | Knows about | Doesn't know about |
| ----- | ----------- | ------------------ |
| `actions/items.ts` | `contentType` only (from the config) | editors, viewers, languages |
| `lib/db/items.ts` | type ids and names | anything type-specific |
| `lib/validations/items.ts` | the 3 content types | the 7 item types |
| `ItemContentFields`, `ItemContent` | `editor` / `viewer` from the config | Prisma |

The sidebar's `PRO_TYPE_NAMES` set can then read `pro` from the config instead. The image entry follows the pricing table (images on Free); the sidebar currently marks images as Pro, which needs a decision (see `docs/item-types.md`). An unknown name (a future custom type) falls back to its stored content type: `TEXT` → textarea/text, `URL` → url/link, `FILE` → file/file.

## Component responsibilities

### Server components

| Component | Responsibility |
| --------- | -------------- |
| `items/[type]/page.tsx` | Reads params, checks the type, loads the list and the selected item, composes the page. |
| `ItemTypeHeader` | Type icon (`getItemTypeIcon`) in the type color, plural name (`formatTypeName`), item count, "New <type>" button that opens `ItemFormDialog` with the type preset. |
| `ItemList` | Renders `ItemRow` for each item, each linking to `?item=<id>`, or `EmptyState` ("No snippets yet"). |
| `ItemContent` | Picks a viewer from `ITEM_TYPE_CONFIG[type].viewer` and passes it the item. Can render on the server inside the drawer (passed as `children`) so highlighting libraries stay out of the client bundle. |
| `viewers/*` | `CodeView` (syntax highlighting using `language`), `TextView` (pre-wrapped text, for prompts), `MarkdownView` (notes), `LinkView` (link with domain, `rel="noopener noreferrer"`), `FileView` / image preview (once uploads exist). |

### Client components

| Component | Responsibility |
| --------- | -------------- |
| `ItemDrawer` | `Sheet` that opens when `?item` is set. Shows title, type, tags, dates and the `ItemContent` passed in, plus Copy (TEXT and URL items), Edit and Delete. Closing removes `?item` with `router.replace`. |
| `ItemFormDialog` | `Dialog` for create and edit. Holds `useActionState` with `createItem` or `updateItem`. On success, closes and, after create, navigates to `/items/<typeName>?item=<id>`. Shows the action's error message. |
| `ItemForm` | Shared fields: type picker (create only; hidden when the type is preset), title, description, tags. Renders `ItemContentFields`. Client-side Zod check before submit. |
| `ItemContentFields` | Picks inputs from `ITEM_TYPE_CONFIG[type].editor`. Emits the field names the action expects (`content`, `language`, `url`, …). |
| `fields/*` | `CodeField` (monospace textarea + language select), `TextareaField`, `MarkdownField` (textarea first; a preview tab can come later), `UrlField`, `FileField` (disabled with a "coming soon"/Pro notice until R2 uploads exist). |
| `DeleteItemDialog` | `AlertDialog` confirming the delete, then calls `deleteItem` and removes `?item`. Same pattern as `DeleteAccountDialog`. |
| `TopBar` ✏️ | "New Item" opens `ItemFormDialog` with no type preset. On `/items/[type]` it can preset the current type from `useParams`. |

Errors are shown inline in the dialogs. The coding standards call for toasts, but no toast library is installed yet; the auth and profile forms also show errors inline.

## Build order

1. `lib/item-types.ts`, `lib/validations/items.ts`, the new queries and types.
2. `items/layout.tsx`, `items/[type]/page.tsx`, `ItemTypeHeader`, `ItemList` and the proxy matcher (read-only list).
3. `ItemDrawer`, `ItemContent` and the text/link viewers (read one item).
4. `actions/items.ts` with `createItem`, then `ItemFormDialog`, `ItemForm`, `ItemContentFields` and the TopBar button.
5. `updateItem` (same dialog in edit mode), then `deleteItem` and `DeleteItemDialog`.
6. Code highlighting and Markdown rendering, after choosing libraries.
7. File and image items, with the R2 upload feature.

## Open questions

1. **Content type for custom types.** `ItemType` has no `contentType` column. The config map covers the 7 system types; Pro custom types will need a column (a migration) so actions can validate them.
2. **Image tier.** Free or Pro? The pricing table and the sidebar badge disagree.
3. **Highlighting and Markdown libraries.** The overview suggests Shiki; nothing is installed. Choose before step 6.
4. **Shared layout.** Keep a separate `items/layout.tsx`, or move the app routes into a route group?
5. **Drawer vs. full-screen editor.** This design uses a drawer for viewing and a dialog for editing. Long notes and snippets might need a full-screen editor later.
6. **Language list.** Free text or a fixed list for `language`? A fixed list makes highlighting predictable.
