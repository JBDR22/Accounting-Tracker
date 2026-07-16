-- CreateTable
CREATE TABLE `purchase_requests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `prNumber` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `division` VARCHAR(191) NOT NULL,
    `office` VARCHAR(191) NOT NULL,
    `requestor` VARCHAR(191) NOT NULL,
    `supplier` VARCHAR(191) NOT NULL,
    `purpose` TEXT NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Draft',
    `controlNumber` VARCHAR(191) NULL,
    `saiNumber` VARCHAR(191) NULL,
    `saiDate` DATE NULL,
    `requestorDesignation` VARCHAR(191) NULL,
    `requestorDate` DATE NULL,
    `approvedBy` VARCHAR(191) NULL,
    `approvedByDesignation` VARCHAR(191) NULL,
    `approvedByDate` DATE NULL,
    `createdById` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `purchase_requests_prNumber_key`(`prNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pr_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `purchaseRequestId` INTEGER NOT NULL,
    `stockNo` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitCost` DECIMAL(12, 2) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `purchase_requests` ADD CONSTRAINT `purchase_requests_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pr_items` ADD CONSTRAINT `pr_items_purchaseRequestId_fkey` FOREIGN KEY (`purchaseRequestId`) REFERENCES `purchase_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
