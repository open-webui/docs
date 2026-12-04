---
sidebar_position: 4
title: "MermaidJS Rendering"
---

## MermaidJS Rendering Support in Open WebUI

## Overview

Open WebUI supports rendering of visually appealing MermaidJS diagrams, flowcharts, pie charts and more, directly within the chat interface.

## Using MermaidJS in Open WebUI

To generate a MermaidJS diagram, simply ask an LLM within any chat to create a diagram or chart using MermaidJS. For example, you can ask the LLM to:

- "Create a flowchart for a simple decision-making process for me using Mermaid. Explain how the flowchart works."
- "Use Mermaid to visualize a decision tree to determine whether it's suitable to go for a walk outside."

Note that for the diagram to render, the LLM must put the MermaidJS code in a fenced code block tagged `mermaid`. You can reference the [MermaidJS documentation](https://mermaid.js.org/intro/) to ensure the syntax is correct and provide structured prompts to the LLM to guide it towards generating better MermaidJS syntax.

## Visualizing MermaidJS Code Directly in the Chat

When you request a MermaidJS visualization, the Large Language Model (LLM) will generate the necessary code. Open WebUI will automatically render the visualization directly within the chat interface, as long as the code uses valid MermaidJS syntax.

If the model generates MermaidJS syntax, but the visualization does not render, it usually indicates a syntax error in the code. The block then shows a `Failed to render diagram` message with the error and the raw code. In that case, try referencing the [MermaidJS documentation](https://mermaid.js.org/intro/) to identify the issue and revise the prompt accordingly.

If a flowchart fails to render because a node label contains parentheses, put double quotes around the label inside the brackets. For example, change `A[Retry (manual)]` to `A["Retry (manual)"]`. If you can edit the assistant response, make that change in the Mermaid code block and save the message.

## Interacting with Your Visualization

Once your visualization is displayed, you can:

- Zoom in and out to examine it more closely.
- Copy the original MermaidJS code used to generate the visualization by clicking the copy button at the top-right corner of the display area.

### Example

```mermaid
graph TD;
  A-->B;
  B-->C{Decision};
  C--Yes-->D;
  C--No-->E;
  D-->F;
  E-->F;
```

This renders as a flowchart in the chat.

For smaller models, reference the [MermaidJS documentation](https://mermaid.js.org/intro/) in the prompt or a system prompt to get valid syntax.
