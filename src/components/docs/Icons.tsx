import React, { type ReactNode } from "react";

export type IconName =
	| "activity"
	| "alert"
	| "analytics"
	| "api"
	| "audio"
	| "bar-chart"
	| "bell"
	| "blocks"
	| "bolt"
	| "book"
	| "bookmark"
	| "bot"
	| "box"
	| "brain"
	| "calendar"
	| "channels"
	| "chart"
	| "chat"
	| "check"
	| "check-circle"
	| "clock"
	| "cloud"
	| "code"
	| "cog"
	| "command"
	| "compass"
	| "container"
	| "cpu"
	| "database"
	| "edit"
	| "external"
	| "file"
	| "file-text"
	| "fingerprint"
	| "flag"
	| "folder"
	| "gauge"
	| "git"
	| "globe"
	| "grid"
	| "hash"
	| "history"
	| "image"
	| "info"
	| "key"
	| "keyboard"
	| "knowledge"
	| "languages"
	| "laptop"
	| "layers"
	| "layout"
	| "link"
	| "lock"
	| "megaphone"
	| "message"
	| "messages"
	| "mic"
	| "monitor"
	| "note"
	| "notes"
	| "package"
	| "palette"
	| "plug"
	| "prompt"
	| "prompts"
	| "puzzle"
	| "rocket"
	| "search"
	| "server"
	| "settings"
	| "share"
	| "shield"
	| "skills"
	| "sliders"
	| "spark"
	| "sparkles"
	| "star"
	| "tag"
	| "tags"
	| "team"
	| "terminal"
	| "tool"
	| "tools"
	| "translate"
	| "user"
	| "users"
	| "volume"
	| "wand"
	| "webhook"
	| "workflow"
	| "workspace"
	| "wrench"
	| "zap";

type CanonicalIcon =
	| "activity"
	| "alert"
	| "bell"
	| "book"
	| "bookmark"
	| "bot"
	| "box"
	| "calendar"
	| "chart"
	| "chat"
	| "check"
	| "clock"
	| "cloud"
	| "code"
	| "command"
	| "compass"
	| "cpu"
	| "database"
	| "edit"
	| "external"
	| "file"
	| "file-text"
	| "fingerprint"
	| "flag"
	| "folder"
	| "git"
	| "globe"
	| "grid"
	| "hash"
	| "history"
	| "image"
	| "info"
	| "key"
	| "keyboard"
	| "languages"
	| "layers"
	| "layout"
	| "link"
	| "lock"
	| "megaphone"
	| "mic"
	| "monitor"
	| "palette"
	| "plug"
	| "puzzle"
	| "rocket"
	| "search"
	| "server"
	| "share"
	| "shield"
	| "sliders"
	| "spark"
	| "sparkles"
	| "star"
	| "tag"
	| "terminal"
	| "user"
	| "users"
	| "volume"
	| "webhook"
	| "workflow"
	| "wrench"
	| "zap";

const ICON_ALIASES: Record<IconName, CanonicalIcon> = {
	activity: "activity",
	alert: "alert",
	analytics: "chart",
	api: "code",
	audio: "mic",
	"bar-chart": "chart",
	bell: "bell",
	blocks: "grid",
	bolt: "zap",
	book: "book",
	bookmark: "bookmark",
	bot: "bot",
	box: "box",
	brain: "cpu",
	calendar: "calendar",
	channels: "hash",
	chart: "chart",
	chat: "chat",
	check: "check",
	"check-circle": "check",
	clock: "clock",
	cloud: "cloud",
	code: "code",
	cog: "sliders",
	command: "command",
	compass: "compass",
	container: "box",
	cpu: "cpu",
	database: "database",
	edit: "edit",
	external: "external",
	file: "file",
	"file-text": "file-text",
	fingerprint: "fingerprint",
	flag: "flag",
	folder: "folder",
	gauge: "activity",
	git: "git",
	globe: "globe",
	grid: "grid",
	hash: "hash",
	history: "history",
	image: "image",
	info: "info",
	key: "key",
	keyboard: "keyboard",
	knowledge: "book",
	languages: "languages",
	laptop: "monitor",
	layers: "layers",
	layout: "layout",
	link: "link",
	lock: "lock",
	megaphone: "megaphone",
	message: "chat",
	messages: "chat",
	mic: "mic",
	monitor: "monitor",
	note: "file-text",
	notes: "file-text",
	package: "box",
	palette: "palette",
	plug: "plug",
	prompt: "command",
	prompts: "command",
	puzzle: "puzzle",
	rocket: "rocket",
	search: "search",
	server: "server",
	settings: "sliders",
	share: "share",
	shield: "shield",
	skills: "sparkles",
	sliders: "sliders",
	spark: "sparkles",
	sparkles: "sparkles",
	star: "star",
	tag: "tag",
	tags: "tag",
	team: "users",
	terminal: "terminal",
	tool: "wrench",
	tools: "wrench",
	translate: "languages",
	user: "user",
	users: "users",
	volume: "volume",
	wand: "sparkles",
	webhook: "webhook",
	workflow: "workflow",
	workspace: "layers",
	wrench: "wrench",
	zap: "zap",
};

