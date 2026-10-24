-- CreateTable
CREATE TABLE `income` (
    `id` CHAR(36) NOT NULL,
    `userId` CHAR(36) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `description` VARCHAR(160) NULL,
    `date` DATE NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `income_userId_date_idx`(`userId`, `date` DESC),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `income` ADD CONSTRAINT `income_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Montos estrictamente positivos.
ALTER TABLE `income` ADD CONSTRAINT `income_amount_positive` CHECK (`amount` > 0);

-- Descripción opcional de hasta 160 caracteres.
ALTER TABLE `income` ADD CONSTRAINT `income_description_length`
    CHECK (`description` IS NULL OR CHAR_LENGTH(TRIM(`description`)) BETWEEN 1 AND 160);
