import { relations } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  theme: text('theme').notNull().default('system'),
  createdAt: createdAt(),
}, t => [uniqueIndex('users_email_idx').on(t.email)])

/** Projets (« Maison », « Appart Lyon »…) : chacun regroupe plusieurs listes. */
export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  icon: text('icon').notNull().default('maison'),
  position: integer('position').notNull().default(0),
  createdAt: createdAt(),
}, t => [index('projects_user_idx').on(t.userId)])

/** Listes / tableaux : une pièce (Salon, Cuisine…) ou un thème libre, dans un projet. */
export const boards = pgTable('boards', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  /** Supprimer un projet supprime ses listes (les produits, eux, sont conservés). */
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  icon: text('icon').notNull().default('autre'),
  position: integer('position').notNull().default(0),
  createdAt: createdAt(),
}, t => [index('boards_user_idx').on(t.userId), index('boards_project_idx').on(t.projectId)])

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  /** Page du produit chez le marchand. */
  url: text('url'),
  /** Identifiant de la photo : fichiers `<image>.webp` et `<image>-thumb.webp` dans UPLOAD_DIR. */
  image: text('image'),
  /** Largeur / hauteur de la photo : réserve la place dans la grille avant chargement. */
  imageRatio: real('image_ratio'),
  /**
   * Photo du site marchand, affichée telle quelle quand le serveur n'a pas pu
   * la télécharger (site qui bloque). Ignorée dès qu'une photo locale existe.
   */
  remoteImage: text('remote_image'),
  brand: text('brand'),
  /** Nom du site marchand (« IKEA », « maisonsdumonde.com »…). */
  merchant: text('merchant'),
  /** Prix actuel, en centimes. */
  price: integer('price'),
  /** Prix barré quand une promotion est détectée, en centimes. */
  originalPrice: integer('original_price'),
  currency: text('currency').notNull().default('EUR'),
  dimensions: text('dimensions'),
  availability: text('availability').notNull().default('unknown'),
  color: text('color'),
  notes: text('notes'),
  quantity: integer('quantity').notNull().default(1),
  purchased: boolean('purchased').notNull().default(false),
  /** Dernière lecture de la page marchande (prix, stock). */
  checkedAt: timestamp('checked_at', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('products_user_idx').on(t.userId, t.createdAt)])

export const productBoards = pgTable('product_boards', {
  productId: integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  boardId: integer('board_id').notNull().references(() => boards.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, t => [primaryKey({ columns: [t.productId, t.boardId] }), index('product_boards_board_idx').on(t.boardId)])

/**
 * Code d'accès personnel du Raccourci iPhone (un par compte). Seule son
 * empreinte SHA-256 est gardée : le code n'est montré qu'à sa création.
 */
export const apiTokens = pgTable('api_tokens', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull(),
  createdAt: createdAt(),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
}, t => [uniqueIndex('api_tokens_hash_idx').on(t.tokenHash)])

/** Historique des prix relevés (à l'ajout, puis à chaque actualisation). */
export const priceChecks = pgTable('price_checks', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  price: integer('price'),
  originalPrice: integer('original_price'),
  availability: text('availability').notNull().default('unknown'),
  createdAt: createdAt(),
}, t => [index('price_checks_product_idx').on(t.productId, t.createdAt)])

export const productsRelations = relations(products, ({ many }) => ({
  productBoards: many(productBoards),
  priceChecks: many(priceChecks),
}))

export const projectsRelations = relations(projects, ({ many }) => ({
  boards: many(boards),
}))

export const boardsRelations = relations(boards, ({ one, many }) => ({
  project: one(projects, { fields: [boards.projectId], references: [projects.id] }),
  productBoards: many(productBoards),
}))

export const productBoardsRelations = relations(productBoards, ({ one }) => ({
  product: one(products, { fields: [productBoards.productId], references: [products.id] }),
  board: one(boards, { fields: [productBoards.boardId], references: [boards.id] }),
}))

export const priceChecksRelations = relations(priceChecks, ({ one }) => ({
  product: one(products, { fields: [priceChecks.productId], references: [products.id] }),
}))
