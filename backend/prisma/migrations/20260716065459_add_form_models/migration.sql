-- CreateTable
CREATE TABLE `requisition_issue_slips` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `purchaseRequestId` INTEGER NOT NULL,
    `risNumber` VARCHAR(191) NOT NULL,
    `requestedBy` VARCHAR(191) NULL,
    `requestedDate` DATE NULL,
    `approvedBy` VARCHAR(191) NULL,
    `approvedDate` DATE NULL,
    `issuedBy` VARCHAR(191) NULL,
    `issuedDate` DATE NULL,
    `receivedBy` VARCHAR(191) NULL,
    `receivedDate` DATE NULL,
    `entityName` VARCHAR(191) NULL,
    `fundCluster` VARCHAR(191) NULL,
    `responsibilityCenterCode` VARCHAR(191) NULL,
    `requestedDesignation` VARCHAR(191) NULL,
    `approvedDesignation` VARCHAR(191) NULL,
    `issuedDesignation` VARCHAR(191) NULL,
    `receivedDesignation` VARCHAR(191) NULL,

    UNIQUE INDEX `requisition_issue_slips_purchaseRequestId_key`(`purchaseRequestId`),
    UNIQUE INDEX `requisition_issue_slips_risNumber_key`(`risNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ris_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `prItemId` INTEGER NOT NULL,
    `stockAvailableYes` BOOLEAN NOT NULL DEFAULT false,
    `stockAvailableNo` BOOLEAN NOT NULL DEFAULT false,
    `issueQty` INTEGER NOT NULL DEFAULT 0,
    `remarks` TEXT NULL,

    UNIQUE INDEX `ris_items_prItemId_key`(`prItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `petty_cash_vouchers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `purchaseRequestId` INTEGER NOT NULL,
    `controlNumber` VARCHAR(191) NOT NULL,
    `payee` VARCHAR(191) NULL,
    `particulars` TEXT NULL,
    `amount` DECIMAL(12, 2) NULL,
    `date` DATE NULL,
    `explanation` TEXT NULL,
    `supportingDocuments` TEXT NULL,
    `paymentInformation` TEXT NULL,
    `responsibilityCenterCode` VARCHAR(191) NULL,
    `preparedBy` VARCHAR(191) NULL,
    `approvedBy` VARCHAR(191) NULL,
    `receivedBy` VARCHAR(191) NULL,
    `entityName` VARCHAR(191) NULL,
    `fundCluster` VARCHAR(191) NULL,
    `address` VARCHAR(191) NULL,
    `totalAmountGranted` DECIMAL(12, 2) NULL,
    `totalAmountPaidPerOR` DECIMAL(12, 2) NULL,
    `amountRefundedReimbursed` DECIMAL(12, 2) NULL,
    `requestedBy` VARCHAR(191) NULL,
    `paidBy` VARCHAR(191) NULL,
    `cashReceivedBy` VARCHAR(191) NULL,
    `receivedRefund` BOOLEAN NOT NULL DEFAULT false,
    `reimbursementPaid` BOOLEAN NOT NULL DEFAULT false,
    `liquidationSubmitted` BOOLEAN NOT NULL DEFAULT false,
    `pettyCashCustodian` VARCHAR(191) NULL,
    `reimbursementReceivedBy` VARCHAR(191) NULL,
    `dateOfRequest` DATE NULL,
    `dateOfLiquidation` DATE NULL,

    UNIQUE INDEX `petty_cash_vouchers_purchaseRequestId_key`(`purchaseRequestId`),
    UNIQUE INDEX `petty_cash_vouchers_controlNumber_key`(`controlNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inspection_acceptance_reports` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `purchaseRequestId` INTEGER NOT NULL,
    `iarNumber` VARCHAR(191) NOT NULL,
    `supplier` VARCHAR(191) NULL,
    `invoiceNumber` VARCHAR(191) NULL,
    `invoiceDate` DATE NULL,
    `inspectionDate` DATE NULL,
    `acceptanceDate` DATE NULL,
    `inspectionOfficer` VARCHAR(191) NULL,
    `acceptanceOfficer` VARCHAR(191) NULL,
    `remarks` TEXT NULL,
    `dateReceived` DATE NULL,
    `inspectionDetails` TEXT NULL,
    `acceptanceDetails` TEXT NULL,
    `poNumber` VARCHAR(191) NULL,
    `poDate` DATE NULL,
    `iarDate` DATE NULL,
    `requisitioningOffice` VARCHAR(191) NULL,
    `inspectedVerifiedOk` BOOLEAN NOT NULL DEFAULT false,
    `acceptanceComplete` BOOLEAN NOT NULL DEFAULT false,
    `acceptancePartial` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `inspection_acceptance_reports_purchaseRequestId_key`(`purchaseRequestId`),
    UNIQUE INDEX `inspection_acceptance_reports_iarNumber_key`(`iarNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `iar_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `prItemId` INTEGER NOT NULL,
    `condition` VARCHAR(191) NULL,

    UNIQUE INDEX `iar_items_prItemId_key`(`prItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `official_receipts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `purchaseRequestId` INTEGER NOT NULL,
    `orNumber` VARCHAR(191) NOT NULL,
    `supplier` VARCHAR(191) NULL,
    `amount` DECIMAL(12, 2) NULL,
    `receiptDate` DATE NULL,
    `paymentMethod` VARCHAR(191) NULL,
    `remarks` TEXT NULL,
    `fundCluster` VARCHAR(191) NULL,
    `dateReceived` DATE NULL,
    `draweeBank` VARCHAR(191) NULL,
    `checkNumber` VARCHAR(191) NULL,
    `collectingOfficer` VARCHAR(191) NULL,

    UNIQUE INDEX `official_receipts_purchaseRequestId_key`(`purchaseRequestId`),
    UNIQUE INDEX `official_receipts_orNumber_key`(`orNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `requisition_issue_slips` ADD CONSTRAINT `requisition_issue_slips_purchaseRequestId_fkey` FOREIGN KEY (`purchaseRequestId`) REFERENCES `purchase_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ris_items` ADD CONSTRAINT `ris_items_prItemId_fkey` FOREIGN KEY (`prItemId`) REFERENCES `pr_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `petty_cash_vouchers` ADD CONSTRAINT `petty_cash_vouchers_purchaseRequestId_fkey` FOREIGN KEY (`purchaseRequestId`) REFERENCES `purchase_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inspection_acceptance_reports` ADD CONSTRAINT `inspection_acceptance_reports_purchaseRequestId_fkey` FOREIGN KEY (`purchaseRequestId`) REFERENCES `purchase_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `iar_items` ADD CONSTRAINT `iar_items_prItemId_fkey` FOREIGN KEY (`prItemId`) REFERENCES `pr_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `official_receipts` ADD CONSTRAINT `official_receipts_purchaseRequestId_fkey` FOREIGN KEY (`purchaseRequestId`) REFERENCES `purchase_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
