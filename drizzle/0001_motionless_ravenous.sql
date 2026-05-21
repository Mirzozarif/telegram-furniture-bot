CREATE TABLE `botConfig` (
	`id` int AUTO_INCREMENT NOT NULL,
	`configKey` varchar(255) NOT NULL,
	`configValue` text NOT NULL,
	`description` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `botConfig_id` PRIMARY KEY(`id`),
	CONSTRAINT `botConfig_configKey_unique` UNIQUE(`configKey`)
);
--> statement-breakpoint
CREATE TABLE `conversations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`telegramMessageId` bigint,
	`senderType` enum('client','bot') NOT NULL,
	`message` text NOT NULL,
	`messageType` enum('text','photo','document','other') DEFAULT 'text',
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `conversations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `leads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`telegramUserId` bigint NOT NULL,
	`telegramUsername` varchar(255),
	`firstName` varchar(255),
	`lastName` varchar(255),
	`phoneNumber` varchar(20),
	`bedroomStyle` varchar(255),
	`budgetMin` decimal(12,2),
	`budgetMax` decimal(12,2),
	`budgetCurrency` varchar(10) DEFAULT 'USD',
	`qualificationScore` int DEFAULT 0,
	`status` enum('new','in_progress','converted') DEFAULT 'new',
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastMessageAt` timestamp,
	CONSTRAINT `leads_id` PRIMARY KEY(`id`),
	CONSTRAINT `leads_telegramUserId_unique` UNIQUE(`telegramUserId`)
);
--> statement-breakpoint
CREATE TABLE `monitoredChannels` (
	`id` int AUTO_INCREMENT NOT NULL,
	`channelUsername` varchar(255) NOT NULL,
	`channelName` varchar(255) NOT NULL,
	`channelUrl` varchar(500),
	`country` varchar(100),
	`category` varchar(100),
	`isActive` boolean DEFAULT true,
	`lastCheckedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `monitoredChannels_id` PRIMARY KEY(`id`),
	CONSTRAINT `monitoredChannels_channelUsername_unique` UNIQUE(`channelUsername`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`notificationType` enum('new_lead','new_trend','lead_status_change','system') NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text,
	`relatedLeadId` int,
	`relatedTrendId` int,
	`isRead` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trendImages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trendId` int NOT NULL,
	`imageUrl` varchar(500) NOT NULL,
	`imageKey` varchar(500),
	`imageCaption` text,
	`uploadedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trendImages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trends` (
	`id` int AUTO_INCREMENT NOT NULL,
	`channelId` int NOT NULL,
	`trendTitle` varchar(500),
	`trendDescription` text,
	`designStyle` varchar(255),
	`sourceUrl` varchar(500),
	`telegramPostId` bigint,
	`detectedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trends_id` PRIMARY KEY(`id`)
);