function renderGlyph(icon: CanonicalIcon): ReactNode {
	switch (icon) {
		case "activity":
			return <path d="M3 12h4l3-7 4 14 3-7h4" />;
		case "alert":
			return (
				<>
					<path d="M10.3 4.3 2.7 17.5a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" />
					<path d="M12 9v4" />
					<path d="M12 17h.01" />
				</>
			);
		case "bell":
			return (
				<>
					<path d="M6 9a6 6 0 1 1 12 0c0 5 2 7 2 7H4s2-2 2-7Z" />
					<path d="M10.3 20a2 2 0 0 0 3.4 0" />
				</>
			);
		case "book":
			return (
				<>
					<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
					<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
				</>
			);
		case "bookmark":
			return <path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-4-6 4V4Z" />;
		case "bot":
			return (
				<>
					<rect x="4" y="8" width="16" height="12" rx="3" />
					<path d="M12 4v4" />
					<path d="M9 13h.01" />
					<path d="M15 13h.01" />
					<path d="M9.5 16.5h5" />
				</>
			);
		case "box":
			return (
				<>
					<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
					<path d="M4 7.5 12 12l8-4.5" />
					<path d="M12 12v9" />
				</>
			);
		case "calendar":
			return (
				<>
					<rect x="3" y="5" width="18" height="16" rx="2" />
					<path d="M16 3v4" />
					<path d="M8 3v4" />
					<path d="M3 10h18" />
				</>
			);
		case "chart":
			return (
				<>
					<path d="M4 19h16" />
					<path d="M7 16v-5" />
					<path d="M12 16V8" />
					<path d="M17 16v-9" />
				</>
			);
		case "chat":
			return (
				<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5c-1.3 0-2.5-.3-3.6-.9L4 19.5l1.4-4.2A7.5 7.5 0 1 1 20 11.5Z" />
			);
		case "check":
			return (
				<>
					<circle cx="12" cy="12" r="9" />
					<path d="m8.5 12.5 2.5 2.5 4.5-5" />
				</>
			);
		case "clock":
			return (
				<>
					<circle cx="12" cy="12" r="9" />
					<path d="M12 7v5l3 2" />
				</>
			);
		case "cloud":
			return (
				<path d="M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 4 4 0 0 0 7 18Z" />
			);
		case "code":
			return (
				<>
					<path d="m8 8-4 4 4 4" />
					<path d="m16 8 4 4-4 4" />
					<path d="m13.5 6-3 12" />
				</>
			);
		case "command":
			return (
				<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3Z" />
			);
		case "compass":
			return (
				<>
					<circle cx="12" cy="12" r="9" />
					<polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
				</>
			);
		case "cpu":
			return (
				<>
					<rect x="6" y="6" width="12" height="12" rx="2" />
					<rect x="9.5" y="9.5" width="5" height="5" rx="0.5" />
					<path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
				</>
			);
		case "database":
			return (
				<>
					<ellipse cx="12" cy="6" rx="7" ry="3" />
					<path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
					<path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" />
				</>
			);
		case "edit":
			return (
				<>
					<path d="M12 20h9" />
					<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5Z" />
				</>
			);
		case "external":
			return (
				<>
					<path d="M15 4h5v5" />
					<path d="M10 14 20 4" />
					<path d="M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6" />
				</>
			);
		case "file":
			return (
				<>
					<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
					<path d="M14 3v5h5" />
				</>
			);
		case "file-text":
			return (
				<>
					<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
					<path d="M14 3v5h5" />
					<path d="M9 13h6" />
					<path d="M9 17h4" />
				</>
			);
		case "fingerprint":
			return (
				<>
					<path d="M12 10a2 2 0 0 0-2 2c0 2.5-.5 5-1.5 7" />
					<path d="M14 12c0 2.5-.3 5.2-1 7.5" />
					<path d="M7.5 8.5A6 6 0 0 1 18 12c0 2.2-.3 4.3-.8 6" />
					<path d="M6 12c0 1.8-.3 3.8-1 5.5" />
					<path d="M9 5.5A8 8 0 0 1 19.5 11" />
				</>
			);
		case "flag":
			return (
				<>
					<path d="M5 21V4" />
					<path d="M5 4h11l-2 4.5 2 4.5H5" />
				</>
			);
		case "folder":
			return (
				<path d="M3 7a2 2 0 0 1 2-2h4.5l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
			);
		case "git":
			return (
				<>
					<circle cx="7" cy="6" r="2" />
					<circle cx="17" cy="6" r="2" />
					<circle cx="7" cy="18" r="2" />
					<path d="M7 8v8" />
					<path d="M17 8a5 5 0 0 1-5 5H7" />
				</>
			);
		case "globe":
			return (
				<>
					<circle cx="12" cy="12" r="9" />
					<path d="M3.6 9h16.8" />
					<path d="M3.6 15h16.8" />
					<path d="M12 3a13 13 0 0 1 0 18 13 13 0 0 1 0-18Z" />
				</>
			);
		case "grid":
			return (
				<>
					<rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
					<rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
					<rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
					<rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
				</>
			);
		case "hash":
			return (
				<>
					<path d="M4 9h16" />
					<path d="M4 15h16" />
					<path d="M10 4 8 20" />
					<path d="m16 4-2 16" />
				</>
			);
		case "history":
			return (
				<>
					<path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7" />
					<path d="M4 4v4.7h4.7" />
					<path d="M12 8v4l2.8 1.8" />
				</>
			);
		case "image":
			return (
				<>
					<rect x="3.5" y="4.5" width="17" height="15" rx="2" />
					<circle cx="9" cy="9.5" r="1.5" />
					<path d="m20.5 15.5-4.5-4.5-6.5 6.5" />
				</>
			);
		case "info":
			return (
				<>
					<circle cx="12" cy="12" r="9" />
					<path d="M12 16v-4" />
					<path d="M12 8h.01" />
				</>
			);
		case "key":
			return (
				<>
					<circle cx="8" cy="15" r="4" />
					<path d="m10.8 12.2 8.2-8.2" />
					<path d="m16 7 2.5 2.5" />
					<path d="m18.5 4.5 2 2" />
				</>
			);
		case "keyboard":
			return (
				<>
					<rect x="3" y="6" width="18" height="12" rx="2" />
					<path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01" />
					<path d="M8 14h8" />
				</>
			);
		case "languages":
			return (
				<>
					<path d="M4 6h9" />
					<path d="M8.5 4v2c0 4.5-2 7.5-4.5 9.5" />
					<path d="M6 10c1 2.2 2.8 4 5 5.2" />
					<path d="m13 20 3.5-9 3.5 9" />
					<path d="M14.3 17h4.4" />
				</>
			);
		case "layers":
			return (
				<>
					<path d="m12 4 9 4.5-9 4.5-9-4.5L12 4Z" />
					<path d="m3 12.5 9 4.5 9-4.5" />
					<path d="m3 16.5 9 4.5 9-4.5" />
				</>
			);
		case "layout":
			return (
				<>
					<rect x="3.5" y="4" width="17" height="16" rx="2" />
					<path d="M3.5 9.5h17" />
					<path d="M9.5 9.5V20" />
				</>
			);
		case "link":
			return (
				<>
					<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5" />
					<path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1.5-1.5" />
				</>
			);
		case "lock":
			return (
				<>
					<rect x="5" y="11" width="14" height="9" rx="2" />
					<path d="M8 11V8a4 4 0 0 1 8 0v3" />
				</>
			);
		case "megaphone":
			return (
				<>
					<path d="M4 11v2a1 1 0 0 0 1 1h2l6 4V6L7 10H5a1 1 0 0 0-1 1Z" />
					<path d="M17 9.5a3.5 3.5 0 0 1 0 5" />
				</>
			);
		case "mic":
			return (
				<>
					<rect x="9" y="3.5" width="6" height="10" rx="3" />
					<path d="M6 11a6 6 0 0 0 12 0" />
					<path d="M12 17v3.5" />
					<path d="M9 20.5h6" />
				</>
			);
		case "monitor":
			return (
				<>
					<rect x="3" y="4.5" width="18" height="12" rx="2" />
					<path d="M8 20h8" />
					<path d="M12 16.5V20" />
				</>
			);
		case "palette":
			return (
				<>
					<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 2 2 0 0 1 1.4-3.4H18a3 3 0 0 0 3-3c0-4.5-4-8.2-9-8.2Z" />
					<circle cx="8" cy="11" r="0.8" />
					<circle cx="11" cy="7.5" r="0.8" />
					<circle cx="15.5" cy="8.5" r="0.8" />
				</>
			);
		case "plug":
			return (
				<>
					<path d="M9 3v5" />
					<path d="M15 3v5" />
					<path d="M7 8h10v3a5 5 0 0 1-10 0V8Z" />
					<path d="M12 16v5" />
				</>
			);
		case "puzzle":
			return (
				<path d="M14 4a2 2 0 1 0-4 0H6a2 2 0 0 0-2 2v4a2 2 0 1 1 0 4v4a2 2 0 0 0 2 2h4a2 2 0 1 0 4 0h4a2 2 0 0 0 2-2v-4a2 2 0 1 0 0-4V6a2 2 0 0 0-2-2h-4Z" />
			);
		case "rocket":
			return (
				<>
					<path d="M5 19c1.5-4.5 4.5-9.5 11-13l3-1-1 3c-3.5 6.5-8.5 9.5-13 11Z" />
					<path d="m9 15-4 1 1-4" />
					<circle cx="14.5" cy="9.5" r="1.2" />
				</>
			);
		case "search":
			return (
				<>
					<circle cx="11" cy="11" r="6.5" />
					<path d="m20 20-4.2-4.2" />
				</>
			);
		case "server":
			return (
				<>
					<rect x="4" y="4" width="16" height="6.5" rx="1.5" />
					<rect x="4" y="13.5" width="16" height="6.5" rx="1.5" />
					<path d="M8 7.25h.01" />
					<path d="M8 16.75h.01" />
				</>
			);
		case "share":
			return (
				<>
					<circle cx="18" cy="5.5" r="2.5" />
					<circle cx="6" cy="12" r="2.5" />
					<circle cx="18" cy="18.5" r="2.5" />
					<path d="m8.2 10.8 7.6-4.1" />
					<path d="m8.2 13.2 7.6 4.1" />
				</>
			);
		case "shield":
			return <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" />;
		case "sliders":
			return (
				<>
					<path d="M4 7h4M12 7h8" />
					<circle cx="10" cy="7" r="2" />
					<path d="M4 17h10M18 17h2" />
					<circle cx="16" cy="17" r="2" />
					<path d="M4 12h10M18 12h2" />
				</>
			);
		case "sparkles":
			return (
				<>
					<path d="M12 3 13.8 8.2 19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
					<path d="M18.5 16.5 19.3 18.7 21.5 19.5 19.3 20.3 18.5 22.5 17.7 20.3 15.5 19.5 17.7 18.7 18.5 16.5Z" />
				</>
			);
		case "star":
			return (
				<path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.8L12 3.5Z" />
			);
		case "tag":
			return (
				<>
					<path d="M4 11V5a1 1 0 0 1 1-1h6l9 9-7 7-9-9Z" />
					<circle cx="8.5" cy="8.5" r="1" />
				</>
			);
		case "terminal":
			return (
				<>
					<rect x="3" y="4.5" width="18" height="15" rx="2" />
					<path d="m7.5 10 3 2.5-3 2.5" />
					<path d="M12.5 15h4" />
				</>
			);
		case "user":
			return (
				<>
					<circle cx="12" cy="8" r="3.5" />
					<path d="M5 19.5a7 7 0 0 1 14 0" />
				</>
			);
		case "users":
			return (
				<>
					<circle cx="9" cy="8.5" r="3" />
					<path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
					<circle cx="16.5" cy="9.5" r="2.2" />
					<path d="M16 14.2a4.5 4.5 0 0 1 4.5 4.8" />
				</>
			);
		case "volume":
			return (
				<>
					<path d="M5 10h4l5-4v12l-5-4H5v-4Z" />
					<path d="M17.5 9a4.5 4.5 0 0 1 0 6" />
				</>
			);
		case "webhook":
			return (
				<>
					<circle cx="12" cy="6.5" r="2.5" />
					<circle cx="6.5" cy="16.5" r="2.5" />
					<circle cx="17.5" cy="16.5" r="2.5" />
					<path d="m10.7 8.7-3 5.5" />
					<path d="m13.3 8.7 3 5.5" />
					<path d="M9 16.5h6" />
				</>
			);
		case "workflow":
			return (
				<>
					<rect x="3.5" y="4" width="6" height="5" rx="1" />
					<rect x="14.5" y="4" width="6" height="5" rx="1" />
					<rect x="9" y="15" width="6" height="5" rx="1" />
					<path d="M6.5 9v3h11V9" />
					<path d="M12 12v3" />
				</>
			);
		case "wrench":
			return (
				<path d="M14.7 6.3a4.5 4.5 0 0 0 5.6 5.6l-8.9 8.9a2 2 0 1 1-2.8-2.8l8.9-8.9a4.5 4.5 0 0 0-5.6-5.6l2.8 2.8Z" />
			);
		case "zap":
			return <path d="M13 3 5 13h6l-1 8 9-10h-6l0-8Z" />;
	}
}

export function DocIcon({
	name,
	size = 18,
	className,
}: {
	name: IconName;
	size?: number;
	className?: string;
}): ReactNode {
	const canonical = ICON_ALIASES[name] ?? "file";
	return (
		<svg
			className={className}
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			{renderGlyph(canonical)}
		</svg>
	);
}

export function ArrowRightIcon({
	size = 15,
	className,
}: {
	size?: number;
	className?: string;
}): ReactNode {
	return (
		<svg
			className={className}
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.75"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d="M5 12h14" />
			<path d="m13 6 6 6-6 6" />
		</svg>
	);
}
