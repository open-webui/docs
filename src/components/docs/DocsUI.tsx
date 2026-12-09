import React, { type ReactNode } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import useBaseUrl from "@docusaurus/useBaseUrl";
import ThemedImage from "@theme/ThemedImage";

import { ArrowRightIcon, DocIcon, type IconName } from "./Icons";
import styles from "./DocsUI.module.css";

export interface BentoGridProps {
	children: ReactNode;
	className?: string;
}

export function BentoGrid({ children, className }: BentoGridProps): ReactNode {
	return <div className={clsx(styles.bentoGrid, className)}>{children}</div>;
}

export interface CardGridProps {
	cols?: 2 | 3 | 4;
	children: ReactNode;
	className?: string;
}

export function CardGrid({
	cols = 2,
	children,
	className,
}: CardGridProps): ReactNode {
	const colClass =
		cols === 4 ? styles.cols4 : cols === 3 ? styles.cols3 : styles.cols2;
	return (
		<div className={clsx(styles.cardGrid, colClass, className)}>{children}</div>
	);
}

export interface FeatureCardProps {
	title: string;
	description: string;
	href: string;
	icon?: IconName;
	featured?: boolean;
	chips?: string[];
	className?: string;
}

export function FeatureCard({
	title,
	description,
	href,
	icon,
	featured = false,
	chips,
	className,
}: FeatureCardProps): ReactNode {
	return (
		<Link
			to={href}
			className={clsx(
				styles.featureCard,
				featured && styles.featureCardFeatured,
				className
			)}
		>
			<div className={styles.featureCardHeader}>
				{icon ? (
					<span className={styles.featureCardIcon}>
						<DocIcon name={icon} size={17} />
					</span>
				) : null}
				<div className={styles.featureCardTitleRow}>
					<h3 className={styles.featureCardTitle}>{title}</h3>
					<span className={styles.featureCardArrow} aria-hidden="true">
						<ArrowRightIcon />
					</span>
				</div>
			</div>
			<p className={styles.featureCardDescription}>{description}</p>
			{chips && chips.length > 0 ? (
				<div className={styles.featureCardChips}>
					{chips.map((chip) => (
						<span key={chip} className={styles.featureCardChip}>
							{chip}
						</span>
					))}
				</div>
			) : null}
		</Link>
	);
}

export interface SectionHeaderProps {
	title: string;
	subtitle?: string;
	className?: string;
}

export function SectionHeader({
	title,
	subtitle,
	className,
}: SectionHeaderProps): ReactNode {
	return (
		<div className={clsx(styles.sectionHeader, className)}>
			<h2 className={styles.sectionTitle}>{title}</h2>
			{subtitle ? (
				<span className={styles.sectionSubtitle}>{subtitle}</span>
			) : null}
		</div>
	);
}

export interface BannerFrameProps {
	slug: string;
	alt: string;
	className?: string;
}

export function BannerFrame({
	slug,
	alt,
	className,
}: BannerFrameProps): ReactNode {
	const lightSrc = useBaseUrl(`/images/banners/${slug}-light.svg`);
	const darkSrc = useBaseUrl(`/images/banners/${slug}-dark.svg`);

	return (
		<div className={clsx(styles.bannerFrame, className)}>
			<ThemedImage
				sources={{ light: lightSrc, dark: darkSrc }}
				alt={alt}
				className={clsx("raw-img", styles.bannerImg)}
			/>
		</div>
	);
}

export interface StepsProps {
	children: ReactNode;
	className?: string;
}

export function Steps({ children, className }: StepsProps): ReactNode {
	return <ol className={clsx(styles.steps, className)}>{children}</ol>;
}

export interface StepProps {
	title: string;
	children?: ReactNode;
	className?: string;
}

export function Step({ title, children, className }: StepProps): ReactNode {
	return (
		<li className={clsx(styles.step, className)}>
			<h3 className={styles.stepTitle}>{title}</h3>
			{children ? <div className={styles.stepBody}>{children}</div> : null}
		</li>
	);
}

export interface ComparisonSplitProps {
	children: ReactNode;
	className?: string;
}

export function ComparisonSplit({
	children,
	className,
}: ComparisonSplitProps): ReactNode {
	return (
		<div className={clsx(styles.comparisonSplit, className)}>{children}</div>
	);
}

export interface ComparisonCardProps {
	title: string;
	badge?: string;
	primary?: boolean;
	children: ReactNode;
	className?: string;
}

export function ComparisonCard({
	title,
	badge,
	primary = false,
	children,
	className,
}: ComparisonCardProps): ReactNode {
	return (
		<div
			className={clsx(
				styles.comparisonCard,
				primary && styles.comparisonCardPrimary,
				className
			)}
		>
			<div className={styles.comparisonHeader}>
				<h3 className={styles.comparisonTitle}>{title}</h3>
				{badge ? <span className={styles.comparisonBadge}>{badge}</span> : null}
			</div>
			<div className={styles.comparisonBody}>{children}</div>
		</div>
	);
}

export interface MetaBarItem {
	label: string;
	value: string;
}

export interface MetaBarProps {
	items: MetaBarItem[];
	className?: string;
}

export function MetaBar({ items, className }: MetaBarProps): ReactNode {
	return (
		<div className={clsx(styles.metaBar, className)}>
			{items.map((item) => (
				<div key={item.label} className={styles.metaBarItem}>
					<span className={styles.metaBarLabel}>{item.label}</span>
					<span className={styles.metaBarValue}>{item.value}</span>
				</div>
			))}
		</div>
	);
}

export interface ConfigTableProps {
	children: ReactNode;
	className?: string;
}

export function ConfigTable({
	children,
	className,
}: ConfigTableProps): ReactNode {
	return <div className={clsx(styles.configTable, className)}>{children}</div>;
}

export interface MediaFrameProps {
	src: string;
	alt: string;
	caption?: string;
	className?: string;
}

export function MediaFrame({
	src,
	alt,
	caption,
	className,
}: MediaFrameProps): ReactNode {
	const resolvedSrc = useBaseUrl(src);
	return (
		<figure className={clsx(styles.mediaFrame, className)}>
			<div className={styles.mediaSurface}>
				<img
					src={resolvedSrc}
					alt={alt}
					className={clsx("raw-img", styles.mediaImg)}
					loading="lazy"
				/>
			</div>
			{caption ? (
				<figcaption className={styles.mediaCaption}>{caption}</figcaption>
			) : null}
		</figure>
	);
}

export interface MediaGalleryProps {
	cols?: 2 | 3;
	children: ReactNode;
	className?: string;
}

export function MediaGallery({
	cols = 2,
	children,
	className,
}: MediaGalleryProps): ReactNode {
	return (
		<div
			className={clsx(
				styles.mediaGallery,
				cols === 3 ? styles.galleryCols3 : styles.galleryCols2,
				className
			)}
		>
			{children}
		</div>
	);
}
