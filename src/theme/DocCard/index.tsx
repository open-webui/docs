import React, { type ReactNode } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import {
	findFirstSidebarItemLink,
	useDocById,
} from "@docusaurus/plugin-content-docs/client";
import type {
	PropSidebarItemCategory,
	PropSidebarItemLink,
} from "@docusaurus/plugin-content-docs";
import { ThemeClassNames } from "@docusaurus/theme-common";
import {
	extractLeadingEmoji,
	useDocCardDescriptionCategoryItemsPlural,
} from "@docusaurus/theme-common/internal";
import type { Props } from "@theme/DocCard";

import {
	ArrowRightIcon,
	DocIcon,
	type IconName,
} from "@site/src/components/docs/Icons";
import styles from "./styles.module.css";

function cleanLabel(label: string): string {
	const { rest } = extractLeadingEmoji(label);
	return rest.trim() || label;
}

function CardLayout({
	className,
	href,
	icon,
	title,
	description,
}: {
	className?: string;
	href: string;
	icon: IconName;
	title: string;
	description?: string;
}): ReactNode {
	return (
		<Link
			href={href}
			className={clsx(
				ThemeClassNames.docs.docCard.container,
				styles.docCard,
				className
			)}
		>
			<div className={styles.docCardHeader}>
				<span className={styles.docCardIcon}>
					<DocIcon name={icon} size={16} />
				</span>
				<div className={styles.docCardTitleRow}>
					<h3 className={styles.docCardTitle} title={title}>
						{title}
					</h3>
					<span className={styles.docCardArrow} aria-hidden="true">
						<ArrowRightIcon />
					</span>
				</div>
			</div>
			{description ? (
				<p className={styles.docCardDescription} title={description}>
					{description}
				</p>
			) : null}
		</Link>
	);
}

function CardCategory({ item }: { item: PropSidebarItemCategory }): ReactNode {
	const href = findFirstSidebarItemLink(item);
	const categoryItemsPlural = useDocCardDescriptionCategoryItemsPlural();

	if (!href) {
		return null;
	}

	return (
		<CardLayout
			className={item.className}
			href={href}
			icon="folder"
			title={cleanLabel(item.label)}
			description={item.description ?? categoryItemsPlural(item.items.length)}
		/>
	);
}

function CardLink({ item }: { item: PropSidebarItemLink }): ReactNode {
	const doc = useDocById(item.docId ?? undefined);

	return (
		<CardLayout
			className={item.className}
			href={item.href}
			icon="file"
			title={cleanLabel(item.label)}
			description={item.description ?? doc?.description}
		/>
	);
}

export default function DocCard({ item }: Props): ReactNode {
	switch (item.type) {
		case "link":
			return <CardLink item={item} />;
		case "category":
			return <CardCategory item={item} />;
		default:
			throw new Error(`unknown item type ${JSON.stringify(item)}`);
	}
}
