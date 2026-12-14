import React from "react";
import useBrokenLinks from "@docusaurus/useBrokenLinks";

// A link target inside a table row or paragraph. Raw <a id> works in the
// browser, but the broken-anchor check only knows ids that are registered.
export default function Anchor({ id }: { id: string }): JSX.Element {
	useBrokenLinks().collectAnchor(id);
	return <a id={id} />;
}
