# Item Types

Reference for the 7 built-in (system) item types in DevStash: what each one is for, how it's stored and how it's displayed.

Sources: `context/project-overview.md`, `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/item-type-icons.ts`, `src/lib/db/items.ts` and the dashboard components that render types. (`src/lib/constants.tsx`, listed in the research prompt, doesn't exist; the icon map lives in `src/lib/item-type-icons.ts`.)

## At a glance

| # | Name (`ItemType.name`) | Sidebar label | Icon (Lucide) | Color | Content type | Main field(s) | Pro only |
| - | ---------------------- | ------------- | ------------- | --------- | ------------ | ---------------------------------- | -------- |
| 1 | `snippet` | Snippets | `Code` | `#3b82f6` blue | `TEXT` | `content`, `language` | No |
| 2 | `prompt` | Prompts | `Sparkles` | `#8b5cf6` purple | `TEXT` | `content` | No |
| 3 | `command` | Commands | `Terminal` | `#f97316` orange | `TEXT` | `content`, `language` | No |
| 4 | `note` | Notes | `StickyNote` | `#fde047` yellow | `TEXT` | `content` (Markdown) | No |
| 5 | `file` | Files | `File` | `#6b7280` gray | `FILE` | `fileUrl`, `fileName`, `fileSize` | Yes |
| 6 | `image` | Images | `Image` | `#ec4899` pink | `FILE` | `fileUrl`, `fileName`, `fileSize` | See [note](#open-issues) |
| 7 | `link` | Links | `Link` | `#10b981` green | `URL` | `url` | No |

The order above is the display order. System types have no sort column, so `SYSTEM_TYPE_ORDER` in `src/lib/db/items.ts` fixes it. The sidebar label comes from `formatTypeName` (`src/lib/dashboard.ts`), which capitalizes the name and adds an "s".

## Per type

### Snippet

- **Purpose:** reusable code, such as hooks, utilities, config files and Dockerfiles.
- **Fields:** `content` holds the code. `language` drives syntax highlighting (seed values: `typescript`, `dockerfile`).
- **Seed examples:** "useDebounce & useLocalStorage hooks", "Next.js multi-stage Dockerfile".

### Prompt

- **Purpose:** AI prompts and prompt templates, often with `{{placeholders}}`.
- **Fields:** `content` holds the prompt text. `language` isn't set in the seed.
- **Planned:** the Pro "Prompt Optimization" AI feature targets this type.
- **Seed examples:** "Code review", "Generate documentation", "Refactoring assistant".

### Command

- **Purpose:** shell commands and one-liners (git, docker, npm, deploys).
- **Fields:** `content` holds the command, usually one line. `language` is `bash` on every seeded command.
- **Seed examples:** "Undo last commit, keep changes" (`git reset --soft HEAD~1`), "Kill process on a port".

### Note

- **Purpose:** free-form Markdown notes, such as notes on a library's quirks or course notes.
- **Fields:** `content` holds Markdown. `language` isn't needed.
- **Seed examples:** none. The seed has no notes.

### File

- **Purpose:** uploaded documents and templates, such as `CLAUDE.md` or a boilerplate config.
- **Fields:** `fileUrl` (Cloudflare R2 key or URL), `fileName`, `fileSize` (bytes). `content` stays empty.
- **Plan:** Pro only (File uploads are ❌ on Free). Uploads use presigned R2 PUT URLs (see the File Upload Flow in the project overview). Not built yet.
- **Seed examples:** none.

### Image

- **Purpose:** screenshots and diagrams, such as an architecture diagram.
- **Fields:** same as File: `fileUrl`, `fileName`, `fileSize`.
- **Plan:** the monetization table lists image uploads as ✅ on Free, but the sidebar shows a Pro badge (see [Open issues](#open-issues)). Not built yet.
- **Seed examples:** none.

### Link

- **Purpose:** bookmarks to docs, tools and references.
- **Fields:** `url` holds the address. `content` stays empty.
- **Naming:** the project overview calls this type "URL", but the database, seed and routes use `link`. The content type enum value is still `URL`.
- **Seed examples:** "Docker documentation", "shadcn/ui", "Lucide icons".

## Content type classification

`Item.contentType` is a Prisma enum with 3 values. It decides which fields an item uses:

| `ContentType` | Types | Fields used | Fields left empty |
| ------------- | ---------------------------------- | ---------------------------------- | ---------------------------------------- |
| `TEXT` | snippet, prompt, command, note | `content`, optionally `language` | `fileUrl`, `fileName`, `fileSize`, `url` |
| `FILE` | file, image | `fileUrl`, `fileName`, `fileSize` | `content`, `url`, `language` |
| `URL` | link | `url` | `content`, `fileUrl`, `fileName`, `fileSize`, `language` |

Things to know when building Items CRUD:

- **`contentType` is stored on the item, not the type.** `ItemType` has no content type column, so the mapping above lives only in comments and in code. The seed derives it with `item.url ? URL : TEXT` and never produces `FILE`.
- **Nothing enforces the field rules.** All content fields are nullable, and there are no check constraints. A `TEXT` item with no `content` or a `link` item with `contentType: TEXT` would be accepted. Validation (Zod) has to enforce this.
- **Custom types (Pro, planned)** will also need a content type. Since `ItemType` doesn't store one, the item's `contentType` is the only place it's recorded.

## Shared properties

Every item, whatever its type, has these `Item` fields:

| Field | Purpose |
| ---------------------------- | -------------------------------------------------- |
| `id` | cuid |
| `title` | Required |
| `description` | Optional short summary, shown under the title on cards |
| `contentType` | `TEXT`, `FILE` or `URL` (see above) |
| `isFavorite`, `isPinned` | Flags for favorites and the dashboard's pinned section |
| `lastUsedAt` | Powers "Recently used" (not used by the UI yet) |
| `userId` | Owner; cascades on user delete |
| `typeId` | The `ItemType`; no cascade, so a type with items can't be deleted |
| `collections` | Many-to-many through `ItemCollection` |
| `tags` | Many-to-many through `ItemTag` |
| `createdAt`, `updatedAt` | Timestamps; the dashboard sorts and shows `createdAt` |

Every `ItemType` row has `name`, `icon` (Lucide icon name as a string), `color` (hex), `isSystem` and `userId`. System types have `isSystem: true` and `userId: null`, are shared by all users, and can't be edited. Custom types (Pro, planned) will have a `userId`.

The `@@unique([userId, name])` index doesn't stop duplicate system types, because Postgres treats each `NULL` `userId` as distinct. The seed works around this with `findFirst` plus `update`/`create` instead of `upsert`.

## Display

How types appear in the UI today:

- **Icon lookup:** `getItemTypeIcon(icon)` in `src/lib/item-type-icons.ts` maps the stored Lucide name to the component. It only knows the 7 system icons; any other or missing name falls back to `File`. Custom types will need this map extended (or a dynamic lookup).
- **Color:** applied inline (`style`) because it's data-driven. Used for icon color and a 2px left border accent.
- **Item rows** (`ItemRow`, dashboard pinned and recent lists): type icon in a muted square tinted with the type color, left border in the type color, title with pin/star markers, description, tags and the created date. The row looks the same for every type; there is no content preview, code block or link/image rendering yet.
- **Collection cards** (`CollectionCard`): left border uses the color of the collection's most-used type, followed by one icon per type the collection contains.
- **Sidebar** (`Sidebar`): one link per type to `/items/<name>` (e.g. `/items/snippet`) with the icon in the type color, the plural label, a "PRO" outline badge for `file` and `image` (`PRO_TYPE_NAMES`) and the user's item count. The `/items/[type]` route doesn't exist yet.
- **Profile** (`UsageStats`): "Items by type" list with icon, plural label and count.

Display differences still to build, from the project overview:

| Content type | Planned display |
| ------------ | ---------------------------------------------------------------------- |
| `TEXT` | Syntax highlighting (e.g. Shiki) using `language` for snippets and commands; Markdown rendering/editor for notes |
| `FILE` | Image previews for images; file name and size for files |
| `URL` | Clickable link, probably with the domain shown |

## Open issues

1. **Image tier mismatch.** The monetization table says image uploads are available on Free, but `PRO_TYPE_NAMES` in `Sidebar.tsx` marks `image` as Pro. One of them needs to change.
2. **"URL" vs "link".** The overview's type table says "URL"; the code uses `link`. The overview could be updated to match.
3. **Order differs.** The overview lists Note before Command; the code shows Command before Note.
4. **No seed data** for notes, files or images, so those display paths can't be checked against real rows yet.
5. **Type to content type mapping isn't stored.** Consider a constant (e.g. `CONTENT_TYPE_BY_ITEM_TYPE`) or a `contentType` column on `ItemType` before Items CRUD and custom types.
