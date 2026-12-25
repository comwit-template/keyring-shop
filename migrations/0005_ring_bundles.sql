DROP INDEX `cart_items_sku_uq`;--> statement-breakpoint
ALTER TABLE `cart_items` ADD `ring` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `cart_items_line_uq` ON `cart_items` (`cart_id`,`sku_id`,`ring`);--> statement-breakpoint
ALTER TABLE `order_items` ADD `ring` text DEFAULT '' NOT NULL;